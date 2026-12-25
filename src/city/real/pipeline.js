import * as THREE from 'three'
import { LOW_CLOUD } from './lowCloud.js'
import { HORIZON } from './horizon.js'
import { AP_RANGE, AP_SIZE } from './atmosphere.js'
import { realUniforms } from './materials.js'

// The photographic renderer's frame, pass by pass:
//
//   1. the buildings into an HDR target (half float, with a depth texture);
//   2. a copy of their radiance and view depth (half float) for reflections on full quality;
//   3. the ground (streets, parks, water) into the same target, reflecting the copy;
//   4. aerial perspective: each pixel's light dimmed and veiled by the air between it and the lens;
//   5. temporal antialiasing (jittered projection, reprojection from depth, variance clipping);
//   6. bloom (a mip chain, 13-tap down, tent up);
//   7. exposure, colour grade, tone curve, sRGB, to the screen;
//   8. nearby precipitation, free of temporal trails.
//
// The scene is static apart from the camera, so the reprojection needs only depth and last frame's
// matrices. Each pass is a full-screen triangle pair with its own ShaderMaterial.

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const DEPTH_GLSL = /* glsl */ `
  uniform sampler2D tDepth;
  uniform mat4 uInvProj;
  // View-space position of the pixel at uv (from the depth buffer).
  vec3 viewPos(vec2 uv) {
    float d = texture(tDepth, uv).r;
    vec4 p = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
`

const COPY_FRAG = /* glsl */ `
  uniform sampler2D tColor;
  ${DEPTH_GLSL}
  varying vec2 vUv;
  void main() {
    float d = texture(tDepth, vUv).r;
    gl_FragColor = vec4(texture(tColor, vUv).rgb, d >= 1.0 ? 65000.0 : min(65000.0, -viewPos(vUv).z));
  }
`

