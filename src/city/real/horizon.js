// Beyond the city volume, converge ground and air to one horizon radiance.
// Sample the cloud field by direction so the bank stays put as the lens drifts.
// The low deck has a dark base and brighter, eroded edges towards the sun.
import { CLOUDS_GLSL } from './clouds.js'

// (SKY_*: skySettings in cityLight.js.)
export const HORIZON = /* glsl */ `
  #ifdef NEAR_CITY
  uniform float uSkyGain;
  uniform samplerCube tDome;
  uniform vec3 uSkyLight;
  #endif
  uniform float uCoastal;
  uniform float uOpenSky; // 1: the subject stands in a tall field of sky (Tokyo, Sydney)
  uniform vec4 uWeather; // cover, 1 where a low sun stands in the frame (Paris, Tokyo), solar altitude (degrees), fog
  uniform vec3 uTrueSun;
  uniform vec2 uDrift;
  uniform float uIncident;
  uniform vec4 uBeacon; // east and south, azimuth, power
  #ifdef NEAR_CITY
  uniform vec4 uHaloAt; // the lit tower: east, south, height; w how thick the air is with drops
  uniform vec3 uHalo;
  // The lit tower seen in the drops between: light scattered once out of a line source falls off as one over the distance
  // of the sight line from it. Nothing in front of the tower's own distance shows it.
  vec3 haloLight(vec3 ray, float depth) {
    if (uHaloAt.w <= 0.0) return vec3(0.0);
    vec3 eye = uViewInv[3].xyz;
    float flat2 = max(1e-4,dot(ray.xz,ray.xz));
    float t = min(dot(uHaloAt.xy-eye.xz,ray.xz)/flat2, depth);
    if (t <= 0.0) return vec3(0.0);
    vec3 p = eye+ray*t;
    #ifdef HALO_ORB
      // (Mecca's clock is one bright thing high in the air, not a lit shaft.)
      float orb = distance(p,vec3(uHaloAt.x,uHaloAt.z,uHaloAt.y));
      return uHalo*uHaloAt.w*(26.0/(orb+26.0))*exp(-orb/230.0)*uIncident;
    #endif
    float away = length(vec2(distance(p.xz,uHaloAt.xy), max(0.0,p.y-uHaloAt.z)));
    // Brightest by the projectors: the foot and the two decks.
    float lit = 0.45+0.9*exp(-p.y/90.0)+0.8*exp(-pow((p.y-370.0)/55.0,2.0))+0.7*exp(-pow((p.y-470.0)/40.0,2.0));
    return uHalo*uHaloAt.w*lit*(26.0/(away+26.0))*exp(-away/230.0)*uIncident;
  }
  #endif
  // Closest approach of a sight line to the beacon axis. Two opposed
  // cones, widening through the mist and occluded at the scene depth.
  vec3 beamLight(vec3 ray, float depth) {
    if (uBeacon.w <= 0.0) return vec3(0.0);
    vec3 fromEye = vec3(uBeacon.x,288.0,uBeacon.y)-uViewInv[3].xyz;
    vec3 axis = vec3(cos(uBeacon.z),0.0,sin(uBeacon.z));
    vec3 n = ray-dot(ray,axis)*axis;
    float t = clamp(dot(n,fromEye)/max(0.0001,dot(n,n)),0.0,depth);
    vec3 p = ray*t-fromEye;
    float along = dot(p,axis);
    float width = 0.98 + 0.018*abs(along);
    float radius = length(p-axis*along)/width;
    float radiance = exp(-radius*radius-abs(along)/370.0) / sqrt(width);
    return vec3(0.185,0.22,0.28)*radiance*uBeacon.w*uIncident;
  }
  ${CLOUDS_GLSL}
  float strata(vec2 p) {
    float a = 0.0;
    float gain = 0.52;
    for(int i=0; i<6; ++i) {
      a += gain * cNoise(p);
      p = mat2(1.72,1.14,-1.14,1.72) * p + 3.7;
      gain *= 0.51;
    }
    return a;
  }

  // Tokyo's clouds lie on a plane overhead, so they foreshorten toward the horizon: streaks of cirrus in a
  // clear sky, merging into a rolling deck as the cover rises. Their shape: the body, the relief toward the sun, the
  // layer's own thickness, and the opacity.
  vec4 openShape(vec3 ray, float cover, float storm) {
    vec2 p = ray.xz / (ray.y + 0.11) * 0.52 + uDrift * 1.4 + 4.0;
    vec2 warp = vec2(strata(p * 0.8), strata(p * 0.8 + 9.3)) - 0.5;
    float billow = strata(p * 1.35 + 1.1 * warp);
    vec2 grain = mat2(0.83, -0.56, 0.56, 0.83) * p;
    float streak = strata(grain * vec2(0.5, 2.7) + 1.9 * warp);
    float layer = mix(0.62 * streak + 0.38 * billow, billow, smoothstep(0.2, 0.65, cover));
    float from = mix(0.53, 0.1, cover);
    float body = smoothstep(from, from + mix(0.33, 0.28, cover), layer);
    vec2 sunward = normalize(uTrueSun.xz + 1e-5) * 0.17;
    float relief = clamp(0.5 + (billow - strata(p * 1.35 + 1.1 * warp + sunward)) * mix(1.7, 1.15, storm), 0.0, 1.0);
    return vec4(body, relief, layer, body * smoothstep(0.0, 0.065, cover) * mix(0.72, 1.0, smoothstep(0.1, 0.7, cover)));
  }
  // The cloud's colour and its opacity.
  vec4 openClouds(vec3 ray, float cover, float storm, float day, float dark, float sunset) {
    vec4 shape = openShape(ray, cover, storm);
    float body = shape.x, relief = shape.y, layer = shape.z;
    vec3 lit = mix(vec3(0.9, 0.96, 1.08), vec3(1.46, 1.42, 1.36), relief * 0.65 + 0.35 * (1.0 - body));
    // Low sun: the undersides toward it burn, the far side of the sky turns rose.
    float near = 0.5 + 0.5 * dot(normalize(ray.xz + 1e-5), normalize(uTrueSun.xz + 1e-5));
    lit *= mix(vec3(1.0), mix(vec3(0.86, 0.6, 0.68), vec3(1.32, 0.7, 0.42), near), sunset);
    // The deck: grey with a lighter, slightly warm weave, brighter low down where it is seen through less.
    vec3 deck = mix(vec3(0.5, 0.545, 0.62), vec3(0.94, 0.97, 1.0), relief * 0.55 + 0.3 * (1.0 - layer)) * mix(1.06, 0.8, smoothstep(0.02, 0.34, ray.y));
    lit = mix(lit, deck, storm) * (0.3 + 0.7 * day);
    // After dark the city lights its clouds from below, most of all along the horizon.
    float low = exp(-max(ray.y, 0.0) * 6.5);
    vec3 urban = mix(vec3(0.026, 0.034, 0.06), vec3(0.122, 0.101, 0.115), low) * (0.72 + 0.6 * relief);
    lit = mix(lit, urban, dark);
    return vec4(lit, shape.w * mix(1.0, 0.55, dark * (1.0 - storm)));
  }

  #ifdef NEAR_CITY
  // Roll off the forward-scattering peak separately from buildings,
  // reflections and the solar disc. Keep the hue of the scattered beam.
  vec3 airHighlight(vec3 c) {
    float peak = max(c.r, max(c.g,c.b)) / uIncident;
    // (Tokyo's lens looks at the sun through ten kilometres of air: held lower, the glow keeps its colour and
    // Skytree stands dark against it.)
    float knee = mix(1.35, SKY_KNEE, uOpenSky);
    float most = mix(2.2, SKY_MOST, uOpenSky);
    float over = max(0.0, peak-knee);
    // (ACES turns a bright orange to mustard: lean away from it as the glow brightens.)
    c *= mix(vec3(1.0), vec3(1.05,0.93,0.98), uOpenSky*min(1.0,over)*clamp(1.5-1.6*c.b/max(c.r,1e-6),0.0,1.0));
    return c * (1.0 + over/(1.0+over/most)/knee) / (1.0+over/knee);
  }
  #endif

  vec3 skylineAir(vec3 c, vec3 ray, float range) {
    float cover = uWeather.x;
    float storm = smoothstep(0.6,1.0,cover);
    float day = smoothstep(-5.5, 4.5, uWeather.z);
    float sunset = (1.0-smoothstep(0.0, 12.0, abs(uWeather.z))) * smoothstep(-7.0, -1.0, uWeather.z);

    #ifdef NEAR_CITY
    if (uSkyGain > 0.0) {
      // The horizon texels straddle the ground and sky hemispheres.
      // Blend into the diffuse deck where the shallow ray never reaches it.
      float h = max(0.0, ray.y);
      vec4 lowAir = textureCube(tDome, normalize(vec3(ray.x, 0.036+h, ray.z)));
      vec4 upperAir = textureCube(tDome, normalize(vec3(ray.x, 0.84+h, ray.z)));
      // The open sky draws its clouds below: take the cube's coarse ones out of the air behind them.
      vec3 low = lowAir.rgb * mix(1.0, lowAir.a, uOpenSky) * uSkyGain;
      vec3 upper = upperAir.rgb * mix(1.0, upperAir.a, uOpenSky) * uSkyGain;
      // Tokyo sees fifteen degrees of sky, not five: the same change from haze to blue, spread over them.
      // (Under a low sun Sydney's, seen past the sun itself, takes longer: SKY_TALLER.)
      float lowSun = smoothstep(-2.5,0.5,uWeather.z) * (1.0-smoothstep(5.0,13.0,uWeather.z));
      float tall = mix(1.0, 2.5, uOpenSky) + SKY_TALLER*lowSun*smoothstep(-0.3,0.75,dot(normalize(ray.xz+1e-5),normalize(uTrueSun.xz+1e-5)));
      vec3 dome = mix(low, upper, 0.12 + 0.84*smoothstep(0.0, 0.08*tall, h));
      vec3 diffuse = uSkyLight / 3.141593;
      // At grazing angles aerosols desaturate the whole low-resolution
      // cube. Resolve the blue molecular component above the horizon,
      // retaining the computed brightness and forward-scattered glow.
      vec3 rayleigh = vec3(0.005802,0.013558,0.0331);
      float blue = smoothstep(0.0,mix(0.104,0.075,lowSun)*mix(1.0+uWeather.y,tall,uOpenSky),h) * (1.0-storm) * smoothstep(-6.0,0.0,uWeather.z);
      blue *= 1.0 - smoothstep(SKY_WASH.x,SKY_WASH.y,dot(ray,uTrueSun));
      vec3 azure = diffuse*rayleigh/0.0145;
      // (As bright as the computed sky is in that direction, and the hue the winter photographs have.)
      if (uOpenSky > 0.5) azure = dot(upper,vec3(0.2126,0.7152,0.0722)) * SKY_AZURE;
      // With the sun well up, the winter photographs' sky pales to the white of a sunlit wall at the horizon and
      // is a clean azure above it. The coarse cube holds neither.
      float high = uOpenSky * (1.0-storm) * smoothstep(9.0,24.0,uWeather.z);
      dome *= mix(vec3(1.0), SKY_PALE, high*exp(-h*6.0));
      azure = mix(azure, dot(azure,vec3(0.2126,0.7152,0.0722))*SKY_AZURE_GAIN*SKY_AZURE_HIGH, high);
      dome = mix(dome, azure, mix(mix(0.6,0.74,lowSun),0.82,uOpenSky)*blue);
      // The long path brightens the limb within a few degrees of the ground,
      // narrower than a texel of the cube. Under a low sun that path is lit
      // by reddened light, most of all on the sun's side.
      float limb = exp(-h/mix(0.055,0.08,lowSun)) * (1.0-storm) * smoothstep(-4.0,2.0,uWeather.z);
      limb *= 1.0 - 0.8*smoothstep(0.55,0.95,dot(ray,uTrueSun));
      float side = smoothstep(-0.3,0.75,dot(normalize(ray.xz+1e-5),normalize(uTrueSun.xz+1e-5)));
      dome *= mix(vec3(1.0), mix(vec3(1.40,1.47,1.50), mix(vec3(1.13,1.14,1.17),vec3(1.42,1.06,0.72),side), lowSun), limb);
      // A thick deck passes a little more blue than red.
      dome = mix(dome, diffuse * vec3(0.945,1.0,1.045) * (0.84 - 0.31*smoothstep(0.0,0.12*tall,h)*(1.0-uOpenSky*uWeather.w)), storm);
      // (The clouds' shape is the dearest thing in this sky: worked out once, for the day's light and the city's.)
      vec4 shape = range > 30000.0 && uOpenSky > 0.5 ? openShape(ray, cover, storm) : vec4(0.5);
      if (range > 30000.0 && h > 0.0 && uOpenSky > 0.5) {
        // The same clouds as openClouds, lit by the sky and the sun computed here.
        float faced = 0.5 - 0.5*dot(ray,uTrueSun);
        float bright = shape.y*0.65 + 0.35*(1.0-shape.x);
        vec3 lit = diffuse * mix(0.72,1.3,bright);
        vec3 beam = uSunL * (0.22 + 0.42*faced) / 3.141593 * mix(0.5,1.0,bright);
        lit += (1.0-storm) * beam * min(1.0, 1.15*uIncident/max(1e-6,max(beam.r,beam.g)));
        // (A thin cloud never darkens the bright air it stands in.)
        vec3 luma = vec3(0.2126,0.7152,0.0722);
        #ifdef SKY_WHITE_CLOUD
        lit *= max(1.0, mix(1.0,1.12,bright)*dot(dome,luma)/max(1e-6,dot(lit,luma)));
        #else
        lit = max(lit, dome*mix(1.0,1.12,bright));
        #endif
        lit *= mix(1.0, max(1.0, 1.3*dot(dome,luma)/max(1e-6,dot(lit,luma))), high);
        // (Once the sun has left them, thin clouds are no brighter than the dusk they stand in.)
        lit = mix(lit, min(lit, dome*1.05), SKY_SPENT*(1.0-smoothstep(-1.0,5.0,uWeather.z)));
        vec3 deck = dome * mix(0.84,1.13,shape.y*0.6+0.4*(1.0-shape.z));
        lit = mix(lit, deck, storm);
        dome = mix(dome, lit, shape.w*smoothstep(0.0,0.11,h)*(1.0-uWeather.w));
      } else if (range > 30000.0 && h > 0.0) {
        vec2 p = vec2(atan(ray.x,ray.z),h*3.6)*10.0 + uDrift;
        float edge = strata(p + 1.5*strata(p*0.44));
        float cloud = smoothstep(0.64-0.42*cover,0.77-0.32*cover,edge);
        float body = smoothstep(0.0,0.06,h)*(1.0-uWeather.w);
        // Sunlight on the side turned to it, as much of it as faces the lens,
        // and the sky's light in the body of the cloud.
        float relief = smoothstep(0.22,0.78,edge);
        float faced = 0.5 - 0.5*dot(ray,uTrueSun);
        vec3 lit = diffuse * mix(1.75,0.61,relief);
        vec3 beam = uSunL * (0.22 + 0.42*faced) / 3.141593 * mix(1.0,0.55,relief);
        lit += (1.0-storm) * beam * min(1.0, 1.25*uIncident/max(1e-6,max(beam.r,beam.g)));
        dome = mix(dome, lit, body*cloud*smoothstep(0.0,0.07,cover));
      }
      // Dusk away from the sun: the band over the horizon stays the brightest, and blue rather than violet.
      float dusk = uOpenSky * (1.0-storm) * smoothstep(-8.0,-4.0,uWeather.z) * (1.0-smoothstep(-3.0,0.5,uWeather.z));
      dome *= mix(vec3(1.0), SKY_DUSK*(1.0+0.55*exp(-h*11.0)), dusk);
      float dark = uOpenSky * (1.0-smoothstep(-8.5,-3.5,uWeather.z));
      if (dark > 0.0) {
        // The city's own light on its air, five times the zenith's near the ground (Garstang, "Model for artificial
        // night-sky illumination", 1986): blue-grey in clear air, and amber-grey on the underside of a cloud deck.
        vec3 clear = mix(SKY_ZENITH, SKY_GLOW, exp(-h*13.0));
        vec3 under = mix(SKY_DECK, SKY_GLOW_DECK, exp(-h*6.0)) * (0.62+0.76*(storm > 0.0 ? shape.y : 0.5));
        dome += dark * mix(clear, under, storm) * uIncident;
      }
      float disc = 1.0-smoothstep(0.0043,0.0052,length(ray-uTrueSun));
      dome = airHighlight(dome);
      dome += vec3(27.0,21.0,13.0)*disc*(1.0-cover)*uIncident;
      if (uWeather.y > 0.5) {
        // Paris's June sun rises in the frame. Its light spread by the haze and the lens, widest when it is low.
        float away = length(ray-uTrueSun);
        dome += vec3(3.0,1.9,0.62) * (0.8*exp(-away/0.011) + 0.3*exp(-away/0.06)) * (1.0-storm) * (1.0-uWeather.w) * smoothstep(-0.8,0.6,uWeather.z) * uIncident;
      }
      float veil = mix(smoothstep(4200.0,11200.0,range), smoothstep(1900.0,8700.0,range), storm);
      return mix(c, dome, mix(veil, smoothstep(SKY_FOG.x,SKY_FOG.y,range), uWeather.w));
    }
    #endif
    float facing = max(0.0, dot(ray,uTrueSun));
    float height = max(ray.y,0.0);
    float rise = 1.0-exp(-height*14.0);
    vec3 high = mix(vec3(0.075,0.32,0.72), vec3(0.31,0.38,0.47),storm);
    vec3 horizon = mix(vec3(0.88,0.97,1.09),vec3(0.85,0.88,0.94),storm);
    horizon += vec3(1.0,0.78,0.51)*pow(facing,12.0)*(1.0-storm);
    float opposite = 0.0;
    if (uOpenSky > 0.5) opposite = 0.5-0.5*dot(normalize(ray.xz+1e-5),normalize(uTrueSun.xz+1e-5));
    horizon = mix(horizon,mix(vec3(1.65,0.74,0.37),vec3(0.98,0.63,0.62),opposite), sunset*(1.0-storm)*mix(0.78,0.6,opposite));
    high = mix(vec3(0.025,0.075,0.22), high, day);
    horizon *= 0.53+0.47*day;
    if (uCoastal>0.5) {
      float clear = day*(1.-storm)*(1.-sunset);
      rise = mix(rise,1.-exp(-height*30.),clear);
      horizon *= mix(vec3(1.),vec3(0.69,0.87,1.08),clear);
      high *= mix(vec3(1.),vec3(0.78,1.16,1.32),clear);
    }
    vec3 sky = mix(horizon, high, rise);
    float dark = 1.0-smoothstep(-9.0,-4.0,uWeather.z);
    vec3 nightAir = vec3(0.038,0.052,0.082);
    if (uOpenSky > 0.5) {
      // The light of forty million people in the lowest air; the earth's shadow and the rose band over it
      // opposite a sun just gone.
      nightAir = mix(vec3(0.082,0.09,0.132),vec3(0.128,0.11,0.128),storm);
      rise = mix(rise,1.0-exp(-height*8.5),dark);
      float offset = (height-0.1)/0.065;
      float belt = exp(-offset*offset)*opposite*(1.0-storm)*smoothstep(-8.0,-2.0,uWeather.z)*(1.0-smoothstep(-1.0,4.0,uWeather.z));
      sky = mix(sky,vec3(0.6,0.4,0.5),belt*0.55);
    }
    sky = mix(sky, mix(nightAir,vec3(0.003,0.009,0.028)*(1.0+0.9*uOpenSky),rise),dark);
    // A second, distant horizontal layer breaks up the clear band beneath
    // the cloud base. Apply it to distant geometry as well as empty sky.
    if (range > 3700.0) {
      vec2 low = vec2(ray.x+ray.z*0.78,ray.y*5.0)*21.0+uDrift;
      float haze = cNoise(low)*0.62+cNoise(low*2.35)*0.28+cNoise(low*5.0)*0.1;
      sky *= 1.0 + (haze-0.5) * (0.21+0.31*storm) * (1.0-smoothstep(0.0,0.067,height));
    }
    if (range > 30000.0 && height > 0.0 && uOpenSky > 0.5) {
      vec4 cloud = openClouds(ray,cover,storm,day,dark,sunset);
      sky = mix(sky,cloud.rgb,cloud.a*smoothstep(0.0,0.05,height)*(1.0-uWeather.w));
      sky += vec3(1.0,0.72,0.42)*pow(facing,300.0)*(1.0-cover)*day;
    } else if (range > 30000.0 && height > 0.0) {
      vec2 p = vec2(atan(ray.x,ray.z),height*(4.6-3.0*height))*11.0 + uDrift;
      float layer = strata(p + 2.0*strata(p*0.5));
      float cloud = smoothstep(0.0,0.065,cover)*smoothstep(0.60-cover*0.35,0.76-cover*0.32,layer);
      float edge = smoothstep(0.3,0.78,layer);
      vec3 lit = mix(vec3(1.58,1.49,1.36),vec3(0.83,0.89,1.04),edge);
      lit *= mix(vec3(1.0),vec3(1.3,0.62,0.42),sunset);
      lit = mix(lit,vec3(0.99,1.04,1.12)*mix(1.02,0.32,edge),storm);
      lit = mix(lit*(0.43+day*0.57),vec3(0.072,0.067,0.077)*(1.37-edge),dark);
      sky = mix(sky, lit, cloud*smoothstep(0.0,0.045,height)*(1.0-uWeather.w));
      sky += vec3(1.0,0.72,0.42)*pow(facing,300.0)*(1.0-cover)*day;
    }
    sky *= mix(mix(vec3(0.23,0.41,0.88),vec3(0.5,0.58,0.84),uOpenSky), vec3(1.0), max(day,dark));
    // Low aerosol catches skylight over distant roofs, including on grey days.
    c = mix(c,sky*uIncident,0.36*smoothstep(3700.0,7600.0,range));
    if (range>30000.0 && ray.y>0.0)
      sky += vec3(27.0,21.0,13.0)*(1.0-smoothstep(0.0043,0.0052,length(ray-uTrueSun)))*(1.0-cover);
    float veil = smoothstep(3800.0,10200.0-2950.0*uWeather.y,range);
    float mist = smoothstep(1450.0,3700.0,range);
    // After dark the haze has little light of its own to hide the far lamps with.
    veil = mix(veil,pow(veil,2.4),uOpenSky*dark*(1.0-0.6*storm));
    return mix(c,sky*uIncident,mix(veil,mist,uWeather.w));
  }
`
