import * as T from 'three'
import {mesh,V,sat,TAU,batch} from './fx-parts.js'

import atlas,{brush} from './skill-atlas.js'
export {brush}

let page
export function skillArt(){
 if(!page){
  page=new T.TextureLoader().load(atlas)
  page.name='Skill paint masks';page.flipY=false
 }
 return page
}

// Small, world-space surfaces. UVs follow the motion, so the paint stays
// attached to the effect as the player orbits the board.
const pattern=`
 varying vec2 st;
 varying vec3 N;
 uniform sampler2D masks;
 float dab(float id,vec2 p){
  vec2 offset=vec2(mod(id,4.),floor(id*.25));
  vec2 q=clamp(vec2(p.x,1.-p.y),0.,1.);
  return texture2D(masks,(offset+(4.5+q*183.)/192.)*.25).r;
 }
 uniform float phase, opacity;
 uniform vec3 ink, body, light, tip;
 float hash2(vec2 p) {
  vec3 f=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  f+=dot(f,f.yzx+19.19);
  return fract((f.x+f.y)*f.z);
 }
 float noise2(vec2 p){
  vec2 a=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash2(a),hash2(a+vec2(1,0)),f.x),
             mix(hash2(a+vec2(0,1)),hash2(a+1.),f.x),f.y);
 }
 vec3 paint(float k){
  vec3 c=mix(ink,body,smoothstep(.06,.25,k));
  c=mix(c,light,smoothstep(.44,.57,k));
  return mix(c,tip,smoothstep(.74,.87,k));
 }
`
export function paint(palette,shader,side=T.FrontSide){
 const [ink,body,light,tip]=palette.map(c=>({value:new T.Color(c)}))
 return new T.ShaderMaterial({
  side,forceSinglePass:true,transparent:true,depthWrite:false,
  uniforms:{ink,body,light,tip,masks:{value:skillArt()},phase:{value:0},opacity:{value:1}},
  vertexShader:`
   varying vec2 st;
   varying vec3 N;
   void main(){
    st=uv;N=normalMatrix*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:pattern+`
   void main(){
    vec3 n=N*inversesqrt(max(.000001,dot(N,N)));
    float lit=dot(n,vec3(-.43,.69,.57));
    float face=abs(n.z);
    float alpha=opacity;
    vec3 col;
    ${shader}
    gl_FragColor=vec4(col,clamp(alpha,0.,1.));
    #include <colorspace_fragment>
   }`
 })
}

export function expose(m,t,amount){
 m.visible=amount>.003
 m.material.uniforms.opacity.value=sat(amount)
 m.material.uniforms.phase.value=t
 return m.visible
}

// Each stroke owns its geometry. All samples are updated in place. The
// duplicated seam allows a wave to roll over or a jet to taper to a point.
export function sheet(group,material,rows,cols,order=10){
 const geo=new T.BufferGeometry(),count=(rows+1)*(cols+1),idx=[],uv=[]
 const position=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const normal=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  uv.push(i/rows,j/cols)
  const k=i*(cols+1)+j
  if(i<rows&&j<cols)idx.push(k,k+1,k+cols+1,k+cols+1,k+1,k+cols+2)
 }
 geo.setIndex(idx);geo.setAttribute('position',position);geo.setAttribute('normal',normal)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const m=mesh(group,geo,material)
 m.renderOrder=order
 return {m,position,normal,finish(smooth=false){
  position.needsUpdate=true
  if(smooth)geo.computeVertexNormals()
  normal.needsUpdate=true
 }}
}

// Parallel transport avoids twists when a path crosses the vertical and
// keeps a continuous outline even for a point-blank cast.
export function plume(group,material,rows=26,sides=12,order=10){
 const {m,position,normal,finish}=sheet(group,material,rows,sides,order)
 const tangent=V(),across=V(),up=V(),n=V()
 const nodes=Array.from({length:rows+1},()=>V())
 const circle=Array.from({length:sides+1},(_,i)=>{
  const a=i*TAU/sides
  return [Math.cos(a),Math.sin(a),a]
 })
 return (phase,alpha,path,width,distort)=>{
  if(!expose(m,phase,alpha))return
  for(let i=0;i<=rows;i++)nodes[i].copy(path(i/rows))
  for(let i=0,k=0;i<=rows;i++){
   const u=i/rows,p=nodes[i]
   tangent.subVectors(nodes[Math.min(rows,i+1)],nodes[Math.max(0,i-1)]).normalize()
   if(!tangent.lengthSq())tangent.set(0,1,0)
   if(!i||Math.abs(across.dot(tangent))>.995){
    if(Math.abs(tangent.y)<.94)across.set(tangent.z,0,-tangent.x)
    else across.set(1,0,0)
   }
   up.crossVectors(tangent,across).normalize()
   across.crossVectors(up,tangent)
   const w=width(u)
   for(const [x,y,a] of circle){
    const r=distort?w*distort(u,a):w
    n.copy(across).multiplyScalar(x).addScaledVector(up,y)
    position.setXYZ(k,p.x+r*n.x,p.y+r*n.y,p.z+r*n.z)
    normal.setXYZ(k++,n.x,n.y,n.z)
   }
  }
  finish()
 }
}

// Unlike an additive sprite with a warm baked texture, this soft falloff
// keeps its hue on blue water, deep shadow and the low-quality renderer.
export function halo(g,color,order=8){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{tint:{value:new T.Color(color)},opacity:{value:0}},
  vertexShader:`
   varying vec2 st;
   void main(){
    st=uv*2.-1.;
    vec4 center=modelViewMatrix[3];
    center.xy+=position.xy*vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   varying vec2 st;
   uniform vec3 tint;
   uniform float opacity;
   void main(){
    float f=max(0.,1.-length(st));
    gl_FragColor=vec4(tint,opacity*f*f*(2.-f));
    #include <colorspace_fragment>
   }`
 })
 const m=mesh(g,new T.PlaneGeometry(1,1),mat)
 m.renderOrder=order
 return (p,w,alpha,h=w)=>{
  m.visible=alpha>.002
  m.position.copy(p);m.scale.set(w,h,1)
  mat.uniforms.opacity.value=sat(alpha)
 }
}


// World-space motes with a single shared texture lookup. The cutout follows
// the source artist's wisps and gaps, while the rim and core use scene colors.
export function pigment(g,id,entries,colors,pose,{tiles=1,edge=0x7c868a,soft=.28,order=12,glow=false}={}){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  blending:glow?T.AdditiveBlending:T.NormalBlending,
  uniforms:{
   masks:{value:skillArt()},edge:{value:new T.Color(edge)},opacity:{value:1},
   grid:{value:tiles},slot:{value:id},soft:{value:soft}
  },
  vertexShader:`
   varying vec2 st;
   varying vec3 tint;
   uniform float grid,slot;
   void main(){
    float i=float(gl_InstanceID);
    vec2 tile=vec2(mod(i,grid),mod(floor(i/grid),grid));
    vec2 uvTile=(tile+vec2(uv.x,1.-uv.y)*.98+.01)/grid;
    vec2 offset=vec2(mod(slot,4.),floor(slot*.25));
    st=(offset+(4.5+uvTile*183.)/192.)*.25;
    tint=instanceColor;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 st;
   varying vec3 tint;
   uniform vec3 edge;
   uniform sampler2D masks;
   uniform float opacity,soft;
   void main(){
    float a=texture2D(masks,st).r;
    vec3 c=mix(edge,tint,smoothstep(.04,soft+.2,a));
    gl_FragColor=vec4(c,opacity*smoothstep(.025,soft+.025,a));
    #include <colorspace_fragment>
   }`
 })
 const draw=batch(g,new T.PlaneGeometry(1,1),entries,colors,pose,mat)
 if(entries.length)g.children.at(-1).renderOrder=order
 return (t,alpha=1)=>{
  mat.uniforms.opacity.value=sat(alpha)
  draw(t,alpha)
 }
}


