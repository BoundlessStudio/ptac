import * as T from 'three'

// Project a solid onto the camera's two horizontal axes. Orthographic
// sightlines are parallel, so the result is independent of zoom and pan.
const smooth=(a,b,x)=>{
 const k=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return k*k*(3-2*k)
}
// Keep the original tile clear while a partner shrinks into its ball or
// emerges from it. The model itself can be invisible for several shakes.
function sightPoint(a){
 if(a.point)return a.point
 if(a.root.userData.fainted)return null
 return a.ballAnchor??(a.root.scale.x>=.05?a.root.position:null)
}
export function sightline(o,units,pose){
 const sin=Math.sin(pose.angle),cos=Math.cos(pose.angle),rise=Math.tan(pose.pitch)
 const sx=Math.abs(sin),cz=Math.abs(cos)
 const side=o.rx*cz+o.rz*sx,depth=o.rx*sx+o.rz*cz
 let cover=0
 for(const actor of units){
  if(o.tree&&actor.cell!=null&&actor.cell===o.t?.i)return 1
  const p=sightPoint(actor)
  if(!p)continue
  const x=o.x-p.x,z=o.z-p.z
  const along=x*sin+z*cos,cross=Math.abs(x*cos-z*sin)
  const size=Math.min(.66,Math.max(.24,(actor.radius??.45)*.76))
  if(along+depth<.1||cross>side+size*1.45)continue
  // A supporting tile must remain solid, even on a staircase or while
  // the unit is jumping. Give a planted flag its own smaller silhouette.
  if(o.ground&&(o.top<=p.y+.15||Math.abs(x)<.51&&Math.abs(z)<.51))continue
  const near=Math.max(.05,along-depth*.78)
  const top=o.top-p.y-near*rise
  const vertical=smooth(.01,Math.max(.22,actor.height*.43),top)
  const horizontal=1-smooth(side+size*.28,side+size*1.45,cross)
  const inFront=smooth(-.05,o.ground?.56:.42,along+depth*.24)
  const above=1-smooth(1.18,1.54,pose.pitch)
  cover=Math.max(cover,vertical*horizontal*inFront*above)
 }
 return cover
}

// A bounded rate avoids a hard cut when an orbit snaps, a frame is late
// or a character teleports. The return is a little slower to avoid flicker.
export function advanceFade(current,target,dt){
 const step=Math.max(0,Math.min(dt,1/30))*(target>current?5.6:3.75)
 return current+Math.min(step,Math.max(-step,target-current))
}

// Carve a feathered window around the obstructed silhouette on high
// ground. The rest of the cliff still carries the board, including the
// surface under a second partner standing on that ledge.
function ledgeWindow(material,mask){
 const compile=material.onBeforeCompile
 const cache=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>cache+'-ridge-window'
 material.onBeforeCompile=(shader,renderer)=>{
  compile.call(material,shader,renderer)
  shader.uniforms.actors=mask.actors;shader.uniforms.actorCount=mask.count
  shader.fragmentShader='uniform vec4 actors[24]; uniform int actorCount;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float softWindow=0.0;
   for(int j=0;j<24;j++){
    if(j>=actorCount)break;
    vec4 focus=actors[j];
    float depth=focus.z-vViewPosition.z;
    float delta=length((vViewPosition.xy+focus.xy)*vec2(1.06,0.87))/focus.w;
    softWindow=max(softWindow,(1.0-smoothstep(0.56,1.0,delta))*smoothstep(0.04,0.36,depth));
   }
   diffuseColor.a=mix(1.0,diffuseColor.a,softWindow);
   #include <opaque_fragment>
  `)
 }
}
export function occluder(key,meshes,options={}){
 const parts=meshes.filter(Boolean)
 if(!parts.length)return
 const box=new T.Box3()
 for(const part of parts)box.expandByObject(part)
 const moving=parts.map(obj=>({obj,base:obj.material.opacity}))
 if(options.mask)for(const part of parts)ledgeWindow(part.material,options.mask)
 const center=box.getCenter(new T.Vector3()),span=box.getSize(new T.Vector3())
 return {key,parts:moving,obj:parts[0],x:center.x,z:center.z,top:box.max.y,
  rx:span.x*.44,rz:span.z*.44,min:.075,fade:0,target:0,...options}
}
export function makeWindow(){
 return {actors:{value:Array.from({length:24},()=>new T.Vector4())},count:{value:0}}
}
export function fadeScene(group,models,pose,dt,camera,mask,highlights=[]){
 const units=[...models.values()].filter(sightPoint)
 mask.count.value=Math.min(units.length,mask.actors.value.length)
 for(let j=0;j<mask.count.value;j++){
  const a=units[j],p=sightPoint(a).clone()
  p.y+=a.height*.44
  p.applyMatrix4(camera.matrixWorldInverse)
  mask.actors.value[j].set(p.x,p.y,-p.z,Math.min(1.1,Math.max(.45,.24+a.height*.34+(a.radius??.45)*.2)))
 }
 for(const o of group){
  let cover=sightline(o,units,pose)
  if(o.tree&&highlights.length)cover=Math.max(cover,sightline(o,highlights,pose))
  // A stationary camera should leave a whole tree or a stump, never
  // translucent leaves. A narrow margin keeps swaying at the edge from
  // reversing a fade every frame. The animation still uses advanceFade.
  o.target=o.tree?Number(cover>(o.target ? .025 : .12)):cover
  const previous=o.fade
  o.fade=advanceFade(previous,o.target,dt)
  if(previous===o.fade&&o.applied)continue
  const progress=smooth(0,1,o.fade)
  for(const {obj,base,hidden=base*o.min} of o.parts){
   const mat=obj.material
   const alpha=base*(1-progress)+hidden*progress
   // Keep the depth test and a single pass. A tree contains many
   // overlapping leaf clusters and additive layers would turn it solid.
   const translucent=alpha<.9999
   if(mat.transparent!==translucent){
    mat.transparent=translucent;mat.forceSinglePass=true;mat.needsUpdate=true
   }
   mat.opacity=alpha
   // A zero-alpha canopy must not write depth over the tile indicators.
   if(hidden===0)mat.visible=alpha>0
  }
  o.applied=true
 }
}

