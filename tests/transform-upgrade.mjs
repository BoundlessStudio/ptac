import assert from 'node:assert/strict'
import {newCampaign} from '../src/campaign.js'
import {createMon} from '../src/roster.js'
import {validSave} from '../src/saves.js'
import {field} from './combat-fixture.mjs'

// Commit an old, timed copy using the previous build's own buttons and
// storage. Resume that exact slot on the candidate, then use the new move.
export async function checkTransformUpgrade({page,wait,cmd,loadVersion}){
 await loadVersion(true)
 const c=newCampaign(193)
 c.order=[0,1,2];c.caught=[132,151,7];c.seen=c.caught.slice()
 c.box=c.caught.map(id=>createMon(id,30))
 const owner=c.box[0]
 owner.nickname='Jelly'
 owner.moves=['Transform','Vault','Fortify','Transpose']
 const {b,u,g,v}=field({team:c.box,enemy:[6],fieldLimit:2,level:30})
 u.passive='Adapt'
 g.at=415;v.at=425;v.i=50
 await page.evaluate(async d=>{
  game.settings.reduced=true;game.settings.speed=2.5
  await game.load(d)
 },{version:2,c,b,ctx:{main:0,read:true},home:false})
 const idle=()=>wait(()=>game.ready&&game.player()&&!game.acting&&!game.page)
 const slot=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pwt-story-v2-1')))
 await idle()
 await cmd('skills');await cmd('aim:Transform');await cmd('aimAt:'+v.uid);await cmd('confirm')
 await wait(()=>game.b.actions===1&&!game.acting)
 const old=await slot()
 const before=old.b.units[0]
 assert.deepEqual(before.moves,v.moves)
 assert.deepEqual(before.original.moves,owner.moves)
 assert.equal(before.copy,2)
 assert.equal(before.transformed,undefined)
 await loadVersion(false)
 const current=()=>page.evaluate(()=>JSON.parse(JSON.stringify(game.snapshot())))
 const resumed=await current()
 assert.ok(validSave(resumed))
 assert.deepEqual(resumed.c.box[0],{...old.c.box[0],moves:['Transform']})
 assert.deepEqual(resumed.c.box[1],old.c.box[1])
 assert.equal(resumed.b.units[0].hp,before.hp)
 assert.equal(resumed.b.units[0].energy,before.energy)
 assert.equal(resumed.b.units[0].copy,2)
 assert.deepEqual(resumed.b.units[0].moves,v.moves)
 for(const copy of [1,0]){
  await cmd('wait');await idle()
  const after=await current()
  assert.ok(validSave(after))
  assert.equal(after.b.units[0].copy||0,copy)
  assert.deepEqual(after.b.units[0].moves,copy?v.moves:['Transform'])
 }
 await cmd('skills');await cmd('aim:Transform');await cmd('aimAt:'+g.uid);await cmd('confirm')
 await wait(()=>game.b.actions===4&&!game.acting)
 const updated=await slot()
 assert.ok(validSave(updated))
 assert.equal(updated.b.units[0].transformed,151)
 assert.deepEqual(updated.b.units[0].original.moves,['Transform'])
 await loadVersion(false)
 assert.deepEqual((await current()).b,updated.b)
 assert.equal(await page.evaluate(()=>game.stage.models.get(game.b.units[0].uid).model),151)
 console.log('Site v31 timed Ditto recovered its natural move, transformed into allied Mew and resumed with the new model.')
}
