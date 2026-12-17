import * as T from 'three'

export const PI=Math.PI,TAU=2*PI
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const arc=(r,y,a)=>V(Math.cos(a)*r,y,Math.sin(a)*r)
export const sat=t=>Math.min(1,Math.max(0,t))
export const pulse=t=>Math.sin(PI*sat(t))
export const ease=t=>1-Math.pow(1-sat(t),3)
export const span=(t,begin,end)=>sat((t-begin)/(end-begin))
export const rgba=(color,alpha=1,add=false)=>new T.MeshBasicMaterial({
 color,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
 blending:add?T.AdditiveBlending:T.NormalBlending
})
export function mesh(g,geo,material){
 const m=new T.Mesh(geo,material)
 m.frustumCulled=false;m.renderOrder=10
 g.add(m);return m
}
export function slashShape(n=4,inner=.27){
 const shape=new T.Shape()
 for(let i=0;i<n*2;i++){
  const a=PI*i/n,s=i%2?inner:1
  if(i===0)shape.moveTo(1,0)
  else shape.lineTo(s*Math.cos(a),s*Math.sin(a))
 }
 shape.closePath()
 return new T.ShapeGeometry(shape)
}
export function leafShape(){
 const p=new T.Shape()
 p.moveTo(-1,0);p.bezierCurveTo(-.35,.68,.32,.47,1,0)
 p.bezierCurveTo(.2,-.61,-.5,-.41,-1,0)
 const g=new T.ShapeGeometry(p,5),pts=g.attributes.position
 for(let i=0;i<pts.count;i++)pts.setZ(i,.29*pts.getX(i)**2+.38*pts.getY(i))
 g.computeVertexNormals()
 return g
}
export function noteShape(){
 const s=new T.Shape()
 s.moveTo(.26,-.44);s.lineTo(.26,.47);s.bezierCurveTo(.84,.22,.84,.18,.88,.09)
 s.bezierCurveTo(.94,.67,.48,.8,.13,1.04);s.lineTo(.07,-.35)
 s.bezierCurveTo(-.52,-.28,-.85,-.6,-.75,-.85)
 s.bezierCurveTo(-.61,-1.19,.23,-1.07,.26,-.44)
 return new T.ShapeGeometry(s,7)
}
export function heartShape(){
 const s=new T.Shape()
 s.moveTo(0,-.92)
 s.bezierCurveTo(-1.98,.42,-.63,1.48,0,.51)
 s.bezierCurveTo(.63,1.48,1.98,.42,0,-.92)
 return new T.ShapeGeometry(s,6)
}
export function dropShape(){
 const geo=new T.SphereGeometry(1,13,10),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),s=.72-.34*y
  p.setXYZ(i,p.getX(i)*s,y+.27*y*y,p.getZ(i)*s)
 }
 geo.computeVertexNormals()
 return geo
}
// Tapered strokes with a coloured edge and a bright travelling core. Curves
// are resampled in world space every frame, even during a camera rotation.
export function ribbon(g,outer,inner,segments=26,glow=false){
 const n=(segments+1)*3,geo=new T.BufferGeometry(),pts=new T.BufferAttribute(new Float32Array(n*3),3)
 pts.setUsage(T.DynamicDrawUsage)
 const colors=[],idx=[]
 for(let j=0;j<=segments;j++){
  const k=j*3
  for(const c of [outer,inner,outer])colors.push(...new T.Color(c).toArray())
  if(j)idx.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2)
 }
 geo.setIndex(idx);geo.setAttribute('position',pts);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const material=rgba(0xffffff,1,glow);material.vertexColors=true
 const line=mesh(g,geo,material)
 return (point,width,across,alpha=1)=>{
  line.visible=alpha>.004
  if(!line.visible)return
  material.opacity=sat(alpha)
  for(let j=0;j<=segments;j++){
   const t=j/segments,p=point(t),k=j*3
   const w=(typeof width==='function'?width(t):width*Math.pow(pulse(t),.65))*(g.userData.stroke||1)
   const dir=typeof across==='function'?across(t):across
   pts.setXYZ(k,p.x-w*dir.x,p.y-w*dir.y,p.z-w*dir.z)
   pts.setXYZ(k+1,p.x,p.y,p.z)
   pts.setXYZ(k+2,p.x+w*dir.x,p.y+w*dir.y,p.z+w*dir.z)
  }
  pts.needsUpdate=true
 }
}
// Shaded, glossy shells with a bright rim. Coordinates are object-relative
// so a rotating bubble, seed or meteor carries its pattern with it.
export function enamel(g,geo,base,edge,bright=0xffffff){
 const mat=new T.ShaderMaterial({
  uniforms:{base:{value:new T.Color(base)},rim:{value:new T.Color(edge)},shine:{value:new T.Color(bright)},alpha:{value:1}},
  transparent:true,depthWrite:false,
  vertexShader:`varying vec3 n;
   void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform vec3 base,rim,shine;uniform float alpha;varying vec3 n;
   void main(){
    vec3 norm=normalize(n);
    float k=clamp(norm.z,0.,1.);
    float rimPower=pow(1.-k,1.32);
    float glint=dot(norm,normalize(vec3(-.48,.5,.76)));
    vec3 c=mix(base,rim,.36+.25*norm.y+.19*norm.x);
    c=mix(c,shine,.7*rimPower+.7*smoothstep(.92,.968,glint));
    c+=.34*shine*smoothstep(.955,.98,glint);
    gl_FragColor=vec4(c,clamp(alpha+rimPower*alpha,0.,1.));
    #include <colorspace_fragment>
   }`
 })
 return mesh(g,geo,mat)
}

export function batch(g,geo,entries,color,transform,lit=false){
 if(!entries.length){geo.dispose();if(lit?.isMaterial)lit.dispose();return ()=>{}}
 const mat=lit?.isMaterial?lit:lit?new T.MeshStandardMaterial({roughness:.7,side:T.DoubleSide}):rgba(0xffffff)
 const obj=new T.InstancedMesh(geo,mat,entries.length),pose=new T.Object3D()
 obj.renderOrder=12;obj.frustumCulled=false;obj.visible=false;g.add(obj)
 entries.forEach((e,i)=>obj.setColorAt(i,new T.Color(color(e,i))))
 return (p,alpha=1)=>{
  obj.visible=alpha>.003
  if(!obj.visible)return
  mat.opacity=sat(alpha)
  for(let i=0;i<entries.length;i++){
   transform(pose,entries[i],p,i);pose.updateMatrix();obj.setMatrixAt(i,pose.matrix)
  }
  obj.instanceMatrix.needsUpdate=true
 }
}

