// A cleared route should not suddenly be blocked again when reading the
// battlefield objective. A short card should use its own deadline everywhere.
require('./kanto-story-driver.cjs')(async({page,hit,wait,read,put,seed,visit,clear,assert,resize,view})=>{
 const {eight}=await import('./kanto-path.mjs')
 const {prepareExpedition,revealExpedition,expedition,encounter}=await import('../src/campaign.js')
 const {loaners,resetGoal,rental}=await import('../src/community/design.js')
 const {challengeTemplate}=await import('./community-fixture.mjs')
 const {buildMatch,executeCommand,publishable}=await import('../src/community/match.js')
 const {prefix}=await import('../src/community/codec.js')
 const c=eight(seed(),{check:false,group:'League'})
 clear(c,'flute',{check:false})
 visit(c,'r12')
 revealExpedition(c,prepareExpedition(c))
 const ctx={expedition:expedition(c)}
 const battle=encounter(c,ctx)
 const layouts=[[1366,768],[390,844],[844,390],[320,568]]
 await put(c,battle,ctx)
 await wait(()=>game.ready&&!game.acting&&!game.page&&game.player())
 await hit('objective')
 assert.match(await read('mission'),/pier is clear.*Lavender Town/)
 for(const size of layouts){
  await resize(size)
  const message=await read('mission')
  assert.doesNotMatch(message,/sleeping Snorlax/)
  assert.match(message,/of 48/)
  await view('words-pier')
 }
 await hit('close')
 const card=challengeTemplate()
 Object.assign(card,{format:'Scenario',objective:'escape',limit:2,levels:'Original',allies:loaners([150,143,149]),team:[rental(129,1)]})
 resetGoal(card)
 const b=buildMatch(card),tape=[]
 while(!b.end&&tape.length<600)tape.push(...executeCommand(b,[0]))
 assert.equal(b.end,'win')
 const link=page.url().split('#')[0]+'?invitation#c='+publishable(card,tape).slice(prefix.length)
 const backup=await page.evaluate(()=>localStorage.getItem('ptac-kanto-3-1'))
 await page.goto(link)
 await page.locator('[data-act="club:start"]').waitFor({state:'visible',timeout:45000})
 for(const size of layouts){
  await resize(size)
  const text=await page.locator('.cl-panel').innerText()
  assert.match(text,/Reach the exit by round 2/)
  assert.match(text,/by the end of round 2/)
  assert.doesNotMatch(text,/round (five|[56])/i)
  await page.locator('.cl-caption').filter({hasText:'Reach the exit'}).scrollIntoViewIfNeeded()
  await view('words-escape')
 }
 await hit('club:start')
 // A shared link boots outside #test, just like a recipient opening it.
 const objective=page.locator('[data-act="objective"]:visible').last()
 await objective.waitFor({timeout:30000})
 await objective.tap()
 await page.locator('#modal').getByText(/exit flag by the end of round 2/).first().waitFor()
 for(const size of layouts){
  await resize(size)
  const text=await page.locator('#modal').innerText()
  assert.match(text,/exit flag by the end of round 2/)
  assert.match(text,/Round 1 of 2/)
  assert.doesNotMatch(text,/round (five|[56])/i)
  await view('words-escape-goal')
 }
 assert.equal(await page.evaluate(()=>localStorage.getItem('ptac-kanto-3-1')),backup)
 console.log('Route 12 after Snorlax, playable two-round card, accurate closing time before and during battle. Four layouts, no changed party save.')
})
