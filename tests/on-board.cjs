// Put the complete playable roster on Sunbrook Bridge in squads of twelve.
const fs=require('node:fs')
const all=require('../assets/manifest.json')
require('./launch.cjs')(async({page,cmd,assert})=>{
 await cmd('menu');await cmd('modes');await cmd('gameMode:sandbox')
 const seen=new Set(),shots=[],issues=[]
 const path='.work/review/battles'
 fs.mkdirSync(path,{recursive:true})
 for(let start=1;start<=151;start+=12){
  const ids=Array.from({length:Math.min(12,152-start)},(_,i)=>i+start)
  await page.evaluate(async ids=>{
   Object.assign(game.setup,{map:0,teams:[ids.slice(0,6),ids.slice(6)],weather:'Clear',night:false,manual:true})
   await game.launchCustom()
  },ids)
  await page.waitForFunction(()=>game.player()&&game.ready)
  for(let rotation=0;rotation<5;rotation++){
   const row=await page.evaluate(async rotation=>{
    const f=game.stage,b=game.b
    f.resetCamera(true)
    f.pose.angle=f.view.angle+=Math.PI/2*(rotation%4)
    if(rotation===4)f.pose.pitch=f.view.pitch=1.52
    f.layout()
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    return [...f.models.values()].map(a=>{
     const u=a.u
     const v=a.root.position.clone(),ground=f.anchor(u)
     const center=f.project(v.clone().setY(v.y+a.height*.48))
     const hp=a.hp.querySelector('.health').getBoundingClientRect()
     const selected=f.pick(center.x,center.y,true)?.i
     const team=f.project(ground)
     const arcs=a.ring.children.filter(m=>m.geometry.type==='RingGeometry')
     const aim=a.ring.children.at(-1)
     const ringYaw=[Math.PI*.5,0,-Math.PI*.5,Math.PI][u.dir]
     let tris=0
     a.body.traverse(m=>{if(m.isSkinnedMesh&&!m.parent.isSkinnedMesh)tris+=m.geometry.index.count/3})
     return {model:a.model,id:u.id,name:u.name,i:u.i,height:a.height,radius:a.radius,tris,selected,
      dx:Math.abs(v.x-ground.x),dz:Math.abs(v.z-ground.z),dy:v.y-ground.y,lift:a.stance.lift,
      hpOK:hp.width>0&&hp.height>0&&hp.top>0&&hp.bottom<team.y&&hp.left>=0&&hp.right<=innerWidth&&Math.abs(hp.left+hp.width/2-team.x)<2,
      marker:arcs.length===1&&a.ring.visible&&Math.abs(aim.rotation.y-ringYaw)<.001,
      position:[center.x,center.y],hp:[hp.x,hp.y,hp.width,hp.height]}
    })
   },rotation)
   if(!rotation)await page.screenshot({path:path+'/group-'+start+'.png'})
   assert.deepEqual(row.map(r=>r.id).sort((a,b)=>a-b),ids)
   for(const a of row)for(const b of row){
    if(a.id>=b.id)continue
    const [x,y,w,h]=a.hp,[fx,fy,fw,fh]=b.hp
    if(Math.min(x+w,fx+fw)>Math.max(x,fx)&&Math.min(y+h,fy+fh)>Math.max(y,fy))
     issues.push({rotation,overlap:[a.name,b.name]})
   }
   for(const m of row){
    seen.add(m.id)
    if(m.model!==m.id||m.tris!==all[m.id].triangles||m.selected!==m.i||m.dx>.001||m.dz>.001||m.lift<0||m.lift>.76||m.dy<m.lift-.001||m.dy>m.lift+.15||!m.hpOK||!m.marker){
     issues.push({rotation,...m})
    }
   }
   shots.push({start,rotation,units:row})
  }
 }
 fs.writeFileSync(path+'/report.json',JSON.stringify({issues,shots}))
 console.log('On the field',seen.size,'species,',shots.length,'views,',issues.length,'issues')
 assert.equal(seen.size,151)
 assert.deepEqual(issues.slice(0,2),[])
},1440,900)
