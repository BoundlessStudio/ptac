import assert from 'node:assert/strict'
import {newCampaign} from '../src/campaign.js'
import {createMon,getLearn} from '../src/roster.js'
import {restoreSave} from '../src/saves.js'
import {incoming,orderImpact} from '../src/planning.js'
import {field} from './combat-fixture.mjs'

// Commit the attack through the archived controls, then play the exact
// same save through the old and new clocks and compare the impact.
export async function checkTimingUpgrade({page,wait,cmd,loadVersion}){
 await loadVersion(true)
 const c=newCampaign(947)
 c.order=[0,1];c.caught=[143,25];c.seen=c.caught.slice()
 c.box=c.caught.map(id=>createMon(id,30))
 assert.ok(getLearn(c.box[0]).includes('Hyper Beam'))
 c.box[0].moves[0]='Hyper Beam'
 const {b,u,g,v}=field({team:c.box,enemy:[130],fieldLimit:2,level:30})
 g.at=7;g.speed=60;v.at=160;v.hp=v.max=500;v.i=51
 const data={version:2,c,b,ctx:{main:0,read:true},home:false}
 await page.evaluate(async d=>{
  game.settings.reduced=true;game.settings.speed=2.5
  await game.load(d)
 },data)
 await wait(()=>game.ready&&game.player()&&!game.acting&&!game.page)
 await cmd('skills');await cmd('aim:Hyper Beam');await cmd('aimAt:'+v.uid)
 await wait(()=>game.projection?.delay===50)
 await cmd('confirm')
 await wait(()=>game.player()&&!game.acting&&game.b.actions===1)
 const saved=await page.evaluate(()=>localStorage.getItem('pwt-story-v2-1'))
 const pending=restoreSave(JSON.parse(saved)).b
 assert.equal(pending.cur,g.uid)
 assert.equal(pending.time,7)
 assert.equal(pending.casts.length,1)
 const [order]=incoming(pending)
 assert.equal(order.name,'Hyper Beam')
 assert.equal(order.tick,43)
 const damage=orderImpact(pending,order).hits.find(r=>r.uid===v.uid).damage
 const resolve=async()=>{
  await cmd('wait')
  await wait(()=>game.player()&&!game.acting&&game.b.actions===2)
  return page.evaluate(()=>{
   const b=game.b,[actor,,target]=b.units
   return {tick:b.time,cur:b.cur,hp:target.hp,ep:actor.energy,recharge:!!actor.status.recharge,
    casts:b.casts.length,hits:b.log.filter(x=>x.includes('used Hyper Beam')).length}
  })
 }
 const original=await resolve()
 assert.deepEqual(original,{tick:100,cur:u.uid,hp:v.hp-damage,ep:u.energy-5,recharge:false,casts:0,hits:1})
 await page.evaluate(raw=>localStorage.setItem('pwt-story-v2-1',raw),saved)
 await loadVersion(false)
 assert.deepEqual(await page.evaluate(()=>game.b.casts),pending.casts)
 await cmd('orders')
 assert.match(await page.locator('#modal').innerText(),/\+43[\s\S]*Hyper Beam/)
 await cmd('close')
 assert.deepEqual(await resolve(),original)
 console.log('v30 Hyper Beam at +43 dealt the same '+damage+' HP, spent 5 EP once and resumed on the same tick without a new recharge.')
}
