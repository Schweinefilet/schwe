import * as THREE from 'three'

// Plan stations in the mapped frame, turned back 13.5° to read the two
// diverging hall axes. Each row gives the two ends of the ridge (east,
// south, elevation) and the half width at springing. Heights except the
// 67 m summit are proportional fits to the elevations in reference.md.
export const RADIUS = 75
export const SAILS = [
  [-39,-44,39, -33,-17,23,24],
  [-33,-20,54, -29,3,26,27],
  [-31,-3,67, -22,40,31,26],
  [-14,78,43, -22,40,31,21],
  [31,-36,34, 27,-17,20,19],
  [28,-17,45, 25,0,23,21],
  [25,-4,55, 19,31,23,21],
  [13,60,37, 19,31,23,17],
  [-37,70,24, -37,86,17,11],
  [-37,113,28, -37,86,17,14],
]
const turn = 13.5*Math.PI/180
const point = (x,y,z) => [x*Math.cos(turn)-z*Math.sin(turn),y,x*Math.sin(turn)+z*Math.cos(turn)]
const stone = 0xb69b89, concrete = 0xd4c6ac
const soffit = [0.09,0.064,0.037], interior = [0.46,0.26,0.104]

// Intersect the sphere through the two ridge endpoints and the foot
// with the hall's centre plane. Both halves share the resulting arc.
// Sweep a fan of great-circle ribs from the footing to that arc.
export function sailSurface(row) {
  const [x,z,y,b,d,h,w] = row
  const length = Math.hypot(b-x,d-z)
  const A = new THREE.Vector3(0,y,0), B = new THREE.Vector3(0,h,length)
  const foot = new THREE.Vector3(w,13,0.79*length)
  const u = B.clone().sub(A), v = foot.clone().sub(A)
  const n = u.clone().cross(v)
  const c = A.clone().addScaledVector(v.clone().cross(n),u.lengthSq()/(2*n.lengthSq()))
    .addScaledVector(n.clone().cross(u),v.lengthSq()/(2*n.lengthSq()))
  c.addScaledVector(n.normalize(),-Math.sign(n.x)*Math.sqrt(RADIUS**2-c.distanceToSquared(A)))
  const centre = c.clone().setX(0)
  const r = centre.distanceTo(A)
  const at = (t,f) => {
    const ridge = A.clone().lerp(B,t).sub(centre).setLength(r).add(centre)
    return foot.clone().lerp(ridge,f).sub(c).setLength(RADIUS).add(c)
  }
  const world = (p,side) => {
    const l = p.z/length, a = side*p.x/length
    return point(x+l*(b-x)+a*(d-z),p.y,z+l*(d-z)-a*(b-x))
  }
  return { at, c, world }
}

// Collects triangles for one surface. Points are [x, y, z] in model metres.
function sheet() {
  const position = [], uv = [], index = []
  return {
    point(p, u, v) {
      position.push(...p)
      uv.push(u, v)
      return position.length / 3 - 1
    },
    // Quads between rows of `width` points. `flip` turns the surface over.
    grid(first, rows, width, flip) {
      for (let i = 1; i < rows; i++) for (let j = 1; j < width; j++) {
        const d = first + i * width + j, c = d - 1, b = d - width, a = b - 1
        if (flip) index.push(a, b, d, a, d, c)
        else index.push(a, d, b, a, c, d)
      }
    },
    geometry(surface) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex(index)
      g.computeVertexNormals()
      g.userData.surface = surface
      return g
    },
  }
}

const THICK = 1.5 // ribs, lid and tile together at the springing (reference.md)
// The north foyers, whose glass steps out over the podium in a bronze skirt.
const FOYERS = { 0: 6.5, 4: 5, 3: 2.5, 7: 2, 8: 3.5, 9: 3.5 }

