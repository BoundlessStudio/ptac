// The six-species bridge check from the design brief. Keep the grid, HUD,
// markers, shadows and occlusion active while rotating through the shots.
const fs=require('node:fs')
const out='.work/combat/skill-staging'
fs.mkdirSync(out,{recursive:true})
require('./launch.cjs')(async({page,ready,assert})=>{
 const {battle,area}=await import('../src/combat.js')
 const {species}=await import('../src/roster.js')
 const {moves}=await import('../src/rules.js')
 const {choreography}=await import('../src/skill-style.js')
 const board=battle({map:0,team:[25,6,9],enemy:[143,94,95],level:30,manual:true,wild:false})
 const poses=[48,26,37,51,62,29]
 board.units.forEach((v,j)=>{v.i=poses[j];v.dir=j<3?0:2})
 board.cur=board.units[0].uid
 const cases=[
  ['Thunderbolt',25,51,'Clear',false,.40,.53,.401],
  ['Flamethrower',6,29,'Sun',false,-.31,.47,.39],
  ['Hydro Pump',9,40,'Rain',false,.53,.44,.368],
  ['Hyper Beam',143,48,'Clear',true,3.26,.47,.456],
  ['Shadow Ball',94,48,'Snow',true,2.69,.72,.311],
  ['Rock Slide',95,37,'Sandstorm',false,1.55,.52,.428],
  ['Surf',9,40,'Rain',true,-.43,.82,.508]
 ]
 const now=Date.parse('2026-12-15T11:30:00Z')
 await page.clock.install({time:new Date(now)});await page.reload();await ready()
 await page.clock.pauseAt(new Date(now+30000))
 await page.evaluate(async board=>{
  game.settings.reduced=false;game.settings.speed=1;game.settings.grid=true
  await game.start(board,{kind:'sandbox'})
  game.acting=true;game.mode='none';game.redraw()
  const f=game.stage
  f.cells('acting')
  game.staged={hp:game.b.units.map(v=>v.hp),poses:[...f.models.values()].map(a=>a.root.position.clone())}
 },board)
 for(const [name,id,to,weather,night,angle,pitch,phase] of cases){
  assert.ok(species[id].learn.includes(name))
  const a=board.units.find(u=>u.id===id),m=moves[name]
  const ev={type:'cast',name,uid:a.uid,i:a.i,to,element:m.type,cells:area(board,a,m,board.tiles[to]).map(t=>t.i)}
  const {duration}=choreography(ev)
  await page.evaluate(({ev,weather,night,angle,pitch})=>{
   const f=game.stage
   Object.assign(f.b,{weather,night});f.climate()
   for(const p of [f.pose,f.view])Object.assign(p,{zoom:1.23,angle,pitch,x:0,y:0})
   f.layout();f.cells('acting')
   game.staged.grid=f.layer.children.map(t=>t.id)
   game.staged.pending=f.animate([ev],e=>game.toast(f.models.get(e.uid).u.name+' · '+e.name,850,true))
  },{ev,angle,pitch,weather,night})
  const at=Math.round(176+phase*duration)
  await page.clock.runFor(at)
  const metrics=await page.evaluate(name=>{
   const f=game.stage,group=f.scene.getObjectByName('Skill · '+name)
   const units=Array.from(f.models.values())
   return {visible:!!group?.visible&&group.children.some(o=>o.visible),
    grid:game.staged.grid.length>60&&f.layer.children.every((o,i)=>o.id===game.staged.grid[i]),
    labels:units.filter(a=>a.hp.isConnected&&a.hp.querySelector('.health')?.getBoundingClientRect().width>0).length,
    lit:Number.isFinite(f.skillLight.intensity)&&f.skillLight.intensity>=0,
    board:units.every((a,i)=>a.root.position.distanceTo(game.staged.poses[i])<.0001),
    hp:f.b.units.map(v=>v.hp)}
  },name)
  assert.equal(metrics.visible,true,name);assert.equal(metrics.labels,6,name)
  assert.ok(metrics.grid&&metrics.board&&metrics.lit,name)
  assert.deepEqual(metrics.hp,board.units.map(v=>v.hp))
  await page.screenshot({path:out+'/'+name+'.png'})
  await page.clock.runFor(duration+530-at)
  assert.ok(await page.evaluate(async()=>{
   await game.staged.pending
   const f=game.stage
   return !f.skillLight.intensity&&!f.scene.children.some(g=>g.name.startsWith('Skill · '))
  }),name)
  console.log(name,weather,night?'night':'day','six labels, grid and positions intact')
 }
},1366,768)

