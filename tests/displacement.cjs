require('./launch.cjs')(async({page,wait,cmd,cell,assert})=>{
 const {battle}=await import('../src/combat.js'),{at}=await import('../src/boards.js')
 for(const [name,cover,d] of [['Transpose',true,3],['Transpose',false,3],['Shoulder roll',false,1],['Anchor',false,4],['Water Gun',false,2]]){
  const b=battle({manual:true,practice:true,team:[name==='Transpose'?65:name==='Water Gun'?9:68],enemy:[20],level:27})
  for(const t of b.tiles)Object.assign(t,{kind:'grass',h:1,prop:''})
  const [u,v]=b.units,src=at(b,3,4),target=at(b,3+d,4)
  Object.assign(u,{i:src.i,moves:[name,'Tackle'],at:0})
  Object.assign(v,{i:cover?at(b,9,4).i:target.i,at:75})
  b.cur=u.uid;b.time=0
  if(cover)Object.assign(target,{prop:'wall',wallType:'Ice',duration:3})
  await page.evaluate(async b=>{
   game.settings.reduced=false;game.settings.speed=1
   await game.start(b,{kind:'sandbox'})
   const f=game.stage;f.view.zoom=f.pose.zoom=1.34;f.layout()
  },b)
  await wait(()=>game.player()&&game.ready)
  await cmd('skills');await cmd('aim:'+name)
  await cell(target.i)
  await wait(i=>game.target===i,target.i)
  const land=await page.evaluate(()=>game.projection.landings)
  assert.ok(land.length>0)
  await page.evaluate(i=>{
   const f=game.stage,[a,v]=game.b.units.map(u=>f.models.get(u.uid)),cover=f.garden.blockers.find(o=>o.t.i===i)
   game.track=[]
   game.tracking=true
   const capture=()=>{
    if(!game.tracking)return
    game.track.push({a:a.root.position.x,b:v.root.position.x,h:v.root.position.y,wall:cover?.x,ka:a.root.scale.x,kb:v.root.scale.x})
    requestAnimationFrame(capture)
   }
   capture()
  },target.i)
  await cmd('confirm')
  await wait(()=>game.b.actions>0&&!game.acting)
  const {samples,final,goals,wall,types}=await page.evaluate(()=>{
   game.tracking=false
   const f=game.stage
   return {samples:game.track,final:game.b.units.map(u=>f.models.get(u.uid).root.position.x),goals:game.b.units.map(u=>game.b.tiles[u.i].x-(game.b.w-1)/2),wall:f.garden.blockers.map(o=>o.x),types:game.b.tiles.filter(t=>t.wallType).map(t=>t.wallType)}
  })
  const left=src.x-(b.w-1)/2,right=target.x-(b.w-1)/2
  if(name==='Transpose'){
   const other=cover?'wall':'b'
   assert.ok(samples.filter(s=>s.a>left+.1&&s.a<right-.1&&s[other]<right-.1&&s[other]>left+.1).length>=2)
   if(cover){assert.deepEqual(wall,[left]);assert.deepEqual(types,['Ice'])}
  }else{
   if(name==='Shoulder roll')assert.ok(Math.max(...samples.map(s=>s.h))-samples[0].h>1.15)
   assert.ok(samples.some(s=>Math.abs(s.b-right)>.01&&Math.abs(s.b-final[1])>.01))
  }
  assert.deepEqual(final,goals)
  assert.equal(samples.at(-1).ka,1);assert.equal(samples.at(-1).kb,1)
  console.log(name,cover?'and Ice wall':'',samples.length,'frames',final)
 }
},1380,860)