export function opera(kit, lite) {
  const { box, beam, solid, finish } = kit
  const tiles = sheet(), vault = sheet(), rim = sheet(), curtain = sheet()
  const m = lite ? 14 : 26, n = lite ? 18 : 32
  SAILS.forEach((row, sail) => {
    const { at, world, c: centre } = sailSurface(row)
    // Ribs fan out from the footing, so the lids between them are counted along the ridge.
    const ridge = at(0, 1).distanceTo(at(1, 1)), rib = at(0, 0).distanceTo(at(0.5, 1))
    const inside = (t, f, d) => at(t, f).sub(centre).setLength(RADIUS - d).add(centre)
    for (const sign of [-1, 1]) {
      const flip = sign > 0
      // The tiled skin, and the ribbed concrete underneath it.
      for (const [face, d] of [[tiles, 0], [vault, THICK]]) {
        let first
        for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
          const p = inside(i / m, j / n, d)
          if (d && j === n) p.x = 0 // the two halves meet under the ridge
          const k = face.point(world(p, sign), i / m * ridge, j / n * rib)
          first ??= k
        }
        face.grid(first, m + 1, n + 1, d ? !flip : flip)
      }
      // One continuous edge closes the thickness along each mouth, so it never breaks into steps.
      for (const t of [0, 1]) {
        let first
        for (const d of [-0.12, THICK]) for (let j = 0; j <= n; j++) {
          const k = rim.point(world(inside(t, j / n, d), sign), d, j)
          first ??= k
        }
        rim.grid(first, 2, n + 1, t ? !flip : flip)
      }
      // Glass hangs well inside the mouth, on the line of a rib: straight down to a knee, then out to the
      // podium's edge where there is a foyer behind it.
      for (const [t, out] of [[0.17, FOYERS[sail] ?? 1], [0.9, 0]]) {
        let first
        for (let k = 0; k < 4; k++) for (let j = 0; j <= n; j++) {
          const f = j / n, p = inside(t, f, THICK + 0.1), top = p.y
          const knee = 13 + 0.3 * (top - 13)
          p.y = k === 0 ? top : k === 1 ? (top + knee) / 2 : k === 2 ? knee : 12.5
          if (k === 3) p.z -= out * Math.min(1, f * 2.2)
          const v = curtain.point(world(p, sign), p.x + p.z * 0.55, p.y - 12.5)
          first ??= v
        }
        curtain.grid(first, 4, n + 1, t < 0.5 ? flip : !flip)
      }
    }
  })
  // Side shells close the wedges between successive springing points.
  // Interpolate along the adjacent ribs, leaving a recessed clerestory.
  for (const i of [1,2,3,5,6,7,9]) for (const side of [-1,1]) {
    const before = sailSurface(SAILS[i-1]), after = sailSurface(SAILS[i])
    const reverse = i===3 || i===7 || i===9
    const a = before.world(before.at(1,0),side)
    const b = after.world(after.at(0,0),reverse?-side:side)
    const apex = reverse ? before.world(before.at(1,1),side) : after.world(after.at(0,0.64),side)
    const width = Math.hypot(a[0] - b[0], a[2] - b[2])
    let first
    for (let j = 0; j <= 12; j++) for (let k = 0; k <= 12; k++) {
      const f = j / 12, t = k / 12
      const y = (1 - f) * (13 + 4 * Math.sin(Math.PI * t)) + f * apex[1]
      const curve = (1 - f) * f * 0.42
      const p = [0, 1, 2].map((dim) => {
        const foot = a[dim] * (1 - t) + b[dim] * t
        return dim === 1 ? y : foot + (apex[dim] - foot) * (f - curve)
      })
      const v = tiles.point(p, t * width, f * (apex[1] - 13))
      first ??= v
    }
    tiles.grid(first, 13, 13, side < 0)
  }
  solid(tiles.geometry('ceramic'), 0xf5f1e6, [0.82, 0.79, 0.75])
  solid(vault.geometry('vault'), 0xb9ab97, [0.62, 0.4, 0.2])
  solid(rim.geometry('vault'), 0xe4dccb, [0.95, 0.82, 0.62])
  finish('glass', () => solid(curtain.geometry('curtain'), 0x9fa59b, interior))

  // Outer seawall, sampled from the harbour polygon, including the
  // angular terrace beyond the north foyers and the Man O'War jetty.
  const edge = [[-109,64],[-97,70],[-65,-68],[-61,-70],[-46,-66],[-18,-75],[-4,-76],[31,-68],[45,-57],[56,-25],[60,-24],[53,7],[40,24],[19,116],[22,117],[28,160],[55,202]]
  for (let i=1;i<edge.length;i++) {
    const [x,z] = edge[i-1], [a,b] = edge[i]
    for (const y of [0.75,1.68,2.6]) beam([x,y,z],[a,y,b],y<1?1.65:y<2?0.34:0.1,y<1?0x736456:concrete,soffit)
    const count = Math.ceil(Math.hypot(x-a,z-b)/4)
    for(let j=0;j<count;j++){
      const u = x+(a-x)*j/count, v = z+(b-z)*j/count
      box(u,2.1,v,0.12,1.1,0.12,steel)
      if(j%3===0) box(u,2.75,v,0.48,0.38,0.48,concrete,0,[2.6,1.6,0.68])
    }
  }
  const slab = (x,z,width,depth,base,h,c,light) => box(...point(x,base+h/2,z),width,h,depth,c,turn,light)
  // The stepped granite podium follows the mapped outline, including the
  // bays under the two north foyers and the projecting western restaurant.
  const outline = [[-54,16],[-54,99],[42,99],[43,14],[49,-2],[49,-31],[31,-38],[11,-37],[1,-15],[-3,-15],[-12,-47],[-37,-47],[-50,-44],[-66,-36],[-65,-17],[-60,-17],[-61,1]]
  const base = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z))),{depth:12.5,bevelEnabled:false})
  base.rotateX(-Math.PI/2).rotateY(-turn)
  base.userData.surface = 'podium'
  solid(base,stone,[0.052,0.031,0.016])
  for (let i=0;i<outline.length;i++) {
    const [x,z] = outline[i], [a,b] = outline[(i+1)%outline.length]
    for (const y of [3,7,12.5,13.5]) beam(point(x,y,z),point(a,y,b),y===13.5?0.14:0.67,concrete,soffit)
    const k = Math.ceil(Math.hypot(x-a,z-b)/3)
    for(let j=0;j<k;j++) {
      const p = x+(a-x)*j/k, q = z+(b-z)*j/k
      beam(point(p,12.4,q),point(p,13.6,q),0.11,steel)
      if(j%3===0) box(...point(p,13.65,q),0.3,0.3,0.3,concrete,turn,[2.3,1.8,1.13])
    }
  }
  for(const z of [12,34,57,80]){
    slab(42.9,z,0.8,18,3.2,3.3,0x302c28,[0.15,0.085,0.037])
    slab(43,z,1.7,18,6.6,0.45,concrete,soffit)
  }
  // The monumental steps, 26 m of them. One wedge: the treads are filtered in the shader (a step is far below
  // a pixel from the harbour and as boxes they shimmer).
  const flight = new THREE.ExtrudeGeometry(new THREE.Shape([[99,0],[125,0],[125,2.2],[99,12.5]].map((p)=>new THREE.Vector2(...p))),{depth:68,bevelEnabled:false})
  flight.rotateY(-Math.PI/2).translate(32,0,0).rotateY(-turn)
  flight.userData.surface = 'podium'
  solid(flight,0xc9ad97,[0.11,0.07,0.036])
  // The foyers' window bands round the two north ends of the podium.
  finish('glass',()=>{
    for (let i=0;i<outline.length;i++) {
      const [x,z] = outline[i], [a,b] = outline[(i+1)%outline.length]
      if (Math.max(z,b) > -14) continue
      const len = Math.hypot(a-x,b-z)-1.6
      for (const [y,h,glow] of [[9.7,2.1,[0.9,0.56,0.25]],[5,2,[0.66,0.45,0.24]]])
        box(...point((x+a)/2,y,(z+b)/2),0.9,h,len,0x4d4438,turn+Math.atan2(x-a,b-z),glow)
    }
  })
  slab(-45,110,18,22,0,11.8,stone,soffit)
  for(const x of [-54,42]) {
    slab(x,54,1,69,5,4,0x392f29,[0.17,0.103,0.045])
    slab(x,54,3.5,71,9,0.55,concrete,soffit)
    for(let j=0;j<24;j++) slab(x,20+j*3,1.5,0.42,4,5,stone,soffit)
  }
}
const steel = 0x65594c