// Aerial perspective (Hillaire 2020, section 5.6): a read of the camera volume at the pixel's distance.
// Then two things the volume cannot know, both about the city itself:
//
// Light shafts. The volume lights all of its air by the sun. Where the air near the ground is in the
// shadow of a building, it is not: march the view ray through the slab of air the city stands in (below
// SLAB metres) and take back the sun's in-scattering wherever the shadow map says the sun is blocked
// (the shadowed in-scattering of Wronski, "Volumetric Fog", Advances 2014, and of Bauer's RDR2
// atmosphere, Advances 2019, done here as a correction to the volume rather than as a froxel grid).
//
// Ground-truth ambient occlusion, on trial (GTAO: Jimenez et al., "Practical Realtime Strategies for
// Accurate Indirect Occlusion", 2016; the slice integral as XeGTAO writes it, github.com/GameTechDev/XeGTAO,
// MIT). From depth alone, normals reconstructed from it.
const AP_FRAG = /* glsl */ `
  uniform sampler2D tColor;
  uniform sampler3D tScatter;
  uniform sampler3D tTransmit;
  uniform float uSunE;
  uniform float uOn;
  uniform sampler2DShadow tShadow;
  uniform mat4 uShadowMatrix;
  uniform mat4 uViewInv;
  uniform vec3 uSunL; // the sun's illuminance on the city
  uniform vec3 uSunDirW;
  uniform vec3 uRayleighKm;
  uniform float uMieScatKm;
  uniform float uMieH;
  uniform float uMieG;
  uniform float uShafts;
  uniform float uGtao;
  uniform vec2 uRes;
  uniform float uProj11;
  uniform float uNoise;
  ${DEPTH_GLSL}
  varying vec2 vUv;
  #define SLAB 600.0
  #define G_PI 3.14159265

  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float csPhase(float g, float c) {
    float k = 3.0 / (8.0 * G_PI) * (1.0 - g * g) / (2.0 + g * g);
    return k * (1.0 + c * c) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
  }

  ${HORIZON}
  vec3 apUvw(vec2 uv, float metres) {
    return vec3(uv, clamp(metres * 0.001 / ${AP_RANGE}.0, 0.0, 1.0) * ${(AP_SIZE - 1) / AP_SIZE} + ${0.5 / AP_SIZE});
  }

  // View-space normal from depth: of the two neighbours each way, the one on the same surface.
  vec3 normalAt(vec2 uv, vec3 P) {
    vec2 px = 1.0 / uRes;
    vec3 l = viewPos(uv - vec2(px.x, 0.0)), r = viewPos(uv + vec2(px.x, 0.0));
    vec3 d = viewPos(uv - vec2(0.0, px.y)), u = viewPos(uv + vec2(0.0, px.y));
    vec3 dx = abs(r.z - P.z) < abs(P.z - l.z) ? r - P : P - l;
    vec3 dy = abs(u.z - P.z) < abs(P.z - d.z) ? u - P : P - d;
    return normalize(cross(dx, dy));
  }

  float gtao(vec2 uv, vec3 P) {
    #ifdef NEAR_CITY
    // At this scale the volume already covers courts and streets. Trace
    // just the last few metres around piers, parapets and trees.
    const float RADIUS = 9.0;
    const int STEPS = 3;
    #else
    const float RADIUS = 50.0;
    const int STEPS = 6;
    #endif
    float rpx = RADIUS * uProj11 * uRes.y * 0.5 / -P.z;
    if (rpx < 2.0) return 1.0;
    vec3 N = normalAt(uv, P);
    vec3 V = normalize(-P);
    float noise = hash(uv * uRes + uNoise);
    float vis = 0.0;
    for (int sl = 0; sl < 2; sl++) {
      float phi = (float(sl) + noise) * G_PI / 2.0;
      vec2 omega = vec2(cos(phi), sin(phi));
      vec3 dir = vec3(omega, 0.0);
      vec3 ortho = dir - dot(dir, V) * V;
      vec3 axis = normalize(cross(ortho, V));
      vec3 pn = N - axis * dot(N, axis);
      float pl = length(pn);
      float cosN = clamp(dot(pn, V) / max(pl, 1e-4), 0.0, 1.0);
      float n = sign(dot(ortho, pn)) * acos(cosN);
      float h0c = cos(n + G_PI / 2.0);
      float h1c = cos(n - G_PI / 2.0);
      for (int st = 0; st < STEPS; st++) {
        float s = (float(st) + fract(noise * 7.0)) / float(STEPS);
        s *= s;
        vec2 off = omega * s * rpx / uRes;
        vec3 d0 = viewPos(uv + off) - P;
        vec3 d1 = viewPos(uv - off) - P;
        float l0 = length(d0), l1 = length(d1);
        float w0 = clamp(2.0 - 2.0 * l0 / RADIUS, 0.0, 1.0), w1 = clamp(2.0 - 2.0 * l1 / RADIUS, 0.0, 1.0);
        h0c = max(h0c, mix(cos(n + G_PI / 2.0), dot(d0 / l0, V), w0));
        h1c = max(h1c, mix(cos(n - G_PI / 2.0), dot(d1 / l1, V), w1));
      }
      float h0 = -acos(clamp(h1c, -1.0, 1.0));
      float h1 = acos(clamp(h0c, -1.0, 1.0));
      h0 = n + clamp(h0 - n, -G_PI / 2.0, G_PI / 2.0);
      h1 = n + clamp(h1 - n, -G_PI / 2.0, G_PI / 2.0);
      float a0 = (cosN + 2.0 * h0 * sin(n) - cos(2.0 * h0 - n)) / 4.0;
      float a1 = (cosN + 2.0 * h1 * sin(n) - cos(2.0 * h1 - n)) / 4.0;
      vis += mix(pl, 1.0, 0.05) * (a0 + a1);
    }
    return clamp(vis / 2.0, 0.0, 1.0);
  }

  void main() {
    vec3 c = texture(tColor, vUv).rgb;
    float d = texture(tDepth, vUv).r;
    vec3 P = viewPos(vUv);
    if (d >= 1.0) {
      if (uWeather.x >= 0.0) {
        vec3 ray = mat3(uViewInv)*normalize(P);
        c = skylineAir(c,ray,120000.0) + beamLight(ray,120000.0);
        #ifdef NEAR_CITY
        c += haloLight(ray,120000.0);
        #endif
      }
      gl_FragColor = vec4(c,1.0); return;
    }
    float dist = length(P);
    #ifdef NEAR_CITY
    if (uGtao > 0.0) {
      float share = uSkyGain > 0.0 ? texture(tColor, vUv).a : 1.0;
      c *= mix(1.0, gtao(vUv, P), uGtao * share);
    }
    #else
    if (uGtao > 0.0) c *= mix(1.0, gtao(vUv, P), uGtao);
    #endif
    if (uOn < 0.5) { gl_FragColor = vec4(c, 1.0); return; }
    vec3 w = apUvw(vUv, dist);
    #ifdef NEAR_CITY
    c = c * texture(tTransmit, w).rgb;
    vec3 beam = texture(tScatter, w).rgb * uSunE;
    if (uSkyGain > 0.0) {
      // Under a low deck forward scattering from the diffuse sky
      // replaces the missing direct beam. Use the measured transmission.
      float deck = smoothstep(0.56,1.0,uWeather.x);
      vec3 T = texture(tTransmit,w).rgb;
      c += deck * (1.0-T) * uSkyLight * vec3(0.945,1.0,1.045) * 0.052;
    }
    #else
    c = c * texture(tTransmit, w).rgb + texture(tScatter, w).rgb * uSunE;
    #endif
    if (uShafts > 0.5 && uSunDirW.y > 0.0) {
      vec3 ro = (uViewInv * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      vec3 wp = (uViewInv * vec4(P, 1.0)).xyz;
      vec3 rd = (wp - ro) / dist;
      float t0 = rd.y < 0.0 ? max(0.0, (SLAB - ro.y) / rd.y) : dist;
      // From the harbour the lens is below the towers' tops: the air in their shade is in front of them too.
      if (uCoastal > 0.5 && rd.y >= 0.0 && ro.y < SLAB) t0 = 0.0;
      if (t0 < dist) {
        float ct = dot(rd, uSunDirW);
        float pr = 3.0 / (16.0 * G_PI) * (1.0 + ct * ct);
        float pm = csPhase(uMieG, ct);
        const int N = SHAFT_STEPS;
        float dt = (dist - t0) / float(N);
        float j = hash(vUv * uRes + uNoise * 3.1);
        vec3 lost = vec3(0.0);
        for (int i = 0; i < N; i++) {
          vec3 p = ro + rd * (t0 + (float(i) + j) * dt);
          vec4 sc = uShadowMatrix * vec4(p, 1.0);
          float lit = 1.0;
          if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0 && sc.z < 1.0) lit = texture(tShadow, vec3(sc.xy, sc.z - 0.0004));
          float h = max(p.y, 0.0) * 0.001;
          vec3 scat = (uRayleighKm * exp(-h / 8.0) * pr + uMieScatKm * exp(-h / uMieH) * pm) * 0.001;
          lost += (1.0 - lit) * scat * dt * texture(tTransmit, apUvw(vUv, t0 + (float(i) + j) * dt)).rgb;
        }
        #ifdef NEAR_CITY
        // Take the shaded air's share out of the scattered beam before its
        // highlights roll off. Taking it from the finished colour cut black
        // silhouettes out of the glow whenever the sun stood in the frame.
        vec3 gone = lost * uSunL;
        // (Eased in below the horizon: above it no ray enters the slab.)
        // (In Paris a sun under two degrees throws shafts kilometres long, more than these few samples can draw cleanly.)
        beam *= 1.0 - 0.6 * mix(1.0, smoothstep(0.02, 0.06, uSunDirW.y), uWeather.y) * (1.0 - smoothstep(-0.03, 0.0, rd.y)) * min(1.0, dot(gone, vec3(0.2126,0.7152,0.0722)) / max(1e-6, dot(beam, vec3(0.2126,0.7152,0.0722))));
        #else
        c = max(c - lost * uSunL, c * 0.2);
        #endif
      }
    }
    #ifdef NEAR_CITY
    c += airHighlight(beam);
    #endif
    if (uWeather.x >= 0.0) {
      vec3 ray = mat3(uViewInv)*normalize(P);
      #ifdef NEAR_CITY
      if (dist>SKY_NEAREST) c = skylineAir(c,ray,dist);
      #else
      if (dist>1450.0) c = skylineAir(c,ray,dist);
      #endif
      c += beamLight(ray,dist);
      #ifdef NEAR_CITY
      c += haloLight(ray,dist);
      #endif
    }
    gl_FragColor = vec4(c, 1.0);
  }
`

