import {DynamicDrawUsage,Vector3} from 'three'
import {Pile,hue,TAU} from './sculpt.js'

const up=new Vector3(0,1,0)
const smooth=v=>v<=0?0:v>=1?1:v*v*(3-2*v)
const stride=9*3 // Two triangles below the bend and one above.
const joints=[3,12,15,18,24]

// Keep the grass in its existing plot, including the ledge fade. Only
// blade vertices have a hinge. Flower stems, vines and bushes stay put.
export class Meadow extends Pile{
 tufts=[]
 tuft(r,x,y,z,c,s){
  const start=this.p.length
  const base=hue(c,.72),fold=hue(c,1.12),light=hue(c,1.65)
  for(let j=0;j<5;j++){
   const a=r()*TAU,dx=Math.cos(a)*s,dz=Math.sin(a)*s
   const high=(.035+r()*.126)*s
   const left=[x-dz*.026,y-.013,z+dx*.026],right=[x+dz*.026,y-.013,z-dx*.026]
   const tip=[x+dx*.094,y+high,z+dz*.094]
   const joint=k=>[x+dx*.032-dz*k,y+.52*high,z+dz*.032+dx*k]
   const l=joint(.017),h=joint(-.017)
   this.quad(left,l,h,right,base,fold,fold,base,up)
   this.tri(l,tip,h,fold,light,fold,up)
  }
  this.tufts.push({x,y,z,start})
 }
 leaves(group,options,grass){
  const mesh=this.mesh(group,options)
  if(this.tufts.length){
   const pos=mesh.geometry.attributes.position
   pos.setUsage(DynamicDrawUsage)
   for(const tuft of this.tufts){
    tuft.rest=pos.array.slice(tuft.start,tuft.start+stride*5)
    tuft.pos=pos
    grass.push(tuft)
   }
  }
  return mesh
 }
}

function bend({pos,start,rest,y},x,z,force){
 const arr=pos.array
 if(!force)arr.set(rest,start)
 else for(let i=0;i<rest.length;i+=stride){
  const tip=i+21,height=rest[tip+1]-y
  const dx=x*force*height,dz=z*force*height,drop=force*.74*height
  // Fixed roots, a slight curve at mid-height and a larger tip sweep.
  // Always use the standing blade, never last frame's displaced vertices.
  for(const j of joints){
   const k=i+j
   arr[start+k]=rest[k]+dx*.31
   arr[start+k+1]=rest[k+1]-drop*.36
   arr[start+k+2]=rest[k+2]+dz*.31
  }
  arr[start+tip]=rest[tip]+dx
  arr[start+tip+1]=rest[tip+1]-drop
  arr[start+tip+2]=rest[tip+2]+dz
 }
 pos.addUpdateRange(start,rest.length)
 pos.needsUpdate=true
}

// Select only tufts near the swept path once per walk. The actual foot
// height keeps a leap, neighbouring cliff or carried passenger out of it.
export function grassBrush(grass,path,actor){
 const radius=.4+.2*Math.min(1,actor.foot||.45)
 const nearby=grass.filter(t=>path.some(p=>Math.abs(p.x-t.x)<1.1&&Math.abs(p.z-t.z)<1.1&&Math.abs(p.y-t.y)<.26))
 if(!nearby.length)return
 const active=new Set()
 return {
  paint(t){
   const n=path.length-1,i=Math.min(n-1,Math.floor(n*t))
   const from=path[i],to=path[i+1],dx=to.x-from.x,dz=to.z-from.z
   const length=Math.hypot(dx,dz)||1
   const {x,y,z}=actor.root.position
   const contact=smooth(Math.min(t,1-t)*n*6)
   for(const tuft of nearby){
    const rx=tuft.x-x,rz=tuft.z-z
    const weight=contact*smooth((radius-Math.hypot(rx,rz))/(radius*.87))*smooth((.24-Math.abs(tuft.y-y))/.17)
    if(weight>0){
     // Part to either side of the foot, with a smaller push forward.
     const side=Math.tanh((rz*dx-rx*dz)/length*12)
     bend(tuft,(dx*.65-dz*side)/length,(dz*.65+dx*side)/length,weight)
     active.add(tuft)
    }else if(active.delete(tuft))bend(tuft,0,0,0)
   }
  },
  dispose(){
   for(const tuft of active)bend(tuft,0,0,0)
   active.clear()
  }
 }
}
