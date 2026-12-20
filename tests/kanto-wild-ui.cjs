// Generate labels by executing the rules. Check an authentic Route 1
// turn, then play the other event variants on the same rendered field.
const fs=require('node:fs')
const dir='.work/kanto/signals'
fs.mkdirSync(dir,{recursive:true})
const scenario=async()=>{
 const {fresh,save,clear}=await import('./kanto-path.mjs')
 const {encounter}=await import('../src/campaign.js')
 const c=fresh(25,43)
 clear(c,'duel')
 const ctx={main:1,read:true}
 return save(c,encounter(c,ctx),ctx)
}
async function events(){
 const {field}=await import('./combat-fixture.mjs')
 const {wait}=await import('../src/combat.js')
 return ['guard','defend','protect','retreat','recover'].map(intent=>{
  const {b,v,w}=field({team:[25],enemy:[9,83],wild:true})
  b.mode='Expedition';b.cur=v.uid;v.wild=true;v.energy=0
  wait(b,intent!=='recover',2,{intent,ward:w.uid})
  return b.events.find(e=>e.type==='instinct')
 })
}
const init=page=>page.addInitScript(()=>{
 localStorage.setItem('pwt-options',JSON.stringify({quality:'Balanced',speed:1,reduced:false,sound:false}))
 window.signals=[]
 new MutationObserver(records=>{
  for(const r of records)for(const node of r.addedNodes){
   if(!node.matches?.('.wild-action'))continue
   const rect=node.getBoundingClientRect(),css=getComputedStyle(node)
   window.signals.push({text:node.innerText,icon:!!node.querySelector('svg'),motion:css.animationName,font:parseFloat(css.fontSize),duration:parseFloat(css.animationDuration),
    left:rect.left,top:rect.top,bottom:rect.bottom,right:rect.right,visible:css.visibility==='visible'&&rect.height>0,
    width:innerWidth,height:innerHeight,blocking:css.pointerEvents!=='none'})
  }
 }).observe(document,{subtree:true,childList:true})
})
require('./launch.cjs')(async({page,wait,assert})=>{
 await wait(()=>game.player()&&!game.acting&&!game.page,null,45000)
 assert.equal(await page.evaluate(()=>game.b.tutorial),'catch')
 if(!await page.evaluate(()=>signals.length)){
  // End a turn voluntarily. The next action comes from the real scheduler.
  const btn=page.locator('[data-act="wait"]:visible').last()
  if(await btn.count())await btn.tap()
  else await page.evaluate(()=>game.dispatch('wait'))
  await wait(()=>signals.length>0,null,28000)
 }
 await wait(()=>game.player()&&!game.acting&&!game.page,null,32000)
 const natural=await page.evaluate(()=>signals.find(s=>s.text.includes('Eating a berry')))
 assert.ok(natural?.visible&&natural.icon,JSON.stringify(natural))
 console.log('Scheduled berry cue',natural.text)
 const real=await events()
 assert.deepEqual(real.map(x=>x.text),['Guard','Defending home · Guard','Covering Farfetch’d · Guard','Retreat · Guard','+2 EP'])
 for(const [width,height,reduced,speed] of [[1440,900,false,1],[390,844,true,2.5],[844,390,false,2.5],[320,568,true,1],[568,320,false,1]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(450)
  const cues=await page.evaluate(async({real,reduced,speed})=>{
   const {stage,b}=game
   const wild=b.units.find(u=>u.wild)
   stage.settings.reduced=reduced;stage.settings.speed=speed
   const point=stage.point(b.tiles[wild.i],.3)
   if(point.x<8||point.x>innerWidth-8||point.y<0||point.y>innerHeight)throw Error('Target outside phone camera '+innerWidth+' '+JSON.stringify(point))
   window.signals=[]
   for(const e of [...real,{type:'forage'}]){
    for(const label of document.querySelectorAll('.wild-action'))label.remove()
    await stage.animate([{...e,i:wild.i,uid:wild.uid}])
   }
   for(const u of b.units){
    const pos=stage.point(b.tiles[u.i],.28)
    if(pos.x<8||pos.x>innerWidth-8||pos.y<0||pos.y>innerHeight)throw Error('Offscreen '+u.name+' at '+innerWidth)
   }
   return signals
  },{real,reduced,speed})
  assert.equal(cues.length,6)
  for(const tag of cues){
   const desc=JSON.stringify(tag)
   assert.ok(tag.visible&&!tag.blocking&&tag.icon&&tag.font>=12,desc)
   assert.ok(tag.left>=0&&tag.top>=0&&tag.bottom<=height&&tag.right<=width,desc)
   assert.equal(tag.motion,reduced?'none':'wild-action')
   if(!reduced)assert.ok(Math.abs(tag.duration-(speed===1?1.15:.65))<.01,desc)
  }
  await page.screenshot({path:dir+'/'+width+'-berry.png'})
  await page.evaluate(async e=>{
   const v=game.b.units.find(u=>u.wild)
   for(const label of document.querySelectorAll('.wild-action'))label.remove()
   await game.stage.animate([{...e,i:v.i,uid:v.uid}])
  },real[2])
  await page.screenshot({path:dir+'/'+width+'-protect.png'})
  console.log(width,height,'6 labels',speed+'x',reduced?'reduced':'animated')
 }
},390,844,init,true,scenario)
