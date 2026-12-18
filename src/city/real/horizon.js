// Beyond the city volume, converge ground and air to one horizon radiance.
// Sample the cloud field by direction so the bank stays put as the lens drifts.
// The low deck has a dark base and brighter, eroded edges towards the sun.
import { CLOUDS_GLSL } from './clouds.js'

export const HORIZON = /* glsl */ `
  uniform float uCoastal;
  uniform float uOpenSky; // 1: Tokyo, whose tower stands in a tall field of sky
  uniform vec4 uWeather; // cover, Paris, solar altitude (degrees), fog
  uniform vec3 uTrueSun;
  uniform vec2 uDrift;
  uniform float uIncident;
  uniform vec4 uBeacon; // east and south, azimuth, power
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
  // clear sky, merging into a rolling deck as the cover rises. Returns the cloud's colour and its opacity.
  vec4 openClouds(vec3 ray, float cover, float storm, float day, float dark, float sunset) {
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
    float alpha = body * smoothstep(0.0, 0.065, cover) * mix(0.72, 1.0, smoothstep(0.1, 0.7, cover));
    return vec4(lit, alpha * mix(1.0, 0.55, dark * (1.0 - storm)));
  }

  vec3 skylineAir(vec3 c, vec3 ray, float range) {
    float cover = uWeather.x;
    float storm = smoothstep(0.6,1.0,cover);
    float day = smoothstep(-5.5, 4.5, uWeather.z);
    float sunset = (1.0-smoothstep(0.0, 12.0, abs(uWeather.z))) * smoothstep(-7.0, -1.0, uWeather.z);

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
