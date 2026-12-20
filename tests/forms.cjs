require('./launch.cjs')(async({page,cmd,wait,snap,ready,assert})=>{
 const requests=[]
 page.on('request',r=>{if(/\/models\/|forms\.webp/.test(r.url()))requests.push(r.url().split('/').at(-1))})
 const change=(name,value)=>page.locator('[data-opt="'+name+'"]').selectOption(String(value))
 const locked=async()=>{
  assert.equal(await page.locator('[data-opt=dexForm],[data-act=tryForm],[data-opt=member-form],.face.alternate').count(),0)
 }
 await cmd('menu');await cmd('dex')
 assert.doesNotMatch(await page.locator('#modal').innerText(),/More forms/)
 for(const id of [6,25,150]){
  await cmd('entry:'+id);await wait(id=>game.previewId===id&&game.viewer.actor,id)
  await locked();assert.equal(await page.locator('.variant-lock').count(),1)
  await cmd('dex')
 }
 await cmd('menu');await cmd('modes');await cmd('gameMode:sandbox')
 await cmd('customize:0:1');await locked();await cmd('setup')
 await cmd('customize:0:2');await change('member-luminous',1);await cmd('setup')
 await cmd('launchCustom');await ready()
 const snapshot=()=>page.evaluate(()=>game.b.units.slice(0,4).map(v=>[v.id,v.form||null,game.stage.models.get(v.uid).model,!!v.luminous]))
 const expected=[[9,null,9,false],[25,null,25,false],[131,null,131,true],[6,null,6,false]]
 assert.deepEqual(await snapshot(),expected)
 // Kanto rejects a backup that requests locked variant models. An
 // unsuccessful import must leave the active save completely untouched.
 const data=await page.evaluate(()=>JSON.stringify(game.snapshot()))
 const modified=JSON.parse(data)
 for(const [i,k] of [[1,2511],[3,651]]){
  const mon=modified.b.units[i]
  mon.form=k;mon.luminous=false
  modified.ctx.rules.custom['0-'+i]={...mon}
 }
 await cmd('menu');await cmd('saveMenu')
 await page.locator('#restore').setInputFiles({name:'variants.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(modified))})
 await wait(()=>document.querySelector('#toast')?.innerText.includes('cannot be imported'))
 assert.deepEqual(await snapshot(),expected)
 await page.reload();await ready();await locked()
 assert.deepEqual(await snapshot(),expected)
 assert.equal(await page.evaluate(()=>game.ctx.rules.custom['0-1']?.form),undefined)
 await cmd('inspect:2');assert.doesNotMatch(await page.locator('#modal').innerText(),/Original cap|Cosmetic/)
 await cmd('close')
 await cmd('menu');await cmd('dex');await cmd('entry:6');await wait(()=>game.previewId===6&&game.viewer.actor)
 await locked()
 await cmd('dex');await cmd('menu');await cmd('close')
 assert.deepEqual(await snapshot(),expected)
 await cmd('menu');await cmd('retire');await cmd('leave');await ready()
 assert.equal(await page.evaluate(()=>game.b.units[0].form),undefined)
 assert.ok(requests.length&&requests.every(n=>parseInt(n)>=1&&parseInt(n)<=151),requests.join(' '))
 console.log('Variant lock passed in Pokédex, Sandbox and blocked variant import. Standard meshes only.')
})