// UV is measured along the fan of ribs. Everything below a pixel is averaged (filtered pulses), so the
// tiles, ribs and mullions settle into an even tone instead of shimmering.
const PATTERN = /* glsl */ `
  varying vec3 vShell;
  varying vec3 vPlace;
  float edgeInt(float x, float d) { return floor(x)*d + min(fract(x), d); }
  float stripe(float x, float d) {
    float w = max(fwidth(x), 1e-4);
    return (edgeInt(x + 0.5*w, d) - edgeInt(x - 0.5*w, d)) / w;
  }
  float grainOf(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
`
const DAY = {
  // The bridge pylons: coursed granite, a little paler where the rain runs.
  granite: `
    float course = stripe(vPlace.y/1.5,0.1);
    vec3 wallN = inverseTransformDirection(normalize(vNormal),viewMatrix);
    float along = dot(vPlace.xz,normalize(vec2(-wallN.z,wallN.x)+1e-5));
    diffuseColor.rgb *= 1.-0.34*course;
    diffuseColor.rgb *= 0.94+0.12*grainOf(vec2(along/2.6+0.5*floor(vPlace.y/1.5),vPlace.y/1.5))*(1.-smoothstep(0.3,0.8,fwidth(along)/2.6));
    diffuseColor.rgb *= mix(0.72,1.04,smoothstep(0.,22.,vPlace.y));
  `,
  canvas: 'roughnessFactor = 0.8;',
  ceramic: `
    vec2 q = vShell.xy;
    vec2 tile = mat2(0.7071,-0.7071,0.7071,0.7071)*q*6.;
    float far = smoothstep(0.18,0.9,length(fwidth(tile)));
    vec2 grout = 1.-smoothstep(vec2(0.02),vec2(0.055),abs(fract(tile)-0.5));
    float mortar = max(grout.x,grout.y)*(1.-far);
    // Lids between the ribs, 3.4 m wide at the ridge, each a chevron of glossy white edged in matte cream.
    float lid = q.x/3.4;
    float chevron = q.y*0.36 + abs(fract(lid)-0.5)*0.9;
    float matte = max(stripe(chevron-0.06,0.12), 0.8*stripe(lid+0.06,0.12));
    diffuseColor.rgb *= mix(vec3(1.),vec3(0.885,0.855,0.79),matte)*(1.-0.2*mortar);
    diffuseColor.rgb *= 0.985+0.03*grainOf(vec2(lid,chevron));
    // Shells stand close together at the springing: less sky, and the podium's warm light instead.
    diffuseColor.rgb *= mix(vec3(0.79,0.7,0.62),vec3(1.),smoothstep(12.,25.,vShell.z));
    roughnessFactor = mix(0.24,0.68,max(matte,0.2));
  `,
  vault: `
    diffuseColor.rgb *= mix(0.58,1.08,stripe(vShell.x/1.25,0.66));
    diffuseColor.rgb *= mix(0.62,1.,smoothstep(13.,34.,vShell.z));
  `,
  curtain: `
    float mullion = max(stripe(vShell.x/1.9+0.06,0.12), 0.75*stripe(vShell.y/5.2+0.03,0.06));
    float skirt = 1.-smoothstep(3.2,4.6,vShell.y);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.085,0.05,0.03),0.85*mullion);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.2,0.1,0.055),0.55*skirt);
    roughnessFactor = mix(0.09,0.5,mullion);
    metalnessFactor = mix(0.82,0.25,mullion);
  `,
  podium: `
    vec3 wallN = inverseTransformDirection(normalize(vNormal),viewMatrix);
    float along = dot(vPlace.xz,normalize(vec2(-wallN.z,wallN.x)+1e-5));
    float upright = 1.-smoothstep(0.1,0.4,abs(wallN.y));
    float tread = smoothstep(0.5,0.8,wallN.y)*(1.-smoothstep(0.96,0.985,wallN.y));
    diffuseColor.rgb *= 1.-upright*(0.3*stripe(along/1.22,0.09)+0.08*(grainOf(vec2(along/1.22,vPlace.y/4.2))-0.5));
    diffuseColor.rgb *= 1.-0.26*tread*stripe(vPlace.y/0.18,0.36);
    float slabs = max(stripe(vPlace.x*0.972/1.8+vPlace.z*0.233/1.8,0.04),stripe(vPlace.z*0.972/1.8-vPlace.x*0.233/1.8,0.04));
    diffuseColor.rgb *= 1.-smoothstep(0.985,1.,wallN.y)*0.24*slabs;
  `,
}
const NIGHT = {
  // Floodlit from the abutment: strong over the base, again above the roadway, dying towards the parapet.
  granite: `
    float flood = 0.5*exp(-vPlace.y/17.)+0.78*smoothstep(52.,57.,vPlace.y)*exp(-(vPlace.y-56.)/15.);
    flood *= 1.-smoothstep(0.3,0.7,face.y);
    lamp *= (0.045+flood)*(0.5+0.5*max(0.,dot(face,vec3(0.89,0.,0.46))))*(1.-0.3*stripe(vPlace.y/1.5,0.1));
  `,
  // Furled in the dark: a sail has no lamp on it, only what the city throws.
  canvas: 'diffuseColor.rgb *= 0.3; reflectedLight.indirectDiffuse *= 1.-0.55*uNight;',
  // Floodlit from masts on the forecourt and the broadwalk: strongest low on the faces turned to them,
  // falling away round the curve, so the shells keep their form.
  ceramic: `
    float height = smoothstep(13.,64.,vShell.z);
    float east = max(dot(face,normalize(vec3(0.8,0.02,0.6))),0.);
    float west = max(dot(face,normalize(vec3(-0.75,0.05,-0.3))),0.);
    float wash = 0.035+0.78*pow(east,1.7)*(1.-0.5*height)+0.3*west*(1.-0.6*height);
    lamp *= wash*mix(vec3(1.,0.84,0.62),vec3(0.88,0.94,1.),height);
  `,
  // The concert halls' light on the underside of the ribs, brightest over the foyers.
  vault: `
    lamp *= (0.16+0.95*exp(-max(0.,vShell.z-14.)*0.06))*mix(0.5,1.,stripe(vShell.x/1.25,0.66));
  `,
  curtain: `
    float floors = 0.72+0.5*stripe(vShell.y/3.6+0.2,0.42);
    float bay = mix(0.8+0.4*grainOf(vec2(vShell.x/3.8,vShell.y/7.2)),1.,smoothstep(0.2,0.7,fwidth(vShell.x)/1.9));
    lamp *= (0.2+2.5*exp(-max(0.,vShell.y)*0.12))*floors*bay*(1.-0.75*mullionAt(vShell.xy));
  `,
  podium: `
    float lift = max(0.,1.-vPlace.y/13.);
    lamp *= 0.55+1.1*lift*lift;
  `,
}