// The same pass with cloud lying on the hills (lowCloud.js), over the sky and the ground alike.
const cloudOnHills = (at, steps) => AP_FRAG
  .replace('  void main() {', `${LOW_CLOUD(at, steps)}\n  void main() {`)
  .replace('gl_FragColor = vec4(c,1.0); return;', 'gl_FragColor = vec4(lowCloud(c,mat3(uViewInv)*normalize(P),120000.0),1.0); return;')
  .replace(/gl_FragColor = vec4\(c, 1\.0\);\n  }/, 'gl_FragColor = vec4(lowCloud(c, mat3(uViewInv)*normalize(P), dist), 1.0);\n  }')

// Temporal antialiasing: Karis, "High Quality Temporal Supersampling", Advances 2014 (jitter, history
// reprojection, neighbourhood clamp, luminance-weighted blend against fireflies); Salvi, "An Excursion in
// Temporal Supersampling", GDC 2016 (variance clipping in YCoCg). History is read with a Catmull-Rom
// filter so it stays sharp under the drift.
const TAA_FRAG = /* glsl */ `
  uniform sampler2D tColor;
  uniform sampler2D tHistory;
  uniform mat4 uInvViewProj;
  uniform mat4 uPrevViewProj;
  uniform vec2 uRes;
  uniform float uReset;
  uniform float uAlpha;
  uniform sampler2D tDepth;
  varying vec2 vUv;

  vec3 toYCoCg(vec3 c) { return vec3(0.25 * c.r + 0.5 * c.g + 0.25 * c.b, 0.5 * c.r - 0.5 * c.b, -0.25 * c.r + 0.5 * c.g - 0.25 * c.b); }
  vec3 fromYCoCg(vec3 c) { return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
  // A tone-mapped space for the blend, so a bright pixel does not dominate (Karis 2014).
  #ifdef NEAR_CITY
  // Compress much brighter outliers relative to the frame after dark.
  uniform float pivot;
  #else
  const float pivot = 8.0;
  #endif
  vec3 tm(vec3 c) { return c / (pivot + max(max(c.r, c.g), c.b)); }
  vec3 itm(vec3 c) {
    c = clamp(c, 0.0, 0.995);
    return pivot * c / (1.0 - max(max(c.r, c.g), c.b));
  }

  // Catmull-Rom history read in nine bilinear taps.
  vec3 history(vec2 uv) {
    vec2 pos = uv * uRes;
    vec2 c = floor(pos - 0.5) + 0.5;
    vec2 f = pos - c;
    vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
    vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
    vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
    vec2 w3 = f * f * (-0.5 + 0.5 * f);
    vec2 w12 = w1 + w2;
    vec2 o12 = w2 / w12;
    vec2 t0 = (c - 1.0) / uRes;
    vec2 t3 = (c + 2.0) / uRes;
    vec2 t12 = (c + o12) / uRes;
    vec3 r = vec3(0.0);
    r += tm(texture(tHistory, vec2(t0.x, t0.y)).rgb) * w0.x * w0.y;
    r += tm(texture(tHistory, vec2(t12.x, t0.y)).rgb) * w12.x * w0.y;
    r += tm(texture(tHistory, vec2(t3.x, t0.y)).rgb) * w3.x * w0.y;
    r += tm(texture(tHistory, vec2(t0.x, t12.y)).rgb) * w0.x * w12.y;
    r += tm(texture(tHistory, vec2(t12.x, t12.y)).rgb) * w12.x * w12.y;
    r += tm(texture(tHistory, vec2(t3.x, t12.y)).rgb) * w3.x * w12.y;
    r += tm(texture(tHistory, vec2(t0.x, t3.y)).rgb) * w0.x * w3.y;
    r += tm(texture(tHistory, vec2(t12.x, t3.y)).rgb) * w12.x * w3.y;
    r += tm(texture(tHistory, vec2(t3.x, t3.y)).rgb) * w3.x * w3.y;
    return max(r, vec3(0.0));
  }

  void main() {
    vec2 px = 1.0 / uRes;
    vec3 cur = tm(texture(tColor, vUv).rgb);
    vec3 m1 = vec3(0.0);
    vec3 m2 = vec3(0.0);
    vec3 nMin = vec3(1e9);
    vec3 nMax = vec3(-1e9);
    for (int y = -1; y <= 1; y++)
      for (int x = -1; x <= 1; x++) {
        vec3 s = toYCoCg(tm(texture(tColor, vUv + vec2(x, y) * px).rgb));
        m1 += s;
        m2 += s * s;
        nMin = min(nMin, s);
        nMax = max(nMax, s);
      }
    m1 /= 9.0;
    vec3 sigma = sqrt(max(m2 / 9.0 - m1 * m1, 0.0));
    // Where this pixel was last frame: from its depth and last frame's matrices.
    float d = texture(tDepth, vUv).r;
    vec4 wp = uInvViewProj * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
    wp /= wp.w;
    vec4 pc = uPrevViewProj * wp;
    vec2 prev = pc.xy / pc.w * 0.5 + 0.5;
    bool off = prev.x < 0.0 || prev.x > 1.0 || prev.y < 0.0 || prev.y > 1.0;
    if (uReset > 0.5 || off) { gl_FragColor = vec4(itm(cur), 1.0); return; }
    vec3 h = toYCoCg(history(prev));
    // Clip the history toward the neighbourhood's mean, inside its box of 1.25 sigma.
    // (Never outside the neighbourhood's own range: a box wider than it lets the Catmull-Rom read's
    // overshoot through.)
    #ifdef NEAR_CITY
    // At this scale a single spoke or pinnacle can be the only bright
    // sample in the box. Still reject anything outside the current range.
    const float width = 1.8;
    #else
    const float width = 1.25;
    #endif
    vec3 lo = max(m1 - width * sigma, nMin);
    vec3 hi = min(m1 + width * sigma, nMax);
    vec3 center = 0.5 * (hi + lo);
    vec3 ext = 0.5 * (hi - lo) + 1e-5;
    vec3 v = h - center;
    vec3 a = abs(v / ext);
    float m = max(a.x, max(a.y, a.z));
    #ifdef NEAR_CITY
    // A subpixel feature may vanish for one jitter sample. Soften
    // small corrections, but reject a disocclusion in a single frame.
    if (m > 1.0) {
      vec3 clipped = center + v / m;
      float delta = abs(clipped.x - h.x);
      h = mix(clipped, h, 0.60 * (1.0 - smoothstep(0.06, 0.22, delta)));
    }
    #else
    if (m > 1.0) h = center + v / m;
    #endif
    h = fromYCoCg(h);
    gl_FragColor = vec4(itm(mix(h, cur, uAlpha)), 1.0);
  }
`

