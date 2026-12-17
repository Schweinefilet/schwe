import * as THREE from 'three'
import { NX, NZ, terrain, valley } from '../relief.js'

export function elevation(scene) {
  const bytes = Uint8Array.from(atob(scene.userData.relief), c => c.charCodeAt(0))
  return bytes.length === 381*381*2 ? valley(new Int16Array(bytes.buffer)) : terrain(bytes)
}

// A single outer apron in photo mode. In the studio the slab's top
// takes the same samples, falling to zero at every edge.
export function harbourGround(height, depth = 0) {
  const g = depth ? new THREE.BoxGeometry(4200,depth,5000,NX,1,NZ)
    : new THREE.PlaneGeometry(NX+2,NZ+2,NX+2,NZ+2).rotateX(-Math.PI/2)
  const p = g.attributes.position
  const stretch = (u,n) => Math.abs(u)>n/2 ? Math.sign(u)*100000 : u*12.5
  for (let i=0; i<p.count; i++) {
    if (depth && p.getY(i)<0) continue
    const x = depth ? p.getX(i) : stretch(p.getX(i),NX)
    const z = depth ? p.getZ(i) : stretch(p.getZ(i),NZ)
    p.setXYZ(i,x,depth/2+height(x,z),z)
  }
  g.computeVertexNormals()
  return g
}

export function valleyGround(height, depth = 0) {
  // BoxGeometry also subdivides the vertical sides. Keep their top edges
  // registered to the land all the way round, leaving the bottom flat.
  const g = depth ? new THREE.BoxGeometry(4800,depth,4800,160,1,160)
    : new THREE.PlaneGeometry(382,382,382,382).rotateX(-Math.PI/2)
  const p = g.attributes.position
  const stretch = i => {
    const a = Math.abs(Math.round(i))
    return Math.sign(i)*(a<=80 ? a*30 : a<=140 ? 2400+(a-80)*60 : a<=190 ? 6000+(a-140)*120 : 90000)
  }
  for(let i=0;i<p.count;i++) {
    if(depth && p.getY(i)<0) continue
    const x = depth ? p.getX(i) : stretch(p.getX(i))
    const z = depth ? p.getZ(i) : stretch(p.getZ(i))
    p.setXYZ(i,x,depth/2+height(x,z),z)
  }
  g.computeVertexNormals()
  return g
}
