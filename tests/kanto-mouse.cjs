// Touch emulation intentionally cannot trigger CSS (hover:hover).
// This desktop pass exercises a full party with a condition on every portrait.
const start=async()=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {save,verify}=await import('./kanto-path.mjs')
 const c=fieldParty(12,[25,16,7,4,16,19],7)
 c.cityStep=5
 const partners=c.order.map(i=>c.box[i])
 const marks=[{burn:1},{sleep:2},{paralysis:1},{poison:3},{poison:2,burn:1},{sleep:1}]
 partners.forEach((m,i)=>Object.assign(m,{fieldAilments:marks[i],nickname:'Scout '+(i+1)}))
 partners[5].condition=0
 verify(c)
 return save(c)
}
require('./launch.cjs')(async({page,wait,assert})=>{
 await wait(()=>game.page==='world')
 assert.ok(await page.evaluate(()=>matchMedia('(hover:hover)').matches))
 const party=page.locator('.k-world .k-party')
 assert.equal(await party.count(),1)
 assert.equal(await party.getAttribute('aria-describedby'),'party-hp party-needs')
 assert.deepEqual(await party.locator('.k-ail b').allTextContents(),['BRN','SLP','PAR','PSN','PSN','KO'])
 const over=async(owner,target,expected)=>{
  const tip=owner.locator('.k-why')
  await target.hover()
  await tip.waitFor({state:'visible'})
  assert.match(await tip.innerText(),expected)
  assert.ok(await tip.evaluate(el=>{
   const b=el.getBoundingClientRect()
   return b.top>=0&&b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1
  }))
  await page.keyboard.press('Escape')
  assert.equal(await tip.isVisible(),false)
  assert.equal(await page.evaluate(()=>game.page),'world')
  await page.mouse.move(8,innerMapY())
  await target.hover()
  await tip.waitFor({state:'visible'})
  await page.mouse.move(8,innerMapY())
  await tip.waitFor({state:'hidden'})
 }
 const innerMapY=()=>page.viewportSize().height/2
 for(const [width,height] of [[1366,768],[1024,768],[844,390]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(170)
  await over(party,party.locator('.k-partner').nth(4),/Scout 5 · Poison · 2 turns, Burn · 1 turn[\s\S]+Scout 6 · Fainted[\s\S]+Pokémon Center[\s\S]+Full Restore[\s\S]+Revive/)
  for(const key of ['menu','club:enter:gear']){
   const owner=page.locator('.k-world [data-act="'+key+'"]:visible')
   await over(owner,owner,/^1 unread Pokégear message · Open Inbox$/)
   assert.equal(await owner.getAttribute('title'),null)
  }
 }
 await party.locator('.k-partner').nth(4).click()
 await wait(()=>game.page==='team')
 assert.match(await page.locator('.k-treatment').innerText(),/Scout 5 · Poison/)
 console.log('Mouse hover, Escape, re-entry, six partners and both Inbox hints passed.')
},1366,768,null,false,start)