// The same pass for a night of ten thousand lit windows two or three pixels across, whose edges came and went with the jitter:
// a wider box, more of the history kept outside it, and (`jitter`) a shorter step from frame to frame.
const steadier = ({ box, keep, past }) => TAA_FRAG
  .replace('const float width = 1.8;', `const float width = ${box.toFixed(2)};`)
  .replace('0.60 * (1.0 - smoothstep(0.06, 0.22, delta))', `${keep.toFixed(2)} * (1.0 - smoothstep(${past.map((v) => v.toFixed(2)).join(', ')}, delta))`)

// Bloom: Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", Advances 2014. The
// 13-tap downsample (with Karis's average on the first level, against fireflies) and the 3x3 tent
// upsample, summed down the chain. No threshold: a few percent of the whole image, as a lens scatters.
const DOWN_FRAG = /* glsl */ `
  uniform sampler2D tSrc;
  uniform vec2 uTexel;
  uniform float uFirst;
  varying vec2 vUv;
  vec3 s(vec2 o) { return texture(tSrc, vUv + o * uTexel).rgb; }
  float kw(vec3 c) { return 1.0 / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); }
  void main() {
    vec3 a = s(vec2(-2, 2)), b = s(vec2(0, 2)), c = s(vec2(2, 2));
    vec3 d = s(vec2(-2, 0)), e = s(vec2(0, 0)), f = s(vec2(2, 0));
    vec3 g = s(vec2(-2, -2)), h = s(vec2(0, -2)), i = s(vec2(2, -2));
    vec3 j = s(vec2(-1, 1)), k = s(vec2(1, 1)), l = s(vec2(-1, -1)), m = s(vec2(1, -1));
    vec3 g0 = (a + b + d + e) * 0.25, g1 = (b + c + e + f) * 0.25, g2 = (d + e + g + h) * 0.25, g3 = (e + f + h + i) * 0.25, g4 = (j + k + l + m) * 0.25;
    if (uFirst > 0.5) {
      float w0 = kw(g0), w1 = kw(g1), w2 = kw(g2), w3 = kw(g3), w4 = kw(g4);
      gl_FragColor = vec4((g0 * w0 * 0.125 + g1 * w1 * 0.125 + g2 * w2 * 0.125 + g3 * w3 * 0.125 + g4 * w4 * 0.5) / (w0 * 0.125 + w1 * 0.125 + w2 * 0.125 + w3 * 0.125 + w4 * 0.5), 1.0);
    } else {
      gl_FragColor = vec4(g4 * 0.5 + (g0 + g1 + g2 + g3) * 0.125, 1.0);
    }
  }
`
const UP_FRAG = /* glsl */ `
  uniform sampler2D tSrc; // the smaller level, upsampled
  uniform sampler2D tBase; // this level's downsample
  uniform vec2 uTexel;
  varying vec2 vUv;
  vec3 s(vec2 o) { return texture(tSrc, vUv + o * uTexel).rgb; }
  void main() {
    vec3 t = (s(vec2(-1, 1)) + 2.0 * s(vec2(0, 1)) + s(vec2(1, 1)) + 2.0 * s(vec2(-1, 0)) + 4.0 * s(vec2(0, 0)) + 2.0 * s(vec2(1, 0)) + s(vec2(-1, -1)) + 2.0 * s(vec2(0, -1)) + s(vec2(1, -1))) / 16.0;
    gl_FragColor = vec4(texture(tBase, vUv).rgb + t, 1.0);
  }
`

