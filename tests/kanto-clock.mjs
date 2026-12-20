// A loss at the clock can be a real result. Keep the first play strict.
// A second play of the same checkpoint must prove it was an active duel,
// pay for the loss, and win a rematch. Never excuse a stall or a second expiry.
import assert from 'node:assert/strict'

export function recordExchange(b,hits,round){
 for(const event of b.events){
  if(event.type!=='hp'||!event.move||!(event.amount>0))continue
  const from=b.units.find(v=>v.uid===event.by),to=b.units.find(v=>v.uid===event.uid)
  if(from&&to&&from.side!==to.side)hits[from.side]={round,move:event.move,damage:event.amount}
 }
}

export function clockLoss({c,b,q,attempt,hits,expected,label,prior}){
 const message='Time limit reached in '+label+' '+b.label
 assert.ok(!prior&&expected===message&&q.gym&&b.objective==='duel'&&!b.community&&!c.league,message)
 assert.equal(b.round,49,message)
 assert.equal(b.end,'loss',message)
 assert.equal(b.reason,'The battle ended after 48 rounds.',message)
 for(const side of [0,1]){
  assert.ok(b.units.some(u=>u.side===side&&!u.reserve&&!u.left&&u.hp>0),message)
  assert.ok(hits[side]?.round>=37&&hits[side].round<=48&&hits[side].damage>0,message)
 }
 return {key:q.key,attempt:attempt+1,rounds:48,hits,day:c.day,losses:c.losses,coins:c.coins,
  center:c.lastCenter,badges:[...c.badges],completed:[...c.done]}
}

export function checkReturn(c,settlement,loss){
 const fee=Math.floor(loss.coins/10)
 assert.equal(settlement.blackout,fee)
 assert.equal(c.coins,loss.coins-fee)
 assert.equal(c.place,loss.center)
 assert.equal(c.hour,7)
 assert.equal(c.day,loss.day+1)
 assert.equal(c.losses,loss.losses+1)
 assert.deepEqual(c.badges,loss.badges)
 assert.deepEqual(c.done,loss.completed)
 assert.ok(c.order.length&&c.order.every(i=>(c.box[i].condition??1)===1&&!c.box[i].fieldAilments))
 return {attempt:loss.attempt,rounds:loss.rounds,hits:loss.hits,center:c.place,fee,day:c.day,key:loss.key}
}