export function shellMaterial(shader, surface, plaster) {
  const helpers = PATTERN + (surface === 'curtain' ? 'float mullionAt(vec2 p) { return max(stripe(p.x/1.9+0.06,0.12),0.75*stripe(p.y/5.2+0.03,0.06)); }\n' : '')
  shader.vertexShader = 'varying vec3 vShell;\nvarying vec3 vPlace;\n' + shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vShell=vec3(uv,position.y); vPlace=position;')
  shader.fragmentShader = helpers + shader.fragmentShader.replace('#include <metalnessmap_fragment>', `
    #include <metalnessmap_fragment>
    ${plaster ? '' : `{${DAY[surface]}}`}
  `).replace('totalEmissiveRadiance = uNight', `
    vec3 face = inverseTransformDirection(normalize(vNormal),viewMatrix);
    ${NIGHT[surface]}
    ${surface === 'ceramic' && !plaster ? `
    // Glazed tile: give back the sky's fill and the sun's sheen that matte paint goes without.
    reflectedLight.indirectDiffuse *= 1.42;
    reflectedLight.directSpecular *= 3.2;` : surface === 'ceramic' ? 'reflectedLight.indirectDiffuse *= vec3(1.46,1.35,1.22);' : ''}
    totalEmissiveRadiance = uNight`)
}
