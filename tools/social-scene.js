// A posed battle using the same rigs, textures, field and lighting as play.
import * as T from 'three'
import {species} from '../src/roster.js'
import {surfaceTexture} from '../src/stage.js'
import {board,at} from '../src/boards.js'
import {createGarden,coord} from '../src/garden.js'
import {Pile,shade} from '../src/sculpt.js'
import {modelFor} from '../src/models.js'
import {rng} from '../src/rules.js'
import {drawBadge} from '../src/community/art.js'
import {Finish} from '../src/finish.js'

const W=1200,H=630,dpr=2,rand=rng(151)
function layer(){
 const c=document.createElement('canvas')
 c.width=W*dpr;c.height=H*dpr
 document.body.append(c)
 const ctx=c.getContext('2d');ctx.scale(dpr,dpr)
 return ctx
}
function lightBurst(ctx,x,y,r,col){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function star(ctx,x,y,r,col,t=1){
 ctx.fillStyle=col;ctx.beginPath()
 for(let n=0;n<8;n++){
  const a=n*Math.PI/4,k=n%2?r*.26:r
  ctx.lineTo(x+k*Math.cos(a),y+t*k*Math.sin(a))
 }
 ctx.closePath();ctx.fill()
}
async function battle(){
 const s=135,angle=.39,pitch=.545,sx=790,sy=349
 const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.setSize(W*dpr,H*dpr,false);document.body.append(renderer.domElement)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const light=(color,power,x,y,z)=>{
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l
 }
 scene.add(new T.HemisphereLight(0xfff9f2,0xa2a1e2,1.6))
 const key=light(0xfff2da,2.38,-4,8,4)
 Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:30})
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00025;key.shadow.normalBias=.012
 light(0xffd482,3.7,4,3,-5)
 light(0x87cfff,1.65,-6,1,-5)
 const camera=new T.OrthographicCamera(-W/(s*2),W/(s*2),H/(s*2),-H/(s*2),.1,135)
 const aim=new T.Vector3((W/2-sx)/s,.39+(sy-H/2)/(s*Math.cos(pitch)),0)
 camera.position.set(0,24*Math.sin(pitch),24*Math.cos(pitch)).add(aim);camera.lookAt(aim)
 camera.updateMatrixWorld()
 const b=board(0)
 const garden=createGarden(scene,b)
 const map=garden.group
 map.rotation.y=-angle;garden.animate(2.81)
 // Keep the near tree clear of the movement overlay on the approach.
 for(const {obj,t,x,y,z} of garden.blockers)if(t.x===1&&t.z===2){
  obj.scale.setScalar(.71);obj.position.set(x*.29,y*.29,z*.29)
 }
 const tiles={grid:.4,move:.8,origin:.98}
 const materials=Object.fromEntries(Object.entries(tiles).map(([type,opacity])=>[type,new T.MeshBasicMaterial({map:surfaceTexture(type),transparent:true,opacity,depthWrite:false})]))
 const plane=new T.PlaneGeometry(.99,.99)
 for(const t of b.tiles){
  if(t.kind==='void')continue
  const {x,z}=t
  let kind='grid'
  if(!t.prop&&t.kind!=='water'&&Math.abs(x-4)+Math.abs(z-3)<=2&&!(x===4&&z===1))kind='move'
  if(x===4&&z===3)kind='origin'
  const sq=new T.Mesh(plane,materials[kind])
  sq.position.copy(coord(b,t,.026));sq.rotation.x=-Math.PI/2
  sq.renderOrder=2;map.add(sq)
 }
 const occupied=new Set(),actors=[]
 const project=v=>{
  const q=v.clone().applyMatrix4(map.matrixWorld).project(camera)
  return [Math.round(W/2*(q.x+1)),Math.round(H/2*(1-q.y))]
 }
 // Use the real skinned vertices in board coordinates so a raised tail or a
 // stretching pose can't spill across the edges of a neighbour's square.
 async function actor(id,x,z,terrain,clip,time,yaw,tilt=0,foe=false){
  const tile=at(b,x,z)
  if(tile.kind!==terrain||tile.prop||occupied.has(tile.i))throw Error('Invalid placement #'+id)
  occupied.add(tile.i)
  const a=await modelFor(id,{size:species[id].size,center:.56})
  a.play(clip,1,true,0);a.update(time)
  a.root.rotation.set(tilt,yaw+angle,0,'YXZ');a.root.updateMatrixWorld(true)
  const bounds=new T.Box3(),v=new T.Vector3()
  a.root.traverse(o=>{
   if(!o.isMesh)return
   o.skeleton?.update()
   for(let i=0;i<o.geometry.attributes.position.count;i++){
    o.getVertexPosition(i,v)
    bounds.expandByPoint(v.applyMatrix4(o.matrixWorld))
   }
  })
  const dim=bounds.getSize(new T.Vector3())
  const k=Math.min(1.12,.92/dim.x,.92/dim.z,.95/dim.y)
  const p=coord(b,tile),offset=bounds.getCenter(new T.Vector3())
  offset.y=bounds.min.y+(id===7?.108:-.018)/k
  a.root.scale.setScalar(k);a.root.position.copy(p).addScaledVector(offset,-k)
  map.add(a.root)
  shade(map,p.x,p.y+.036,p.z,.43,.35,.71)
  const water=tile.kind==='water'
  const ring=new T.Mesh(new T.RingGeometry(.373,.404,72),new T.MeshBasicMaterial({
   color:foe?0xfe563f:water?0xefffff:id===25?0xffed87:0x36dfff,
   transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide
  }))
  ring.rotation.x=-Math.PI/2;ring.position.copy(p);ring.position.y+=.047;ring.renderOrder=5;map.add(ring)
  if(water){
   const drops=new Pile()
   const r=rng(7)
   for(let i=0;i<38;i++){
    const theta=i*2.4,sz=.008+r()*.014,dist=.29+r()*.14
    drops.add('round',i%3?'#cbffff':'#54e5fa',p.x+Math.cos(theta)*dist,p.y+.018+r()**3*.24,p.z+Math.sin(theta)*dist,sz,sz*1.5,sz)
   }
   drops.mesh(map,{castShadow:false})
  }
  map.updateMatrixWorld(true)
  const center=project(p),height=Math.round(k*dim.y*s)
  actors.push({id,species:species[id].name,terrain,cell:[x,z],center,height,extent:[dim.x,dim.y,dim.z].map(e=>+(e*k).toFixed(3))})
 }
 await actor(25,4,3,'road','victory',.52,.68,-.27)
 await actor(1,4,1,'grass','cast',.36,.68,-.34)
 await actor(7,5,5,'water','cast',.37,.53,-.14)
 await actor(133,6,3,'bridge','idle',.16,-.70,-.31,true)
 await actor(4,7,2,'grass','idle',.12,-.73,-.27,true)
 await actor(37,7,5,'grass','cast',.43,-.72,-.29,true)
 new Finish().draw(renderer,scene,camera,pitch)
 return actors
}
function title(ctx,crest){
 const gr=ctx.createLinearGradient(0,220,609,209)
 for(const [k,c] of [[0,'#061831f8'],[.52,'#0a253efa'],[.74,'#092b47f4'],[.84,'#0a304bbe'],[.95,'#0c46621b'],[1,'#184f6600']])gr.addColorStop(k,c)
 ctx.fillStyle=gr;ctx.fillRect(0,0,W,H)
 const x=282,y=312
 lightBurst(ctx,x,y,326,'#135d9888')
 lightBurst(ctx,370,425,260,'#118d883e')
 ctx.save();ctx.translate(x,y)
 ctx.strokeStyle='#ffdc9141';ctx.lineWidth=1
 for(const r of [253,258,283,291]){
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke()
 }
 for(let i=0;i<180;i++){
  ctx.beginPath();ctx.moveTo(0,261);ctx.lineTo(0,i%5?266:278);ctx.stroke();ctx.rotate(Math.PI/90)
 }
 ctx.restore()
 for(let i=0;i<120;i++){
  const xx=rand()*634,yy=rand()*H,r=.2+rand()**3*2.45
  lightBurst(ctx,xx,yy,6*r,'#ffa83c48')
  star(ctx,xx,yy,r,i%4?'#ffd882ba':'#fff4d1d0',1.4)
 }
 ctx.save();ctx.translate(x,0)
 const wing=(y,start,end)=>{
  for(const d of [-1,1]){
   ctx.save();ctx.scale(d,1)
   const g=ctx.createLinearGradient(start,y,end,y)
   g.addColorStop(0,'#f4ad38');g.addColorStop(.25,'#ffedaa');g.addColorStop(1,'#ffbd4d22')
   ctx.fillStyle=g;ctx.fillRect(start,y-1,end-start,2)
   star(ctx,start-7,y,6,'#ffdf8c',1.25);star(ctx,end-9,y,4.3,'#ffdf8c')
   ctx.restore()
  }
 }
 wing(107,56,168)
 lightBurst(ctx,0,107,80,'#ffd77c33')
 ctx.drawImage(crest,-36,71,72,72)
 function line(text,y,font,width,tracking,colors){
  ctx.save();ctx.font=font;ctx.textAlign='center';ctx.letterSpacing=tracking+'px';ctx.lineJoin='round'
  const m=ctx.measureText(text)
  ctx.scale(width/m.width,1)
  const g=ctx.createLinearGradient(0,y-m.actualBoundingBoxAscent,0,y+3)
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
  ctx.shadowBlur=16;ctx.shadowColor='#021123';ctx.shadowOffsetY=5
  ctx.strokeStyle='#031832';ctx.lineWidth=10;ctx.strokeText(text,0,y)
  ctx.shadowBlur=ctx.shadowOffsetY=0
  ctx.strokeStyle='#8b4721';ctx.lineWidth=3;ctx.strokeText(text,0,y+3)
  ctx.strokeStyle='#fff0ad';ctx.lineWidth=1.8;ctx.strokeText(text,0,y)
  ctx.fillStyle=g;ctx.fillText(text,0,y)
  ctx.restore()
 }
 line('Pokémon',237,'600 102px Lora',423,-4,['#ffffff','#fffef3','#ffe2a1'])
 line('TACTICS',347,'700 124px Cinzel',461,-4,['#fff6c1','#ffdd71','#ffc33b','#e89318'])
 wing(378,25,232);star(ctx,0,378,10,'#ffdc83')
 ctx.fillStyle='#fff0c2';ctx.textAlign='center';ctx.font='700 29px Cinzel';ctx.letterSpacing='1.1px'
 ctx.shadowColor='#001429';ctx.shadowBlur=8
 ctx.fillText('COMMUNITY LEAGUE',0,426,460)
 ctx.shadowBlur=0
 ctx.fillStyle='#a6fff1';ctx.letterSpacing='2px';ctx.font='800 30px Nunito'
 ctx.fillText('2.1',0,507)
 const pins=[
  {color:'Jade',symbol:'Leaf',shape:'Crest',gem:'Pearl',border:'Gold'},
  {color:'Azure',symbol:'Wave',shape:'Diamond',gem:'Sapphire',border:'Gold'},
  {color:'Ruby',symbol:'Flame',shape:'Bloom',gem:'Topaz',border:'Gold'},
  {color:'Violet',symbol:'Star',shape:'Crest',gem:'Amethyst',border:'Gold'}
 ]
 for(let i=0;i<pins.length;i++)drawBadge(ctx,pins[i],[-136,-69,69,136][i],496,56)
 ctx.restore()
}
function effects(ctx,actors){
 const rim=ctx.createLinearGradient(0,0,0,630)
 for(const [t,c] of [[0,'#0759ae1e'],[.18,'#09326500'],[.70,'#22325300'],[1,'#0c2d537c']])rim.addColorStop(t,c)
 ctx.fillStyle=rim;ctx.fillRect(0,0,W,H)
 const lead=actors.find(a=>a.id===25)
 const [x,y]=lead.center
 ctx.save()
 ctx.translate(x,y-lead.height-7)
 ctx.shadowColor='#6b3903';ctx.shadowBlur=6;ctx.shadowOffsetY=2
 ctx.beginPath();ctx.moveTo(-12,-15);ctx.lineTo(0,-11);ctx.lineTo(12,-15);ctx.lineTo(0,4);ctx.closePath()
 ctx.lineWidth=2;ctx.strokeStyle='#fff0ab';ctx.stroke()
 ctx.fillStyle='#ef9b1a';ctx.fill();ctx.shadowBlur=ctx.shadowOffsetY=0
 ctx.beginPath();ctx.moveTo(-12,-15);ctx.lineTo(0,-11);ctx.lineTo(0,4);ctx.closePath()
 ctx.fillStyle='#fff283';ctx.fill()
 ctx.restore()
 const spark=rng(481)
 ctx.globalCompositeOperation='screen'
 for(let i=0;i<82;i++){
  const x=550+spark()*660,y=spark()*578,r=.6+Math.pow(spark(),3)*2.2
  if(actors.some(a=>Math.abs(x-a.center[0])<40&&Math.abs(y-a.center[1]+32)<50))continue
  lightBurst(ctx,x,y,5*r,'#ffcc4e5f')
  star(ctx,x,y,r,'#fff5b7b3',1.6)
 }
 ctx.globalCompositeOperation='source-over'
}
window.renderCard=async()=>{
 const crest=new Image();crest.src='assets/crest.svg'
 await Promise.all([crest.decode(),document.getElementById('sky').decode(),document.fonts.load('700 120px Cinzel'),document.fonts.load('600 100px Lora'),document.fonts.load('800 23px Nunito')])
 const sky=layer()
 lightBurst(sky,745,108,210,'#fff8ba76')
 const actors=await battle()
 const top=layer()
 effects(top,actors);title(top,crest)
 return actors
}