// The camera: exposure, then the grade (white balance, saturation, contrast round middle grey, in linear
// light before the curve), AgX (three's AgXToneMapping: Sobotka's AgX via Filament), sRGB.
const FINAL_FRAG = /* glsl */ `
  uniform sampler2D tColor;
  uniform sampler2D tBloom;
  uniform sampler2D tMeter; // the bloom chain's smallest level: the frame's mean
  uniform float uBloom;
  uniform float uExposure; // incident-light metering (look.js)
  uniform float uMeter; // how much of the exposure is the frame's own mean (a camera's matrix meter)
  uniform float uKey;
  uniform float uExpMax;
  uniform vec3 uBalance;
  uniform float uSaturation;
  uniform float uContrast;
  uniform vec3 uLift;
  varying vec2 vUv;
  void main() {
    vec3 c = texture(tColor, vUv).rgb;
    c = mix(c, texture(tBloom, vUv).rgb / 6.0, uBloom);
    // Reflected-light metering: the mean luminance of the frame (4 x 4 reads of its 1/64 copy), centre
    // weighted, against a key; blended in the log domain with the incident reading.
    float mean = 0.0;
    float wsum = 0.0;
    for (int y = 0; y < 4; y++)
      for (int x = 0; x < 4; x++) {
        vec2 at = (vec2(x, y) + 0.5) / 4.0;
        float w = 1.0 - 0.5 * length(at - 0.5);
        mean += dot(texture(tMeter, at).rgb, vec3(0.2126, 0.7152, 0.0722)) * w;
        wsum += w;
      }
    mean /= wsum;
    float reflected = uKey / max(mean, 1e-5);
    float exposure = min(exp(mix(log(uExposure), log(reflected), uMeter)), uExpMax);
    c *= exposure * uBalance;
    float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = max(mix(vec3(y), c, uSaturation), 0.0);
    // Contrast as a power round 0.18 (log-space contrast), and a lift of the blacks.
    c = 0.18 * pow(c / 0.18 + 1e-6, vec3(uContrast));
    c += uLift;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const HALTON = (i, b) => {
  let f = 1
  let r = 0
  while (i > 0) {
    f /= b
    r += f * (i % b)
    i = Math.floor(i / b)
  }
  return r
}

export class Pipeline {
  constructor(renderer, atmosphere, { near = false, taa = true, bloom = true, ssr = true, smallReflection = false, shaftSteps = 8, sky = '', lowCloud = null, steady = null } = {}) {
    this.renderer = renderer
    this.atmosphere = atmosphere
    this.ssr = ssr
    this.reflectionScale = smallReflection ? 0.5 : 1
    this.taa = taa
    this.wobble = steady?.jitter ?? 1
    this.bloomOn = bloom
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.quadScene = new THREE.Scene()
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
    this.quad.frustumCulled = false
    this.quadScene.add(this.quad)
    const mat = (frag, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra })
    this.copy = mat(COPY_FRAG, { tColor: { value: null }, tDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() } })
    this.ap = mat(`#define SHAFT_STEPS ${shaftSteps}\n` + (near ? '#define NEAR_CITY\n' + sky + (lowCloud ? cloudOnHills(lowCloud, shaftSteps < 8 ? 5 : 10) : AP_FRAG) : AP_FRAG), {
      ...(lowCloud ? { uLowCloud: { value: new THREE.Vector2(2500, 0) } } : {}),
      tColor: { value: null },
      tDepth: { value: null },
      uInvProj: { value: new THREE.Matrix4() },
      tScatter: { value: atmosphere.apScatter.texture },
      tTransmit: { value: atmosphere.apTransmit.texture },
      uSunE: { value: 1 },
      uSkyGain: { value: 0 },
      tDome: { value: null },
      uSkyLight: { value: new THREE.Vector3() },
      uOpenSky: { value: 0 },
      uHaloAt: { value: new THREE.Vector4() },
      uHalo: { value: new THREE.Vector3() },
      uCoastal: { value: 0 },
      uWeather: { value: new THREE.Vector4() },
      uBeacon: { value: new THREE.Vector4() },
      uTrueSun: { value: new THREE.Vector3() },
      uDrift: { value: new THREE.Vector2() },
      uIncident: { value: 1 },
      uOn: { value: 1 },
      tShadow: { value: null },
      uShadowMatrix: { value: new THREE.Matrix4() },
      uViewInv: { value: new THREE.Matrix4() },
      uSunL: { value: new THREE.Vector3() },
      uSunDirW: { value: new THREE.Vector3() },
      uRayleighKm: { value: atmosphere.uniforms.uRayleigh.value },
      uMieScatKm: { value: 0 },
      uMieH: { value: atmosphere.uniforms.uMieH.value },
      uMieG: { value: atmosphere.uniforms.uMieG.value },
      uShafts: { value: 0 },
      uGtao: { value: 0 },
      uRes: { value: new THREE.Vector2() },
      uProj11: { value: 1 },
      uNoise: { value: 0 },
    })
    this.taaMat = mat(near ? '#define NEAR_CITY\n' + (steady ? steadier(steady) : TAA_FRAG) : TAA_FRAG, { tColor: { value: null }, tHistory: { value: null }, tDepth: { value: null }, uInvViewProj: { value: new THREE.Matrix4() }, uPrevViewProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() }, uReset: { value: 1 }, uAlpha: { value: near ? 0.07 : 0.1 }, pivot: { value: 8 } })
    this.down = mat(DOWN_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 } })
    this.up = mat(UP_FRAG, { tSrc: { value: null }, tBase: { value: null }, uTexel: { value: new THREE.Vector2() } })
    this.final = mat(FINAL_FRAG, {
      tColor: { value: null },
      tBloom: { value: null },
      tMeter: { value: null },
      uBloom: { value: 0.04 },
      uExposure: { value: 1 },
      uMeter: { value: 0 },
      uKey: { value: 0.18 },
      uExpMax: { value: 1 },
      uBalance: { value: new THREE.Vector3(1, 1, 1) },
      uSaturation: { value: 1 },
      uContrast: { value: 1 },
      uLift: { value: new THREE.Vector3() },
    }, { toneMapped: true })
    this.size = new THREE.Vector2(-1, -1)
    this.frame = 0
    this.prevViewProj = new THREE.Matrix4()
    this.unjittered = new THREE.Matrix4()
    this.reset = true
  }

  target(w, h, opts = {}) {
    return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...opts })
  }

  setSize(w, h) {
    if (w === this.size.x && h === this.size.y) return
    this.dispose(false)
    this.size.set(w, h)
    const depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType)
    this.sceneRT = this.target(w, h, { depthBuffer: true, depthTexture, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    this.buildRT = this.ssr ? this.target(Math.ceil(w * this.reflectionScale), Math.ceil(h * this.reflectionScale), { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }) : null
    this.apRT = this.target(w, h)
    this.hist = [this.target(w, h), this.target(w, h)]
    this.downs = []
    this.ups = []
    let bw = w
    let bh = h
    for (let i = 0; i < 6; i++) {
      bw = Math.max(1, Math.round(bw / 2))
      bh = Math.max(1, Math.round(bh / 2))
      this.downs.push(this.target(bw, bh))
      this.ups.push(this.target(bw, bh))
    }
    realUniforms.uRes.value.set(w, h)
    this.reset = true
  }

  pass(material, target) {
    this.quad.material = material
    this.renderer.setRenderTarget(target)
    this.renderer.render(this.quadScene, this.camera)
  }

  // Jitters the camera's projection for this frame (Halton 2, 3 over 16 frames).
  jitter(camera) {
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    this.unjittered.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (!this.taa) return
    const i = (this.frame % 16) + 1
    const jx = (HALTON(i, 2) - 0.5) * this.wobble
    const jy = (HALTON(i, 3) - 0.5) * this.wobble
    camera.projectionMatrix.elements[8] += (2 * jx) / this.size.x
    camera.projectionMatrix.elements[9] += (2 * jy) / this.size.y
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }

  // `parts`: { buildings: [objects], ground: [objects], late: [near-camera precipitation] };
  // `look`: { exposure, meter, key, exposureMax, balance, saturation, contrast, lift, bloom, sunE, sunDir,
  // aerial, sky (a texture for the background) }.
  render(scene, camera, parts, look) {
    const r = this.renderer
    const autoClear = r.autoClear
    r.autoClear = false
    const show = (list, v) => list.forEach((o) => (o.visible = v))

    // 1. Buildings.
    show(parts.ground, false)
    show(parts.late, false)
    scene.background = look.sky ?? null
    r.setRenderTarget(this.sceneRT)
    r.clear(true, true, true)
    r.render(scene, camera)
    // 2. Their radiance and depth, for the ground's reflections.
    if (this.ssr) {
      this.copy.uniforms.tColor.value = this.sceneRT.texture
      this.copy.uniforms.tDepth.value = this.sceneRT.depthTexture
      this.copy.uniforms.uInvProj.value.copy(camera.projectionMatrixInverse)
      this.pass(this.copy, this.buildRT)
      realUniforms.tBuild.value = this.buildRT.texture
    }
    realUniforms.uFrame.value = this.frame % 64
    // 3. The ground.
    show(parts.buildings, false)
    show(parts.ground, true)
    scene.background = null
    r.setRenderTarget(this.sceneRT)
    r.render(scene, camera)
    show(parts.buildings, true)

    // 4. Aerial perspective.
    this.atmosphere.volume(camera, this.unjitteredInverse(), look)
    const ap = this.ap.uniforms
    ap.tColor.value = this.sceneRT.texture
    ap.tDepth.value = this.sceneRT.depthTexture
    ap.uInvProj.value.copy(camera.projectionMatrixInverse)
    ap.uSunE.value = look.sunE
    const l = look.weather
    if (look.beacon) ap.uBeacon.value.fromArray(look.beacon)
    else ap.uBeacon.value.w = 0
    if (l) {
      ap.uSkyLight.value = look.skyLight
      ap.uSkyGain.value = look.skyGain
      ap.tDome.value = look.skyGain ? look.sky : null
      ap.uOpenSky.value = look.openSky ? 1 : 0
      if (look.halo) {
        ap.uHalo.value.copy(look.halo.light)
        ap.uHaloAt.value.fromArray(look.halo.at)
      }
      ap.uCoastal.value = look.coastal ? 1 : 0
      ap.uWeather.value.set(look.clouds ? l.cover : 0, look.glare ?? 0, l.alt, l.fog)
      if (l.lowCloud) ap.uLowCloud?.value.set(l.lowCloud[0], look.clouds ? l.lowCloud[1] : 0)
      ap.uTrueSun.value.fromArray(l.sunTrue)
      ap.uIncident.value = 1 / look.exposure
      ap.uDrift.value.fromArray(l.cloudShift).multiplyScalar(0.22)
    } else ap.uWeather.value.x = -1
    ap.uOn.value = look.aerial === false ? 0 : 1
    ap.uShafts.value = look.shafts && look.shadow?.map ? 1 : 0
    ap.tShadow.value = look.shadow?.map?.depthTexture ?? null
    if (look.shadow) ap.uShadowMatrix.value.copy(look.shadow.matrix)
    ap.uViewInv.value.copy(camera.matrixWorld)
    ap.uSunL.value.fromArray(look.sunL)
    ap.uSunDirW.value.fromArray(look.sunDirW)
    ap.uMieScatKm.value = look.mieScat
    ap.uGtao.value = look.gtao ?? 0
    ap.uRes.value.copy(this.size)
    ap.uProj11.value = camera.projectionMatrix.elements[5]
    ap.uNoise.value = (this.frame % 64) * 1.618
    this.pass(this.ap, this.apRT)
    let image = this.apRT

    // 5. Temporal antialiasing.
    if (this.taa) {
      const [prev, next] = this.frame % 2 ? [this.hist[1], this.hist[0]] : [this.hist[0], this.hist[1]]
      const t = this.taaMat.uniforms
      t.pivot.value = Math.min(8, Math.max(1, 1.15 / look.exposure))
      t.tColor.value = this.apRT.texture
      t.tHistory.value = prev.texture
      t.tDepth.value = this.sceneRT.depthTexture
      // History is on the output grid. Reproject pixel centres without the current subpixel offset.
      t.uInvViewProj.value.copy(this.unjitteredInverse())
      t.uPrevViewProj.value.copy(this.prevViewProj)
      t.uRes.value.copy(this.size)
      t.uReset.value = this.reset ? 1 : 0
      this.pass(this.taaMat, next)
      image = next
    }
    this.prevViewProj.copy(this.unjittered)
    this.reset = false

    // 6. Bloom.
    let bloom = null
    if (this.bloomOn) {
      let src = image
      for (let i = 0; i < this.downs.length; i++) {
        const d = this.down.uniforms
        d.tSrc.value = src.texture
        d.uTexel.value.set(1 / src.width, 1 / src.height)
        d.uFirst.value = i === 0 ? 1 : 0
        this.pass(this.down, this.downs[i])
        src = this.downs[i]
      }
      let up = this.downs[this.downs.length - 1]
      for (let i = this.downs.length - 2; i >= 0; i--) {
        const u = this.up.uniforms
        u.tSrc.value = up.texture
        u.tBase.value = this.downs[i].texture
        u.uTexel.value.set(1 / up.width, 1 / up.height)
        this.pass(this.up, this.ups[i])
        up = this.ups[i]
      }
      bloom = up
    }

    // 7. To the screen.
    const f = this.final.uniforms
    f.tColor.value = image.texture
    f.tBloom.value = bloom?.texture ?? image.texture
    f.uBloom.value = bloom ? look.bloom : 0
    f.uExposure.value = look.exposure
    f.tMeter.value = this.bloomOn ? this.downs[this.downs.length - 1].texture : image.texture
    f.uMeter.value = this.bloomOn ? look.meter : 0
    f.uKey.value = look.key
    f.uExpMax.value = look.exposureMax
    f.uBalance.value.fromArray(look.balance)
    f.uSaturation.value = look.saturation
    f.uContrast.value = look.contrast
    f.uLift.value.setScalar(look.lift)
    this.pass(this.final, null)
    // Fast particles have no scene motion vectors. Composite them over the
    // resolved image so the temporal filter cannot erase them or leave trails.
    if (look.precipitation) {
      show(parts.buildings, false)
      show(parts.ground, false)
      show(parts.late, true)
      r.render(scene, camera)
      show(parts.buildings, true)
      show(parts.ground, true)
    }
    r.autoClear = autoClear
    this.frame++
  }

  unjitteredInverse() {
    return (this._uinv ??= new THREE.Matrix4()).copy(this.unjittered).invert()
  }

  dispose(all = true) {
    for (const t of [this.sceneRT, this.buildRT, this.apRT, ...(this.hist ?? []), ...(this.downs ?? []), ...(this.ups ?? [])]) t?.dispose()
    this.sceneRT?.depthTexture?.dispose()
    if (all) this.quad.geometry.dispose()
    if (all) for (const m of [this.copy, this.ap, this.taaMat, this.down, this.up, this.final]) m.dispose()
  }
}
