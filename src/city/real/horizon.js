// Beyond the city volume, converge ground and air to one horizon radiance.
// Sample the cloud field by direction so the bank stays put as the lens drifts.
// The low deck has a dark base and brighter, eroded edges towards the sun.
import { CLOUDS_GLSL } from './clouds.js'

export const HORIZON = /* glsl */ `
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
    horizon = mix(horizon,vec3(1.65,0.74,0.37), sunset*(1.0-storm)*0.78);
    high = mix(vec3(0.025,0.075,0.22), high, day);
    horizon *= 0.53+0.47*day;
    vec3 sky = mix(horizon, high, rise);
    float dark = 1.0-smoothstep(-9.0,-4.0,uWeather.z);
    sky = mix(sky, mix(vec3(0.038,0.052,0.082),vec3(0.003,0.009,0.028),rise),dark);
    // A second, distant horizontal layer breaks up the clear band beneath
    // the cloud base. Apply it to distant geometry as well as empty sky.
    if (range > 3700.0) {
      vec2 low = vec2(ray.x+ray.z*0.78,ray.y*5.0)*21.0+uDrift;
      float haze = cNoise(low)*0.62+cNoise(low*2.35)*0.28+cNoise(low*5.0)*0.1;
      sky *= 1.0 + (haze-0.5) * (0.21+0.31*storm) * (1.0-smoothstep(0.0,0.067,height));
    }
    if (range > 30000.0 && height > 0.0) {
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
    sky *= mix(vec3(0.23,0.41,0.88), vec3(1.0), max(day,dark));
    // Low aerosol catches skylight over distant roofs, including on grey days.
    c = mix(c,sky*uIncident,0.36*smoothstep(3700.0,7600.0,range));
    if (range>30000.0 && ray.y>0.0)
      sky += vec3(27.0,21.0,13.0)*(1.0-smoothstep(0.0043,0.0052,length(ray-uTrueSun)))*(1.0-cover);
    float veil = smoothstep(3800.0,10200.0-2950.0*uWeather.y,range);
    float mist = smoothstep(1450.0,3700.0,range);
    return mix(c,sky*uIncident,mix(veil,mist,uWeather.w));
  }
`
