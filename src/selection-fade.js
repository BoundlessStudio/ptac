import * as T from 'three'
import {advanceFade} from './sightline.js'

// A small render of the selected rig supplies the exact pixels behind a
// larger neighbour, including the animated outline. Mix those pixels once
// on its visible surface so stacked wings, eyes and shells stay coherent.
function maskMaterial(mat,layer){
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'-selection'
 mat.onBeforeCompile=(shader,renderer)=>{
  before.call(mat,shader,renderer)
  Object.assign(shader.uniforms,layer)
  // Fire and mist use custom skinned materials. Read the projected
  // vertex after their displacement and mix after their cutout test.
  const screen='varying vec2 selectionPoint;\n'
  shader.vertexShader=screen+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   selectionPoint=mvPosition.xy;
  `)
  shader.fragmentShader=screen+'uniform sampler2D behindColor,behindDepth; uniform vec4 behindBox;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`
   if(behindBox.w>0.0){
    vec2 uv=vec2(.5)+(selectionPoint-behindBox.xy)*behindBox.z;
    if(all(greaterThan(uv,vec2(.0)))&&all(lessThan(uv,vec2(1.)))){
     float gap=texture2D(behindDepth,uv).r-gl_FragCoord.z;
     vec4 partner=texture2D(behindColor,uv);
     float reveal=behindBox.w*partner.a*smoothstep(0.,.00085,gap);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,partner.rgb/max(.01,partner.a),reveal);
    }
   }
   #include <tonemapping_fragment>
  `)
 }
}

export function prepareFade(actor){
 const layer=actor.occlusion={behindColor:{value:null},behindDepth:{value:null},behindBox:{value:new T.Vector4(0,0,0,0)}}
 actor.body.traverse(m=>{
  if(m.isSkinnedMesh&&m.material.visible&&(m.material.isMeshStandardMaterial||m.material.isMeshBasicMaterial))maskMaterial(m.material,layer)
 })
}

function middle(actor,camera){
 const p=actor.root.position.clone()
 p.y+=actor.height*.48
 return p.applyMatrix4(camera.matrixWorldInverse)
}
const size=a=>Math.max(a.height,a.radius*1.55)
// Broad phase in camera space. The depth test below handles curved or
// hollow bodies, crossed tails, and small gaps between individual limbs.
export function obstruction(focus,other,p,q){
 if(other===focus||other.root.userData.fainted||!other.root.visible||size(other)<=size(focus)*1.025)return 0
 const dz=q.z-p.z
 if(dz<=.02)return 0
 const x=Math.abs(q.x-p.x),y=Math.abs(q.y-p.y)
 const wide=focus.radius+other.radius+.1,tall=(focus.height+other.height)*.58+.08
 if(x>=wide||y>=tall)return 0
 // A pair on adjacent files can overlap in height even when the camera
 // looks straight along the row. Leave a dead zone for idle sway.
 return Math.max(0,Math.min(1,dz*3.5,(.93-x/wide)*2.8,(.93-y/tall)*3))
}

const layerIndex=2
export class SelectionFade{
 camera=new T.OrthographicCamera()
 render(field,selected,dt){
  const {models,scene,gfx,camera}=field
  // Do not re-use an earlier selection's shape for the next partner.
  if(this.focus&&models.get(this.focus.u.uid)!==this.focus){
   for(const o of models.values())if(o.occlusion){
    o.cover=0;o.occlusion.behindBox.value.w=0
    o.occlusion.behindColor.value=o.occlusion.behindDepth.value=null
   }
   this.focus=null
  }
  const a=this.focus||selected
  if(!a)return
  const center=middle(a,camera)
  let drawing=false
  for(const o of models.values()){
   const mask=o.occlusion
   if(!mask)continue
   const strength=a===selected?obstruction(a,o,center,middle(o,camera)):0
   const box=mask.behindBox.value
   o.cover=advanceFade(o.cover||0,strength,dt)
   box.w=0
   mask.behindDepth.value=mask.behindColor.value=null
   if(o.cover>0)drawing=true
  }
  if(!drawing){this.focus=null;return}
  this.focus=a
  // Keep near/far and the view matrix identical for depth comparison.
  // Frame just this rig in the texture, independent of board resolution.
  const side=Math.max(1.12,a.height*1.6,a.reach*2.12)
  const lens=this.camera.copy(camera)
  lens.left=center.x-side/2;lens.right=center.x+side/2
  lens.bottom=center.y-side/2;lens.top=center.y+side/2
  lens.updateProjectionMatrix()
  lens.layers.set(layerIndex)
  const buffer=this.buffer??=new T.WebGLRenderTarget(384,384,{
   depthTexture:new T.DepthTexture(384,384,T.UnsignedIntType)
  })
  a.body.traverse(obj=>obj.layers.enable(layerIndex))
  const shadows=gfx.shadowMap.autoUpdate,previous=gfx.getRenderTarget()
  gfx.shadowMap.autoUpdate=false
  try{
   gfx.setRenderTarget(buffer)
   gfx.render(scene,lens)
  }finally{
   gfx.setRenderTarget(previous)
   gfx.shadowMap.autoUpdate=shadows
   a.body.traverse(obj=>obj.layers.disable(layerIndex))
  }
  for(const o of models.values())if(o.cover>0&&o!==a){
   const mask=o.occlusion
   mask.behindColor.value=buffer.texture;mask.behindDepth.value=buffer.depthTexture
   mask.behindBox.value.set(center.x,center.y,1/side,.56*o.cover)
  }
 }
 reset(){this.focus=null}
}


