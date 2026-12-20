// Chrome integration only. The state and dialogue inventory lives in
// kanto-moment.test.js. Check the handoffs the DOM and app state control.
require('./kanto-story-driver.cjs')(async ui=>{
 const {assert,put,wait,hit,at,view,page,tap,read,resize,book}=ui
 if(process.env.SITE_URL){
  const {readFileSync}=require('node:fs'),{resolve}=require('node:path'),{createHash}=require('node:crypto')
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
  const file=resolve(__dirname,'../.work/kanto/candidate/dist/assets/game.js')
  const expected=hash(readFileSync(file))
  const src=await page.locator('script[src*="assets/game.js"]').first().evaluate(el=>el.src)
  assert.equal(new URL(src).origin,new URL(process.env.SITE_URL).origin)
  assert.equal(new URL(src).searchParams.get('v'),expected.slice(0,16))
  const actual=await page.evaluate(async url=>{
   const response=await fetch(url,{cache:'force-cache'})
   const data=await response.arrayBuffer()
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(v=>v.toString(16).padStart(2,'0')).join('')
  },src)
  assert.equal(actual,expected)
  console.log('Chrome fetched the matching public script',src)
 }
 const {journeySnapshots}=await import('./quest-snapshots.mjs')
 const {encounter}=await import('../src/campaign.js')
 const {wait:endTurn}=await import('../src/combat.js')
 const {bookKey,newBook}=await import('../src/community/records.js')
 const {requestJob,reply}=await import('../src/community/contacts.js')
 const rows=journeySnapshots()
 const load=async(key,freed=false)=>{
  const row=rows.find(v=>v.key===key),c=row.here,ctx={...row.ctx,read:true}
  const b=encounter(c,ctx)
  if(freed){
   const u=b.units[0]
   u.i=b.goal;b.cur=u.uid
   assert.ok(endTurn(b))
   assert.ok(b.rescue.uid)
  }
  // Resume on the player's turn. The opposing AI is not part of this check.
  const partner=b.units.find(u=>!u.side&&u.hp&&!u.reserve&&!u.npc&&!u.escort)
  partner.at=b.time;b.cur=partner.uid;b.events=[]
  await put(c,b,ctx)
  await wait(()=>game.ready&&game.player()&&!game.page&&!game.acting)
  await hit('menu');await at('menu')
  return {c,b,ctx}
 }
 const call=async id=>{
  await hit('club:enter:gear');await at('club-gear')
  await hit('club:gear:people');await hit('club:call:'+id)
  await at('club-call')
  assert.equal(await page.locator('[data-act^="club:requests:"],[data-act^="club:locate:"],[data-act^="club:msg:"]:visible').count(),0)
 }
 const ask=async question=>{
  const d=page.locator('.cl-questions details').filter({hasText:question}).first()
  await tap(d.locator('summary'))
  const p=d.locator('p')
  await p.waitFor({state:'visible'})
  await p.scrollIntoViewIfNeeded()
  return p.innerText()
 }
 await resize([1366,768])
 await load('duel');await call(1)
 assert.match(await ask('What’s your plan?'),/Pikachu’s Iron Tail.*Eevee use Tackle/)
 assert.doesNotMatch(await read('club-call'),/Bring .*practice field|try a friendly battle/i)
 await view('rival-field')
 await load('gym6');await call(10)
 assert.match(await ask('Is it the weather?'),/Sun makes Fire/)
 assert.doesNotMatch(await read('club-call'),/Come to Cinnabar/)
 await view('blaine-field',{capture:false})
 const c=rows.find(v=>v.key==='fossils').remote
 const mail=newBook(),offer=requestJob(c,mail,3,'fossils'),letter=mail.messages[offer.index]
 assert.ok(reply(c,mail,letter.key,true))
 await page.evaluate(([key,b])=>localStorage.setItem(key,JSON.stringify(b)),[bookKey(c),mail])
 await load('fossils')
 await call(3)
 assert.match(await ask('What’s happening'),/free Clefairy/)
 const history=await book()
 const initial=history.messages.find(m=>m.id===3&&m.outgoing)
 assert.ok(initial)
 await resize([390,844])
 await load('fossils',true);await call(3)
 const tip=await ask('What’s happening')
 assert.match(tip,/Protect Clefairy until it reaches the blue flag/)
 assert.doesNotMatch(await read('club-call'),/free Clefairy|scratching/i)
 assert.deepEqual((await book()).messages.find(m=>m.key===initial.key),initial)
 await view('jenny-handoff')
 await load('fossils',true)
 await hit('club:enter:gear');await at('club-gear')
 await hit('club:gear:history');await hit('club:msg:'+offer.index)
 assert.match(await read('club-msg'),/original invitation/i)
 assert.match(await page.locator('[data-live-goal]').innerText(),/Protect Clefairy/)
 assert.equal((await book()).messages[offer.index].text,letter.text)
 await view('original-mail',{capture:false})
 await resize([844,390])
 await load('fossils',true)
 await hit('journal');await at('journal')
 assert.match(await page.locator('[data-live-goal]').innerText(),/Protect Clefairy/)
 await hit('mission:fossils')
 const task=await read('mission')
 assert.match(task,/blue flag.*gold route.*35%/s)
 assert.doesNotMatch(task,/free Clefairy|marked Poké Ball/i)
 await view('journal-handoff')
 await hit('close')
 await wait(()=>game.player()&&!game.page)
 await load('fossils',true);await hit('oak')
 assert.match(await read('oak'),/Protect Clefairy/)
 await view('oak-handoff',{capture:false})
 console.log('Chrome',page.context().browser().version(),'· rival and Blaine in battle, two rescue stages, original letter, Journal and Oak')
})
