// Render interface portraits from the same skinned models used for combat.
import * as T from 'three'
import {modelFor,releaseModels} from '../src/models.js'
import {variants} from '../src/variants.js'
import {species,ids} from '../src/roster.js'
import {color,rng} from '../src/rules.js'
const W=512
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
r.setSize(W,W)
const scene=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,.001,55)
scene.add(new T.HemisphereLight(0xfff9ee,0xc5b5f3,1.54))
const light=(col,lux,x,y,z)=>{const l=new T.DirectionalLight(col,lux);l.position.set(x,y,z);scene.add(l);return l}
light(0xfff2da,2.67,2,3,4);light(0xffd987,4,-4,3,-3);light(0x91c6ff,2.92,4,1,-4)
const surface=document.createElement('canvas');surface.width=surface.height=W;const ctx=surface.getContext('2d')
const front={25:[.607,.59,.49],4:[.604,.768,.5],7:[.64,.716,.41],1:[.708,.373,.43],19:[.636,.36,.47],16:[.51,.726,.49],133:[.659,.58,.36],94:[.93,.53,.37],6:[.40,.675,.48],9:[.597,.814,.49],95:[.5,.69,.48],143:[.71,.695,.4]}
const cases={2:[.6,.413,.39],3:[.56,.36,.47],5:[.63,.65,.5],8:[.67,.63,.5],12:[.55,.49,.39,.08],15:[.58,.68,.39],18:[.49,.74,.57],22:[.39,.41,.72,undefined,.5],26:[.412,.488,.395],35:[.807,.54,.414],36:[.855,.565,.40],38:[.46,.611,.46],39:[1.06,.56,.35],41:[.47,.58,.41],42:[.49,.24,.4,undefined,-1],47:[.91,.35,.34],52:[.63,.66,.5],53:[.427,.803,.411],59:[.62,.74,.43],62:[.89,.6,.28],63:[.75,.63,.4,undefined,2],64:[.63,.66,.49,undefined,-.56],65:[.62,.64,.51,undefined,-.83],67:[.57,.76,.41],68:[.55,.73,.42],84:[.78,.71,.4],85:[.68,.74,.4],98:[.73,.48,.38,undefined,.66],99:[.84,.42,.05,undefined,.88],103:[.8,.74,.32],107:[.63,.8,.68],112:[.71,.71,.46],115:[.68,.74,.4],122:[.55,.686,.33],123:[.457,.761,.46],125:[.7,.77,.4],129:[.99,.47,.25,.13],130:[.44,.72,.47],139:[.94,.48,.36],140:[1.0,.48,.4],141:[.65,.71,.4],142:[.47,.48,.37],144:[.255,.747,.43],145:[.396,.654,.4],146:[.327,.495,.44],148:[.47,.78,.38],149:[.49,.77,.45],150:[.53,.83,.41],151:[.621,.72,.57]}
function bg(id,pal){
 const rand=rng(id*68237)
 const g=ctx.createLinearGradient(10,60,W-40,468)
 const base=new T.Color(pal)
 g.addColorStop(0,'#'+base.clone().multiplyScalar(1.22).lerp(new T.Color(0xffffda),.11).getHexString())
 g.addColorStop(.45,pal);g.addColorStop(1,'#'+base.multiplyScalar(.32).lerp(new T.Color(0x122552),.43).getHexString())
 ctx.fillStyle=g;ctx.fillRect(0,0,W,W)
 const glow=(x,y,size,col)=>{
  let g=ctx.createRadialGradient(x,y,0,x,y,size)
  g.addColorStop(0,col);g.addColorStop(1,'rgba(255,255,200,0)')
  ctx.fillStyle=g;ctx.fillRect(x-size,y-size,size*2,size*2)
 }
 glow(310,190,310,'#fff8be')
 ctx.globalCompositeOperation='screen'
 for(let i=0;i<72;i++){
  const a=rand()*Math.PI*2,d=rand()*310,angle=a+(rand()-.5)*.6
  const x=256+d*Math.cos(a),y=268+d*Math.sin(a)
  ctx.strokeStyle=i%3?'#fffdcc66':'#ffffffbb';ctx.lineWidth=rand()*11+.4
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(angle)*59,y+Math.sin(angle)*68);ctx.stroke()
  if(id===25&&i%6===0){ctx.lineTo(x+Math.cos(angle)*59-24,y+Math.sin(angle)*68);ctx.lineTo(x+Math.cos(angle)*162,y+Math.sin(angle)*170);ctx.stroke()}
  glow(x,y,8+rand()*41,'#ffec9aad')
 }
 ctx.globalCompositeOperation='source-over'
}
const formCrop={
 381:[.69,.19,.80,undefined,-2.7],651:[.36,.55,.33,undefined,-1.45],652:[.37,.623,.49],681:[.32,.572,.43],
 981:[.56,.295,4.32,undefined,.56],1281:[.47,.62,.21],1851:[.41,.48,.39],2611:[.4,.515,.35],3811:[.45,.66,.4],
 4101:[.5,.39,.28],5281:[.35,.87,.26,undefined,.55],5311:[.42,.75,.38],6551:[.42,.54,.42],
 7831:[.52,.7,.46],8051:[.51,.899,.49],8401:[.68,.60,.29],8501:[.64,.77,.29],9981:[.6,.42,.25],
 10311:[.34,.78,.26],11031:[.6,.235,.42],11551:[.53,.668,.43],12901:[.65,.48,.19],
 13181:[.38,.807,.46],13381:[.51,.392,.43],14381:[.625,.18,3.19,0,6.5],14431:[.39,.76,-.45],14531:[.46,.76,.66],
 14631:[.36,.57,.53],15052:[.46,.71,.42]
}
async function draw(key,shiny){
 const id=variants[key]?.[0]??key
 const a=await modelFor(key,{size:1.3,center:.94,shiny})
 scene.add(a.root)
 a.play(a.actions.rest&&![12901,14431,14531,651,123].includes(key)&&![94,35,36,53,145,9,3,5,6,12,18,22,25,42,47,63,64,65,68,69,79,95,98,99,107,124,142,146,151].includes(id)?'rest':'idle',2,true,0)
 a.update(.16)
 const cfg=formCrop[key]||cases[id]||front[id]
 a.root.rotation.y=cfg?.[2]??.56
 a.root.updateMatrixWorld(true)
 let eyes=new T.Box3(),box=new T.Box3(),head
 a.body.traverse(o=>{
  if(o.isBone&&o.name.toLowerCase()==='head')head=o.getWorldPosition(new T.Vector3())
  if(!o.isMesh)return
  o.skeleton?.update()
  if(o.isSkinnedMesh)o.computeBoundingBox()
  let bb=(o.boundingBox||o.geometry.boundingBox).clone().applyMatrix4(o.matrixWorld)
  if(/eye/i.test(o.material.name))eyes.union(bb)
  box.union(bb)
 })
 const dim=box.getSize(new T.Vector3()),middle=box.getCenter(new T.Vector3())
 let span=cfg?.[0]*1.3||Math.max(.53,Math.min(Math.max(dim.x,dim.y)*1.02,Math.max(.7,dim.y*.87)))
 const focus=eyes.isEmpty()?head||middle:eyes.getCenter(new T.Vector3())
 if(!cfg){
  const minWidth=eyes.getSize(new T.Vector3()).x
  span=Math.max(span,Math.min(1.73,minWidth*2.24))
  if(!eyes.isEmpty())focus.x-=.12*span
  else focus.y+=head?.05:0
  focus.y=Math.min(focus.y,box.max.y-span*.23)
 }else{
  focus.y=box.min.y+dim.y*cfg[1]
  focus.x=cfg[3]??(eyes.isEmpty()?middle.x:focus.x-.095*span)
 }
 if(variants[key]&&(!formCrop[key]||[381,651,981,5281,8401,14381].includes(key))){
  const eye=eyes.isEmpty()?null:eyes.getCenter(new T.Vector3())
  const anchor=eye||head
  if(anchor){
   focus.y=anchor.y
   focus.x=anchor.x-.06*span
  }
 }
 const target=focus.clone()
 c.position.copy(target);c.position.z+=8;c.position.y+=cfg?.[4]??.4;c.lookAt(target)
 if(key===14381)c.rotateZ(Math.PI)
 c.top=c.right=span/2;c.left=c.bottom=-span/2;c.updateProjectionMatrix()
 r.render(scene,c)
 bg(id,({25:'#ef7323',4:'#d0361e',7:'#238adc',133:'#c17b40',16:'#b8974a',19:'#8755a5'})[id]||color(species[id].types[0]))
 // Draw a dark illustrated contour around the silhouette, then a warm rim.
 ctx.shadowColor='#201635';ctx.shadowBlur=6
 ctx.shadowOffsetY=6
 ctx.filter='brightness(0) opacity(.86)'
 for(let n=0;n<6;n++)ctx.drawImage(r.domElement,Math.cos(n*1.047)*3,Math.sin(n*1.047)*3)
 ctx.shadowColor='transparent';ctx.shadowOffsetY=0
 ctx.filter='saturate(1.16) contrast(1.09) brightness(1.02)'
 ctx.drawImage(r.domElement,0,0);ctx.filter='none'
 const g=ctx.createLinearGradient(0,0,125,472)
 g.addColorStop(0,'#fff28379');g.addColorStop(.37,'#fff1c500');g.addColorStop(.67,'#26215600');g.addColorStop(1,'#25184e59')
 ctx.fillStyle=g;ctx.fillRect(0,0,W,W)
 ctx.globalCompositeOperation='screen'
 let random=rng(771*id)
 for(let j=0;j<48;j++){
  const x=random()*W,y=random()*W
  if(Math.hypot(x-256,y-256)<200)continue
  const k=2+random()*4
  ctx.beginPath();ctx.fillStyle='#fff7bef2';ctx.moveTo(x,y-k*2)
  ctx.lineTo(x+k*.39,y-k*.45);ctx.lineTo(x+k*1.88,y);ctx.lineTo(x+k*.39,y+k*.45);ctx.lineTo(x,y+k*2)
  ctx.lineTo(x-k*.39,y+k*.45);ctx.lineTo(x-k*1.88,y);ctx.lineTo(x-k*.39,y-k*.45);ctx.closePath();ctx.fill()
 }
 ctx.globalCompositeOperation='source-over'
 a.dispose();releaseModels()
 return surface.toDataURL('image/webp',.92)
}
window.renderPortraits=async (subset,shiny=false)=>{
 for(const id of subset||ids)await window.saveArt(id,(await draw(id,shiny)).split(',')[1])
}
