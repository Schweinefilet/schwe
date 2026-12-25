import * as THREE from 'three'
import { GRADED, NX, NZ, graded, knot, reach, samples, terrain } from '../relief.js'

export function elevation(scene) {
  const bytes = Uint8Array.from(atob(scene.userData.relief), c => c.charCodeAt(0))
  const city = Object.keys(GRADED).find((id) => bytes.length === samples(id)*2)
  return city ? graded(new Int16Array(bytes.buffer), GRADED[city]) : terrain(bytes)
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

// The ground of a city with relief, for either renderer.
export const landGround = (city, height, depth) => GRADED[city] ? gradedGround(city, height, depth) : harbourGround(height, depth)

export function gradedGround(city, height, depth = 0) {
  const { x: across, z: down, slab: [length,width,m,n] } = GRADED[city]
  const nx = 2*reach(across)+2, nz = 2*reach(down)+2
  // BoxGeometry also subdivides the vertical sides. Keep their top edges
  // registered to the land all the way round, leaving the bottom flat.
  const g = depth ? new THREE.BoxGeometry(length,depth,width,m,1,n)
    : new THREE.PlaneGeometry(nx,nz,nx,nz).rotateX(-Math.PI/2)
  const p = g.attributes.position
  // The last row runs on, level, past every horizon.
  const stretch = (i,ladder,n) => {
    const k = Math.round(i)
    return Math.abs(k)<n/2 ? knot(ladder,k) : Math.sign(k)*90000
  }
  for(let i=0;i<p.count;i++) {
    if(depth && p.getY(i)<0) continue
    const x = depth ? p.getX(i) : stretch(p.getX(i),across,nx)
    const z = depth ? p.getZ(i) : stretch(p.getZ(i),down,nz)
    p.setXYZ(i,x,depth/2+height(x,z),z)
  }
  g.computeVertexNormals()
  return g
}
