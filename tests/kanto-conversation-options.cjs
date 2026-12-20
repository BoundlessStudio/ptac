// Open every distinct contact answer found by the dialogue sweep in the
// real UI. This includes the early exchanges available via the battle menu.
const fs=require('node:fs')
const path=require('node:path')
const out='.work/kanto/contact-options'
fs.mkdirSync(out,{recursive:true})
require('./kanto-story-driver.cjs')(async({page,assert,hit,put,at,wait,action,book,resize})=>{
 const {optionCases}=await import('./kanto-conversation-options.mjs')
 const {bookKey}=await import('../src/community/records.js')
 const {assertKanto}=await import('./kanto-text.mjs')
 const {landmarks}=await import('../src/kanto/atlas.js')
 const {lessons,calls,invites,referrals,coverage}=optionCases()
 const key=process.argv.find(s=>s.startsWith('--part='))?.slice(7)
 const start=+(process.argv.find(s=>s.startsWith('--from='))?.slice(7)||0)
 const stop=+(process.argv.find(s=>s.startsWith('--to='))?.slice(5)||10000)
 const items=new Set(),senders=new Set(),records=[]
 const prefix=s=>'club:'+s
 const shown=async s=>await action(prefix(s)).count()>0
 const choose=s=>hit(prefix(s))
 const normal=t=>t.replace(/\s+/g,' ').trim()
 const expectNoRouteChange=async before=>assert.deepEqual(await page.evaluate(()=>[game.c.focus??null,game.c.destination??null]),before)
 const enter=async r=>{
  // This runs in a fresh Playwright context. Reset only the fixture's
  // Pokégear history so letters cannot leak across journey branches.
  await page.evaluate(k=>localStorage.removeItem(k),bookKey(r.c))
  const c=structuredClone(r.c)
  if(!r.b)c.cityStep=5
  await put(c,r.b,r.ctx)
  if(r.b){
   await wait(()=>game.ready&&game.player()&&!game.page&&!game.acting)
   await hit('menu')
   await at('menu')
  }
  await choose('enter:gear')
  await at('club-gear')
  await choose('gear:people')
  await choose('call:'+r.id)
  await at('club-call')
  return [c.focus??null,c.destination??null]
 }
 const checkOpen=async r=>{
  const before=await enter(r)
  const details=page.locator('.cl-questions details')
  const texts=await details.locator('summary').allTextContents()
  for(const [q,a] of r.check){
   const index=texts.findIndex(x=>normal(x)===q)
   assert.ok(index>=0,JSON.stringify([r.path,r.id,q,texts]))
   const d=details.nth(index),summary=d.locator('summary')
   await summary.focus()
   await page.keyboard.press('Enter')
   const answer=d.locator('p')
   await answer.waitFor({state:'visible',timeout:3000})
   assert.equal(normal(await answer.innerText()),normal(a),r.path+' · '+q)
   assertKanto(a,r.path)
   if(r.b&&r.id===1&&r.ctx.main===0){
    const [lead,rival]=[0,1].map(side=>r.b.units.find(u=>u.side===side))
    const text=await page.locator('.cl-questions').innerText()
    assert.doesNotMatch(text,/Bring .*practice field|Want to try a friendly battle/)
    if(q==='What’s your plan?'){
     assert.ok(a.includes(lead.name+'’s '+lead.moves[0]))
     assert.ok(a.includes(rival.name+' use '+rival.moves[0]))
    }
   }
   const row=JSON.stringify([r.id,q,a])
   assert.ok(!items.has(row))
   items.add(row)
   assert.ok(await answer.evaluate(p=>p.scrollWidth<=p.clientWidth+1&&p.clientHeight>0))
   if(!senders.has(r.id)){
    await summary.scrollIntoViewIfNeeded()
    await page.screenshot({path:path.join(out,'person-'+r.id+'.png'),animations:'disabled'})
    senders.add(r.id)
   }
   await page.keyboard.press('Enter')
   await answer.waitFor({state:'hidden',timeout:3000})
  }
  await expectNoRouteChange(before)
  const log=(await book()).messages.filter(m=>m.outgoing&&m.id===r.id).at(-1)
  assert.ok(r.check.every(([q,a])=>log.questions.some(([k,v])=>k===q&&v===a)),r.path)
 }
 const checkLetter=async (r,referral)=>{
  const before=await enter(r),q=r.q
  const request='requests:'+r.id
  if(await shown(request)){
   await choose(request)
   await at('club-requests')
   await choose('askJob:'+r.id+':'+q.key)
  }else{
   const link=page.locator('.cl-panel [data-act^="club:msg:"], #modal [data-act^="club:msg:"]').filter({hasText:'View invitation'}).first()
   assert.ok(await link.isVisible(),r.path+' · '+q.key)
   await link.focus()
   await page.keyboard.press('Enter')
  }
  if(referral){
   await at('club-referral')
   await expectNoRouteChange(before)
   const button='followJob:'+r.id+':'+q.key
   if(await shown(button))await choose(button)
  }else{
   await at('club-msg')
   const i=(await book()).messages.findIndex(m=>!m.outgoing&&m.mission===q.key)
   assert.ok(i>=0)
   const objective=page.locator('.cl-questions summary').filter({hasText:'What’s the objective?'})
   await objective.focus()
   await page.keyboard.press('Enter')
   const msg=normal(await page.locator('#modal').innerText())
   assert.ok(msg.includes(landmarks[q.place].name),r.path+' · '+q.key+' · '+msg)
   assertKanto(msg,q.key)
   await choose('call:'+r.owner)
   await at('club-call')
   assert.ok(await shown('msg:'+i),q.key+' callback')
   await choose('msg:'+i)
   await at('club-msg')
   await choose('reply:'+i)
   await expectNoRouteChange(before)
   assert.ok(await shown('accept:'+i))
   await choose('accept:'+i)
   assert.ok(!await shown('accept:'+i))
   const m=(await book()).messages[i]
   assert.ok(m.accepted&&m.thanked&&m.read&&m.mission===q.key&&m.id===r.owner,q.key)
   assert.match(await page.locator('.cl-confirmation').innerText(),/Tracking in your Journal/)
  }
  await expectNoRouteChange([q.key,null])
  records.push([q.key,r.id,r.owner,referral])
 }
 await resize([1366,768])
 for(const [part,rows] of Object.entries({lessons,calls,invites,referrals})){
  if(key&&key!==part)continue
  console.log('Starting',part,rows.length)
  for(let i=start;i<Math.min(stop,rows.length);i++){
   const r=rows[i]
   try{
    if(r.check)await checkOpen(r)
    else await checkLetter(r,part==='referrals')
   }catch(e){console.error(part,i,r.id,r.q?.key,r.path,await page.evaluate(()=>game.page));throw e}
   if((i+1)%25===0)console.log(part,i+1,'questions',items.size,'missions',records.length)
  }
  console.log('Complete',part,'questions',items.size,'missions',records.length)
 }
 if(!key&&!start&&stop===10000){
  assert.equal(items.size,coverage.pairs)
  assert.equal(senders.size,coverage.contacts)
  assert.equal(records.length,coverage.senderVariants+coverage.referrals)
 }
 const result={version:page.context().browser().version(),...coverage,opened:items.size,answers:Array.from(items,JSON.parse),records}
 fs.writeFileSync(path.join(out,[key||'all',start,stop].join('-')+'.json'),JSON.stringify(result,null,2))
})
