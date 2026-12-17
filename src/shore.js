import {Float32BufferAttribute} from 'three'
import {Pile,tint} from './sculpt.js'
import {at,dirs,wet} from './boards.js'

// A deck sits above its stream and paving stones sit above their bedding.
// The bank joins the lower surface in both cases.
export const rise=.365
export const crossing=t=>t.kind==='bridge'||t.kind==='wood'
// The crossing still plays as a bridge. Continue the river or lava
// underneath, including when a neighboring tile changes in the editor.
export function bed(b,t){
 if(!crossing(t))return t.kind
 return dirs.some(([dx,dz])=>at(b,t.x+dx,t.z+dz)?.kind==='lava')?'lava':'water'
}
export const stream=(b,t)=>wet(t)||crossing(t)&&bed(b,t)==='water'
export const surfaceY=t=>crossing(t)?-.045:t.h*rise-(wet(t)||t.kind==='lava'?.045:0)
export const open=t=>!t||t.kind==='void'

// The ground grid, banks and falling water all use these edge vertices.
// Even a straight edge can leak a pixel at a T-junction after antialiasing.
export const rim=[-.5,-1/3,-1/6,0,1/6,1/3,.5]
export function waterSurface(p,x,y,z,colors){
 const centre=[x,y,z],mid=tint(colors[1],colors[3],.5)
 const edges=[a=>[x-.5,y,z+a],a=>[x+a,y,z+.5],a=>[x+.5,y,z-a],a=>[x-a,y,z-.5]]
 for(const [side,point] of edges.entries()){
  const a=colors[side],b=colors[(side+1)%4]
  let last=point(rim[0]),tone=a
  for(let i=1;i<rim.length;i++){
   const next=point(rim[i]),color=tint(a,b,rim[i]+.5)
   p.tri(centre,last,next,mid,tone,color)
   last=next;tone=color
  }
 }
}

// The flow direction follows the lip even where the water bends back
// toward the rocks. World X alone makes side-facing falls look striped.
export class Falls extends Pile{
 uv=[]
 strip(a,b,c,d,left,right,lip,top='#ffffff',bottom=top){
  this.quad(a,b,c,d,top,top,bottom,bottom)
  const y=a[1]-lip,z=d[1]-lip
  // Pile.quad emits triangles ABD and DBC.
  this.uv.push(left,y,right,y,left,z, left,z,right,y,right,z)
 }
 mesh(parent,options){
  const mesh=super.mesh(parent,options)
  if(mesh)mesh.geometry.setAttribute('uv',new Float32BufferAttribute(this.uv,2))
  return mesh
 }
}

// Only continue a curtain through a corner if the parallel stream has
// the same height and also spills out. Otherwise curl back to the bank.
function continues(b,t,dx,dz,s){
 const x=t.x-s*dz,z=t.z+s*dx
 const next=at(b,x,z)
 return !!next&&stream(b,next)&&surfaceY(next)===surfaceY(t)&&open(at(b,x+dx,z+dz))
}
export function waterfall(land,fall,r,b,t,x,y,z,dx,dz){
 const left=continues(b,t,dx,dz,-1),right=continues(b,t,dx,dz,1)
 const sides=rim
 const point=(a,h,d)=>[x+dx*(.5+d)-dz*a,h,z+dz*(.5+d)+dx*a]
 const profile=a=>(a===-.5&&!left||a===.5&&!right)?0:1
 const across=a=>x+z+.5*(dx+dz)+a*(dx-dz)
 let last
 for(let i=0;i<=7;i++){
  const t=(i/7)**1.35
  const distance=.43*(1-Math.exp(-7*t))
  const row=sides.map(a=>point(a,y-6*t*t,distance*profile(a)))
  if(last)for(let j=1;j<row.length;j++)fall.strip(last[j-1],last[j],row[j],row[j-1],across(sides[j-1]),across(sides[j]),y)
  last=row
 }
 // Place foam along the actual first face, including the curved tips.
 const first=(1/7)**1.35,reach=.43*(1-Math.exp(-7*first))
 for(let k=0;k<33;k++){
  const a=(r()-.5)*.92,t=r()*.65
  // At a closed end only one of the two triangles projects outward.
  const f=(!left&&a< -1/3)?Math.max(0,t+6*(a+.5)-1):
          (!right&&a>1/3)?Math.min(t,6*(.5-a)):t
  const pt=point(a,y-6*first*first*t+r()*.009,reach*f)
  land.add('flat',r()>.36?'#ffffff':'#90e7f2',...pt,.017+r()*.049,.014+r()*.015,.03+r()*.018)
 }
}

// Render the entire drop to the neighboring surface. Flooded hills can
// be above other water, a path or ice after a terrain-changing move.
export function waterStep(fall,x,y,z,dx,dz,bottom){
 const vx=x+dx*.5,vz=z+dz*.5
 const point=a=>[vx-dz*a,y,vz+dx*a]
 for(let i=1;i<rim.length;i++){
  const l=point(rim[i-1]),r=point(rim[i])
  fall.strip(l,r,[r[0],bottom,r[2]],[l[0],bottom,l[2]],l[0]+l[2],r[0]+r[2],y,'#ccf5ff','#86ccdf')
 }
}
