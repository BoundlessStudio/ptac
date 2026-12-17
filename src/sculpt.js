import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const cache={}
const axis=new T.Vector3(0,1,0)
const vec=(a)=>new T.Vector3(...a)
const col=c=>c?.isColor?c:new T.Color(c)
export const hue=(c,k=1)=>col(c).clone().multiplyScalar(k)
export const tint=(c,t,f)=>col(c).clone().lerp(col(t),f)
export const TAU=Math.PI*2
export function sculptGeometry(type){
 if(cache[type])return cache[type]
 if(type==='cube')return cache[type]=new T.BoxGeometry()
 if(type==='slab')return cache[type]=new RoundedBoxGeometry(1,1,1,1,.102)
 if(type==='round')return cache[type]=new T.SphereGeometry(1,13,9)
 if(type==='pebble')return cache[type]=new T.IcosahedronGeometry(1,1)
 if(type==='leaf')return cache[type]=new T.SphereGeometry(1,6,4)
 if(type==='rock')return cache[type]=new T.DodecahedronGeometry(1,0)
 if(type==='flat')return cache[type]=new T.IcosahedronGeometry(1,0)
 const [top,segments]=type.split(':').map(Number)
 return cache[type]=new T.CylinderGeometry(top,1,1,segments)
}
const point=new T.Vector3(),norm=new T.Vector3()
export class Pile{
 constructor(){this.p=[];this.c=[];this.n=[];this.idx=[]}
 add(shape,c,x,y,z,w,h,d,rotation,variation=0){
  const geo=sculptGeometry(shape)
  const pos=geo.attributes.position,no=geo.attributes.normal
  const base=col(c),start=this.p.length/3
  let q=rotation
  if(rotation&&!rotation.isQuaternion)q=new T.Quaternion().setFromEuler(new T.Euler(...rotation))
  for(let i=0;i<pos.count;i++){
   point.fromBufferAttribute(pos,i)
   const mod=variation?1+point.y*variation:1
   point.x*=w;point.y*=h;point.z*=d
   norm.fromBufferAttribute(no,i);norm.x/=w;norm.y/=h;norm.z/=d;norm.normalize()
   if(q){point.applyQuaternion(q);norm.applyQuaternion(q)}
   this.p.push(x+point.x,y+point.y,z+point.z);this.n.push(norm.x,norm.y,norm.z)
   this.c.push(base.r*mod,base.g*mod,base.b*mod)
  }
  if(geo.index){for(const k of geo.index.array)this.idx.push(start+k)}
  else for(let i=0;i<pos.count;i++)this.idx.push(start+i)
 }
 tri(a,b,c,ca,cb=ca,cc=ca,normal){
  const i=this.p.length/3
  let n=normal||vec(b).sub(vec(a)).cross(vec(c).sub(vec(a))).normalize()
  this.p.push(...a,...b,...c)
  this.n.push(n.x,n.y,n.z,n.x,n.y,n.z,n.x,n.y,n.z)
  for(const v of [ca,cb,cc]){let k=col(v);this.c.push(k.r,k.g,k.b)}
  this.idx.push(i,i+1,i+2)
 }
 quad(a,b,c,d,ca,cb=ca,cc=ca,cd=ca,normal){
  this.tri(a,b,d,ca,cb,cd,normal);this.tri(d,b,c,cd,cb,cc,normal)
 }
 box(c,x,y,z,w,h,d,ry=0,bevel=true){this.add(bevel?'slab':'cube',c,x,y,z,w,h,d,ry?[0,ry,0]:null,.19)}
 cyl(c,x,y,z,r,h,ratio=1,segments=12,rotation){this.add(ratio+':'+segments,c,x,y,z,r,h,r,rotation,.16)}
 rod(c,a,b,r,top=.7,segments=7){
  const v=vec(b).sub(vec(a)),l=v.length()
  if(l<.0001)return
  this.cyl(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,l,top,segments,new T.Quaternion().setFromUnitVectors(axis,v.normalize()))
 }
 mesh(parent,options={}){
  if(!this.p.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
  geo.setIndex(this.idx);geo.computeBoundingSphere()
  const mat=options.mat||new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide,metalness:options.metal||0})
  const m=new T.Mesh(geo,mat)
  m.castShadow=options.castShadow??true;m.receiveShadow=options.receiveShadow??true
  m.renderOrder=options.order||0;m.userData.generated=true
  parent.add(m)
  return m
 }
}
export function disposeGroup(g){
 g?.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.userData.shared)o.geometry.dispose();if(o.material&&!o.userData.sharedMaterial)o.material.dispose()})
 g?.removeFromParent()
}
let shadeTex
export function shade(parent,x,y,z,rx,rz,alpha=.4){
 if(!shadeTex){
  const tile=document.createElement('canvas');tile.width=tile.height=96
  const ctx=tile.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,47)
  grad.addColorStop(0,'#100d21');grad.addColorStop(.48,'rgba(13,10,28,.65)');grad.addColorStop(1,'rgba(12,7,16,0)')
  ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);shadeTex=new T.CanvasTexture(tile);shadeTex.colorSpace=T.SRGBColorSpace
 }
 const m=new T.Mesh(new T.PlaneGeometry(rx*2,rz*2),new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false,opacity:alpha}))
 m.rotation.x=-Math.PI/2;m.position.set(x,y+.018,z);m.renderOrder=1;parent.add(m)
 return m
}
export function foliageMaterial(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})
 mat.userData.time={value:0}
 mat.onBeforeCompile=s=>{
  s.uniforms.uWind=mat.userData.time
  s.vertexShader='uniform float uWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float breeze=sin(position.x*3.6+position.z*2.+uWind*1.9);
  transformed += vec3(.014,.004,.005)*breeze;`)
 }
 return mat
}
// Project in precisely the same order as the rock mesh. Multiplying
// both matrices together first rounds shared shore vertices differently
// at large frame sizes, which can leave a bright sample after MSAA.
export function waterMaterial(fall=false){
 return new T.ShaderMaterial({uniforms:{clock:{value:0},fall:{value:fall?1:0}},side:T.DoubleSide,vertexColors:true,
 vertexShader:`varying vec3 vP;varying vec3 vCol;
 void main(){
  vP=${fall?'vec3(uv,0.)':'position'};
  vCol=color;
  #include <begin_vertex>
  #include <project_vertex>
 }`,
 fragmentShader:`uniform float clock; uniform float fall;varying vec3 vP;varying vec3 vCol;
 float hash(vec2 p){return fract(sin(dot(p,vec2(78.332,33.231)))*49832.31);}
 float noise(vec2 p){
  vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
 }
 void main(){
  vec2 p=mix(vP.xz,vP.xy,fall);
  vec2 uv=p+vec2(.011*clock,mix(-.3,.98,fall)*clock);
  float ripple=noise(uv*vec2(3.,12.))+noise((uv+clock*.08)*vec2(7.,22.))*.45;
  float spec=smoothstep(1.,1.25,ripple);
  float caustic=abs(noise(uv*4.)-.5);
  vec3 col=mix(vec3(.012,.33,.44),vec3(.08,.78,.82),noise(p*.8+clock*.12));
  col=mix(col,vec3(.35,.89,.85),.22*smoothstep(.41,.49,caustic))*(.64+.48*ripple);
  col+=spec*.75+.075*(1.-smoothstep(.0,.032,caustic));
  if(fall>.5){
   float stream=noise(uv*vec2(35.,1.6)+noise(uv*4.)*.35);
   col=mix(vec3(.04,.48,.72),vec3(.77,1.,.99),stream);
   col+=.43*smoothstep(-.35,.02,p.y);
  }
  gl_FragColor=vec4(col*vCol,1.);
  #include <colorspace_fragment>
 }`})
}
