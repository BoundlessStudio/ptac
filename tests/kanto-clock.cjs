// The actual sixth-Gym clock loss. Restore its result, never a hand-written
// message. Verify the fee, save and route at the same points a player sees.
require('./kanto-story-driver.cjs')(async({page,assert,put,read,hit,at,view,resize,devices,reload,state})=>{
 const {sixthBadgeClock}=await import('./clock-route.mjs')
 const {loss}=sixthBadgeClock()
 const status=async()=>{
  const c=await state()
  assert.equal(c.place,'cerulean')
  assert.equal(c.coins,loss.c.coins)
  assert.equal(c.losses,loss.c.losses)
  assert.equal(c.day,19)
  assert.deepEqual(c.badges,[5,0,3,2,6])
 }
 for(const size of devices){
  await resize(size)
  await put(loss.c,loss.b,loss.ctx)
  const message=await read('result')
  if(size[0]===1366)console.log(message)
  assert.equal(message.match(/The battle ended after 48 rounds/g)?.length,1)
  assert.match(message,/returned to Cerulean City the next morning/)
  assert.match(message,/lost 291 ₽/)
  assert.match(message,/Return to Center/i)
  assert.doesNotMatch(message,/All your Pokémon fainted|night fell/i)
  await status()
  await view('misty-clock')
  await reload('result')
  await status()
  assert.match(await read('result'),/lost 291 ₽/)
  await hit('world')
  await at('world')
  await status()
  await view('misty-return')
  console.log(size.join('×'),'clock loss, result, reload, single fee and return passed.')
 }
})
