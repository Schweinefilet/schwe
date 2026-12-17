import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Centre and axis from the two mapped pairs of pylons and the Bradfield
// Highway. s grows northwards. x runs across the deck towards Farm Cove.
export const SPAN = 503
export const CROWN = 134
export const DECK = 54
const half = SPAN/2
const angle = Math.atan2(261.5,499)
const sin = Math.sin(angle), cos = Math.cos(angle)
export function bridgePoint(s, x, h) {
  return [-427.5+sin*s+cos*x, h, -499-cos*s+sin*x]
}
export function chords(s) {
  const t = (s/half)**2
  const top = CROWN - 59*t
  return [top - 18 - 39*t, top]
}

const steel = 0x364043, sunward = 0x525b5b, granite = 0xb9aa94
const lamp = [3.4,2.35,1.45]
const edge = [0.028,0.026,0.024]
// The steel takes its night light from the deck: warm just over the roadway, gone by the crown.
const wash = (y,k=1) => {
  const near = Math.exp(-Math.abs(y-DECK-6)/24)*k
  return [0.013+0.15*near,0.014+0.101*near,0.017+0.056*near]
}
export function harbourBridge(kit, lite) {
  const { box, solid } = kit
  const beam = (a,b,w,c,light) => kit.beam(a,b,w,c,light===undefined && c!==granite ? wash((a[1]+b[1])/2,0.7) : light)
  // The pylons' granite is one piece of masonry, so its courses and its floodlights run unbroken (opera.js).
  const ashlar = []
  const stone = (s,x,h,w,y,d) => {
    const [cx,cy,cz] = bridgePoint(s,x,h)
    ashlar.push(new THREE.BoxGeometry(w,y,d).rotateY(-angle).translate(cx,cy,cz))
  }
  const block = (s,x,h,w,y,d,c,light) => box(...bridgePoint(s,x,h),w,y,d,c,angle,light)
  const step = SPAN/28
  for (let i=0; i<=28; i++) {
    const s = -half+i*step, next = s+step
    const [lo,hi] = chords(s), [l,h] = chords(next)
    for (const side of [-1,1]) {
      const x = side*15
      const at = y => bridgePoint(s,x,y)
      const to = y => bridgePoint(next,x,y)
      beam(at(lo),at(hi),1.18,steel)
      if (i<28) {
        beam(at(lo),to(l),2.5,steel,wash((lo+l)/2))
        beam(at(hi),to(h),2.25,sunward,wash((hi+h)/2))
        beam(at(i<14 ? hi : lo),to(i<14 ? l : h),1.24,steel)
        beam(at(hi),bridgePoint(next,-x,h),0.78,steel)
        if (!lite) beam(at(lo),bridgePoint(next,-x,l),0.63,steel)
        // Maintenance walkway above the outer chord.
        beam(at(hi+1.86),to(h+1.86),0.22,sunward)
      }
      if (lo>DECK) beam(at(DECK-2),at(lo),1.02,steel)
      if (i%2===0) block(s,x,hi+1.4,0.6,0.6,0.6,granite,[1.6,1.38,1.02])
    }
    for (const y of [lo,hi,DECK-3]) beam(bridgePoint(s,-15,y),bridgePoint(s,15,y),1.35,steel)
  }
  for (const side of [-1,1]) {
    const s = side*282
    stone(s,0,12,61,24,31)
    for (const sign of [-1,1]) {
      const x = sign*20
      // Stepped granite shafts and the recessed observation gallery.
      stone(s,x,37,16,40,27)
      stone(s,x,68,13,25,24)
      block(s,x,83,12,5,23,steel,[0.044,0.027,0.01])
      stone(s,x,87,13.5,4,24)
      for (const z of [-11,-7,-3,1,5,9,11]) stone(s+z,x,83,13,5,1.4)
      for (const z of [-10,10]) stone(s+z,x,71,14,34,2)
      beam(bridgePoint(side*251.5,sign*15,18),bridgePoint(side*276,sign*15,12),14,granite)
    }
    stone(s,0,43,33,13,23)
    stone(side*251,0,8,45,16,20)
    for (const x of [-15,15]) {
      beam(bridgePoint(side*251.5,x,75),bridgePoint(side*280,x,52),1.45,steel)
      beam(bridgePoint(side*251.5,x,75),bridgePoint(side*280,x,75),1.45,steel)
    }
    block(side*140,0,49,2,1,1,steel,side>0?[0.1,3,0.7]:[4,0.04,0.01])
  }
  const masonry = mergeGeometries(ashlar)
  masonry.userData.surface = 'granite'
  solid(masonry,granite,[0.5,0.29,0.13])
  // Mapped bend north of Milsons Point, straight southern viaduct.
  const north = [[-296.7,-748.7],[-268,-815],[-252,-876],[-245,-938],[-246,-1000],[-255,-1060],[-273,-1118]]
  const south = [282,341,400,459,518,577,636,695,754,819].map(s => {
    const [x,,z] = bridgePoint(-s,0,0)
    return [x,z]
  })
  function road(a,b,y,h,truss) {
    const len = Math.hypot(b[0]-a[0],b[1]-a[1])
    const turn = Math.atan2(b[0]-a[0],a[1]-b[1])
    const p = (t,x,up) => [a[0]+(b[0]-a[0])*t+x*Math.cos(turn),y+(h-y)*t+up,a[1]+(b[1]-a[1])*t+x*Math.sin(turn)]
    const strip = (x,up,w,d,c,glow) => box(...p(0.5,x,up),w,d,len+0.55,c,turn,glow,'box',Math.atan2(h-y,len))
    strip(0,-2.5,49,5,0x474e51,[0.012,0.011,0.009])
    for (const x of [-21,-19.5,-17,-15.5]) strip(x,0.24,0.26,0.4,steel)
    for (let lane=-3;lane<=4;lane++) strip(lane*3.2,0.05,0.13,0.09,0xa29e8f)
    for (const side of [-1,1]) {
      const x = side*24
      strip(x,1,0.45,1.9,sunward,edge)
      for (let k=0;k<len;k+=24) {
        beam(p(k/len,x,0),p(k/len,x,6),0.23,steel)
        box(...p(k/len,x,6),1,0.45,1,granite,turn,lamp)
      }
      if (!truss) continue
      strip(x,-12,1.45,1.3,steel,edge)
      for (let j=0;j<8;j++) beam(p(j/8,x,j%2?-4:-12),p((j+1)/8,x,j%2?-12:-4),0.91,steel)
      box(...p(1,side*17,-h/2-2),7,h-4,7,granite,turn,[0.056,0.034,0.02])
    }
  }
  road(south[0],north[0],DECK,DECK,false)
  for (const path of [north,south]) for(let i=1;i<path.length;i++)
    road(path[i-1],path[i],DECK-(i-1)*1.5,DECK-i*1.5,true)
}
