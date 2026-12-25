// Cloud lying on Hong Kong's hills. The Peak stands in it on many days of a damp spring.
//
// Its base is worked out, not measured: rising air cools by about 9.8 degrees C a kilometre and its dew point falls by about
// 1.8, so the two meet, and cloud forms, some 125 metres up for each degree between them (Lawrence, "The Relationship between
// Relative Humidity and the Dewpoint Temperature in Moist Air", Bulletin of the American Meteorological Society, 2005).
// How much of the sky it covers is the forecast's own low cloud. Without all three readings there is none.

export const cloudBase = (tempC, dewPointC) => 125 * Math.max(0, tempC - dewPointC)

// [metres above the sea, share of the sky]
export function lowCloudOf(wx) {
  const c = wx?.current
  if (c?.cloudLow == null || c.tempC == null || c.dewPointC == null) return [2500, 0]
  return [cloudBase(c.tempC, c.dewPointC), c.cloudLow / 100]
}

// Drawn over the finished picture from its depth, a few steps along each ray: nothing before `from` metres, so that the harbour
// and its first towers stand clear of it, as the lens does.
export const LOW_CLOUD = ([from, full], steps) => /* glsl */ `
  uniform vec2 uLowCloud; // its base in metres, the share of the sky it covers
  float hillCloud(vec3 p, float storm) {
    vec2 q = p.xz + uDrift*2600.0;
    float ragged = cNoise(q/520.0)*0.62 + cNoise(q/210.0+vec2(7.0,p.y/160.0))*0.38;
    // Broken cloud leaves some of the hills out; a full deck has no gaps, only a torn lower edge.
    float here = smoothstep(1.0-uLowCloud.y-0.16, 1.0-uLowCloud.y+0.16, cNoise(q/1500.0+3.0)*0.55+ragged*0.45);
    here = mix(here, 1.0, smoothstep(0.7,0.95,uLowCloud.y));
    float base = uLowCloud.x + 230.0*(0.5-ragged);
    float body = smoothstep(base-20.0, base+80.0, p.y);
    return here * body * (1.0 - (1.0-storm)*smoothstep(base+190.0, base+330.0, p.y));
  }
  vec3 lowCloud(vec3 c, vec3 ray, float depth) {
    if (uLowCloud.y < 0.02 || uLowCloud.x > 640.0) return c;
    vec3 eye = uViewInv[3].xyz;
    float far = min(depth, 5200.0);
    // From where the ray passes the lowest the base hangs.
    float at = ray.y > 1e-4 ? max(${from.toFixed(1)}, (uLowCloud.x-118.0-eye.y)/ray.y) : ${from.toFixed(1)};
    if (at >= far || eye.y+ray.y*(ray.y>0.0 ? far : at) < uLowCloud.x-118.0) return c;
    float storm = smoothstep(0.6,1.0,uWeather.x);
    float jitter = hash(vUv*uRes+uNoise*5.3);
    float dt = (far-at)/${steps.toFixed(1)}, thick = 0.0;
    for (int i=0; i<${steps}; i++) {
      float t = at+(float(i)+jitter)*dt;
      float d = hillCloud(eye+ray*t, storm)*smoothstep(${from.toFixed(1)},${full.toFixed(1)},t);
      thick += d*dt;
    }
    float veil = (1.0-exp(-thick*0.0062))*(1.0-uWeather.w);
    if (veil < 0.003) return c;
    // Under a deck it is the deck. In the clear it is lit by the sky and the sun, and after dark by the city below it.
    float dark = 1.0-smoothstep(-8.5,-3.5,uWeather.z);
    vec3 lit = uSkyLight/3.141593*1.05 + uSunL*0.2/3.141593 + dark*mix(SKY_DECK,SKY_GLOW_DECK,0.8)*uIncident;
    // (Open sky already shows its deck, folds and all; a hill in cloud takes the same folds, as if the ray had gone on.)
    vec3 deck = depth > 30000.0 || storm <= 0.0 ? c : skylineAir(c, normalize(vec3(ray.x,max(ray.y,0.004),ray.z)), 120000.0);
    return mix(c, mix(lit,deck,storm), veil);
  }
`
