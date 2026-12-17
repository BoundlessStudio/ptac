require('./launch.cjs')(async({page,wait,cmd,cell,assert})=>{
 const {battle}=await import('../src/combat.js'),{at}=await import('../src/boards.js')
 const {template}=await import('../src/workshop.js')
 for(const [name,id,weather] of [['Splash',129,'Clear'],['Dig',27,'Clear'],['Solar Beam',3,'Clear'],['Solar Beam',3,'Sun']]){
  const b=battle({map:template(-1).map,manual:true,team:[id,25],enemy:[9,7],level:27,weather})
  for(const t of b.tiles)Object.assign(t,{kind:'grass',h:1,prop:''})
  const [u,friend,rival,other]=b.units,src=at(b,3,4),target=at(b,6,4)
  Object.assign(u,{i:src.i,moves:[name,'Absorb','Tackle','Flail'],at:0,energy:u.cap})
  Object.assign(friend,{i:at(b,2,6).i,at:20})
  Object.assign(rival,{i:name==='Splash'||name==='Dig'?at(b,7,3).i:target.i,at:78})
  Object.assign(other,{i:at(b,9,6).i,at:90})
  b.cur=u.uid;b.time=0;b.events=[]
  if(name==='Splash'){
   target.kind=src.kind='water'
   at(b,4,4).kind=at(b,5,4).kind='void'
  }
  await page.evaluate(async b=>{
   game.settings.reduced=false;game.settings.speed=1
   await game.start(b,{kind:'sandbox'})
   const f=game.stage
   f.view.zoom=f.pose.zoom=1.38
   f.layout()
  },b)
  await wait(()=>game.player()&&game.ready)
  await cmd('skills');await cmd('aim:'+name)
  await cell(target.i)
  await wait(i=>game.target===i,target.i)
  const p=await page.evaluate(()=>({delay:game.projection.delay,rows:game.projection.rows,confirm:document.querySelector('[data-act=confirm]').innerText,preview:document.body.innerText.includes('42 ticks')}))
  const charging=name==='Solar Beam'&&weather!=='Sun'
  assert.equal(p.delay,charging?42:0)
  assert.equal(/charge/i.test(p.confirm),charging,p.confirm)
  await page.evaluate(uid=>{
   const f=game.stage,a=f.models.get(uid)
   game.samples=[];game.watching=true
   const capture=()=>{
    if(!game.watching)return
    const q=a.root.position,r=a.show.rotation
    game.samples.push({x:q.x,y:q.y,z:q.z,body:a.show.position.y,size:a.show.scale.y,tilt:r.x,roll:r.z,visible:a.show.visible&&a.root.visible&&a.root.scale.x>.99})
    requestAnimationFrame(capture)
   }
   capture()
  },u.uid)
  await cmd('confirm')
  await wait(()=>game.b.actions>0&&!game.acting)
  const {samples,units,casts,fx}=await page.evaluate(()=>{
   game.watching=false
   const f=game.stage
   return {samples:game.samples,units:game.b.units,casts:game.b.casts,fx:f.scene.children.filter(o=>o.name.startsWith('Skill · ')).length}
  })
  assert.equal(casts.length,charging?1:0)
  assert.equal(fx,0)
  if(name==='Splash'){
   assert.equal(units[0].i,target.i)
   const start=samples[0],end=samples.at(-1),mid=samples.filter(s=>s.x>start.x+.25&&s.x<end.x-.25)
   assert.ok(mid.length>=3)
   assert.ok(samples.every(s=>s.visible))
   assert.ok(Math.max(...mid.map(s=>s.y))-start.y>1)
   assert.ok(mid.some(s=>s.roll>.09)&&mid.some(s=>s.roll<-.09))
   assert.equal(end.tilt,start.tilt)
   assert.equal(end.roll,start.roll)
   assert.equal(end.y,start.y)
   assert.equal(end.x,start.x+3)
   console.log('Magikarp crossed a two-tile gap in an arc and landed level.',mid.length,'midair frames.')
  }else if(name==='Dig'){
   const start=samples[0],end=samples.at(-1)
   const middle=samples.filter(s=>s.x>start.x+.7&&s.x<end.x-.7)
   assert.equal(units[0].i,target.i)
   assert.ok(middle.length>=2)
   assert.ok(middle.every(s=>s.body<start.body-.4&&s.size<start.size*.05))
   assert.ok(middle.every(s=>Math.abs(s.y-start.y)<.01),'Keep the HP marker above ground')
   assert.equal(end.body,start.body);assert.equal(end.size,start.size)
   assert.equal(end.x,start.x+3);assert.equal(end.y,start.y)
   console.log('Sandshrew dug beneath the board and surfaced in its full field pose.')
  }else{
   assert.equal(units[2].hp,charging?rival.hp:p.rows.find(r=>r.uid===rival.uid).hp)
   if(charging)assert.equal(casts[0].at,42)
   console.log('Solar Beam',weather,p.confirm.replaceAll('\n',' '),p.delay,'ticks to impact.')
  }
 }
},1380,860)

