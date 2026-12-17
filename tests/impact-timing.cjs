// Run the actual lesson at a controlled frame rate. Record when the
// permanent garden changes, and when a distant hit is announced.
require('./launch.cjs')(async({page,ready,assert})=>{
 const start=Date.parse('2026-12-14T14:00:00Z')
 await page.clock.install({time:new Date(start)})
 await page.reload();await ready()
 await page.clock.pauseAt(new Date(start+30000))
 const {customBattle,riverSetup}=await import('../src/challenges.js')
 await page.evaluate(async b=>{
  await game.start(b,{kind:'sandbox'})
  const f=game.stage
  const play=f.castFX.bind(f),fly=f.flyText.bind(f)
  f.castFX=(ev,len)=>{
   game.motion={start:performance.now(),len,hits:[],name:ev.name}
   return play(ev,len)
  }
  f.flyText=(i,text,kind,n)=>{
   const m=game.motion
   if(m&&kind==='damage')m.hits.push({i,t:(performance.now()-m.start)/m.len})
   return fly(i,text,kind,n)
  }
 },customBattle(riverSetup()))
 for(let i=0;i<5;i++){
  await page.evaluate(async()=>{
   game.motion=null
   await game.dispatch('lessonAim')
   game.slices=[]
   const f=game.stage,first=f.garden
   const read=()=>{
    const m=game.motion
    if(m){
     const wall=f.garden.blockers.find(o=>o.t.i===39)
     game.slices.push({t:(performance.now()-m.start)/m.len,changed:f.garden!==first,h:wall?.obj.scale.y,
      burned:!!f.garden.group.getObjectByName('Grass fire')})
    }
    if(game.acting)requestAnimationFrame(read)
   }
   game.pendingLesson=game.dispatch('confirm');requestAnimationFrame(read)
  })
  await page.clock.runFor(2700)
  const {motion,slices}=await page.evaluate(async()=>{await game.pendingLesson;return {motion:game.motion,slices:game.slices}})
  const change=slices.find(s=>s.changed)?.t
  const moving=slices.filter(s=>s.h>.005&&s.h<.995)
  if(!i)assert.ok(change>.5&&change<.65,'Surf flooding')
  if(i===1)assert.ok(motion.hits.length===2&&motion.hits.every(h=>h.t>=.52&&h.t<.62),'electricity over water')
  if(i===3)assert.ok(moving.length>5&&moving[0].h<moving.at(-1).h&&slices.at(-1).h===1,'vine growth')
  if(i===4)assert.ok(moving.length>4&&moving[0].h>moving.at(-1).h&&change<.72&&slices.at(-1).burned,'burning cover')
  console.log(motion.name,'hits',motion.hits,'change',change,'wall in motion',moving.length)
 }
},1320,810)
