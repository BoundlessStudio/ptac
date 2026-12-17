// Record from an earned Chapter 32 save. The first two turns show the
// attack previews. The remaining turns use the game's Auto battle button.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
module.exports=async({page,shot,click,until,frame,mark,status})=>{
 const file='.work/anthem/chapter-32.json'
 if(!fs.existsSync(file))execFileSync(process.execPath,['tests/campaign.mjs','Commons','--encore'],{windowsHide:true})
 const advance=async ready=>{
  for(let i=0;i<150;i++){
   await page.clock.runFor(60)
   if(await page.evaluate(ready))return
  }
  throw Error('Could not load the campaign')
 }
 await advance(()=>game.page==='title'&&!game.entering)
 await page.evaluate(save=>{
  game.settings.speed=.7
  game.settings.effects=.25
  game.settings.music=.46
  game.enterGame(save,1)
 },JSON.parse(fs.readFileSync(file)))
 await advance(()=>!game.entering&&game.ready&&game.mode==='move')
 await page.clock.runFor(650)
 await page.evaluate(async()=>{
  window.startTake()
  game.dispatch('audio')
  const f=game.stage
  await game.audio.player.ready
  const cue=game.audio.player.zero
  window.cinematography=()=>{
   const t=game.audio.ctx.currentTime-cue
   const ease=(at,duration)=>{
    const x=Math.min(1,Math.max(0,(t-at)/duration))
    return x*x*(3-2*x)
   }
   const intro=ease(0,4.8)
   const pursuit=ease(15.1,8.1)
   const zoom=ease(29,6.1)
   const lift=ease(36,9.7)
   const end=ease(49,12)
   const pose={angle:-.21+.72*intro+.65*pursuit-.87*lift+.355*end,
    zoom:1.16-.16*intro+.069*pursuit+.13*zoom-.18*end,
    pitch:.475+.112*intro+.087*pursuit-.14*zoom+.071*end}
   Object.assign(f.view,pose)
   Object.assign(f.pose,pose)
   f.layout()
  }
  window.cinematography()
 })
 mark('One Last Throw')
 await shot(132)
 const target=async i=>{
  await page.evaluate(idx=>{game.tileClick(game.b.tiles[idx])},i)
  await frame()
 }
 const hero=async(i,skill,aim)=>{
  mark(skill+' approach')
  await target(i)
  await until(s=>!s.acting&&s.mode==='skills',100)
  await shot(25)
  await click('aim:'+skill)
  await shot(11)
  await target(aim)
  await shot(79)
  mark(skill)
  await click('confirm')
  await until(s=>!s.acting,165)
 }
 await hero(17,'Thunderbolt',51)
 await shot(33)
 await hero(50,'Flamethrower',53)
 await click('auto')
 await until(s=>s.phase===2,520)
 mark('Worldheart II')
 await until(s=>s.track==='encore',520)
 mark('Worldheart III')
 const next=status().zero
 await until(s=>s.seconds>=next+1.6,100)
 mark('Worldheart Ascending')
 await until(s=>s.track==='victory',1300)
 mark('Victory')
 assert.equal(status().end,'win')
 await shot(98)
}

