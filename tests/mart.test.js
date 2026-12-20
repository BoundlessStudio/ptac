import {viridian,save} from './kanto-path.mjs'
import {localFor} from '../src/kanto/requests.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {newCampaign,price} from '../src/campaign.js'
import {items,balls} from '../src/rules.js'
import {capacity,forSale,quote,sellPrice,souvenir,trade} from '../src/mart.js'
import {validSave,restoreSave} from '../src/saves.js'

const key='Poké Ball'
test('A bulk order and a sale change stock and wallet just as quoted, including a bonus for each ten balls',()=>{
 const c=viridian(),before=structuredClone(c)
 const r=quote(c,key,true,10)
 assert.deepEqual(r,{k:key,buy:true,quantity:10,unit:12,total:120,bonus:1,after:180,count:20})
 assert.deepEqual(c,before)
 assert.deepEqual(trade(c,key,true,10),r)
 assert.equal(c.coins,180);assert.equal(c.bag[souvenir],1);assert.equal(c.bag[key],20)
 assert.equal(capacity(c,key,true),15);assert.equal(capacity(c,key,false),20)
 assert.equal(capacity(c,souvenir,true),0);assert.equal(capacity(c,souvenir,false),1)
 assert.equal(trade(c,souvenir,true,1),undefined)
 assert.equal(trade(c,key,false,20).total,120)
 assert.equal(c.coins,300);assert.equal(c.bag[key],0);assert.equal(c.bag[souvenir],1)
 const data=save(c)
 assert.ok(validSave(data))
 assert.equal(restoreSave(structuredClone(data)).c.bag[souvenir],1)
 assert.equal(trade(c,souvenir,false,1).after,306)
 assert.equal(c.bag[souvenir],0)
})
test('All Mart items respect unit prices, discount, exact limits and sale values',()=>{
 for(const [k,[,base]] of Object.entries(items))for(const rank of [0,2,3,5])for(const market of ['viridian','celadon','']){
  const c=viridian();c.bond.Rescue=c.bond.League=rank;c.coins=9000
  if(market)c.side=localFor(market).map(q=>q.n)
  if(k===souvenir||k==='Master Ball'){
   assert.ok(!forSale(k))
   assert.equal(trade(c,k,true,1),undefined)
   if(k==='Master Ball'){c.bag[k]=1;assert.equal(trade(c,k,false,1),undefined)}
   continue
  }
  const reduced=balls.includes(k)?market==='viridian':rank>=3
  const unit=Math.ceil(base*(100-(reduced?20:0)-(market==='celadon'?10:0))/100)
  assert.ok(forSale(k));assert.equal(price(c,k),unit)
  assert.equal(sellPrice(k),Math.floor(base/2))
  const max=Math.floor(9000/unit)
  assert.equal(capacity(c,k,true),max)
  assert.equal(trade(c,k,true,max+1),undefined)
  const r=trade(c,k,true,max)
  assert.equal(c.coins,9000-max*unit)
  assert.equal(r.bonus,balls.includes(k)?Math.floor(max/10):0)
  assert.equal(c.bag[souvenir]||0,r.bonus)
  trade(c,k,false,max)
  if(r.bonus)trade(c,souvenir,false,r.bonus)
  assert.ok(c.coins<9000)
 }
})
test('Only ten matching balls in the same order qualify. One-tap, separate or mixed purchases never combine',()=>{
 const c=newCampaign();c.coins=75000
 for(const v of [1,5,9,10,11,19,20,21,29]){
  for(const k of [key,'Quick Ball','Potion','Water Stone']){
   const r=trade(c,k,true,v)
   assert.equal(r.bonus,balls.includes(k)?Math.floor(v/10):0)
   trade(c,k,false,v)
  }
 }
})
test('Invalid quantities, stale orders, unknown items and save overflow never write a partial trade',()=>{
 const c=viridian();c.coins=160
 const reject=(...args)=>{
  const old=structuredClone(c)
  assert.equal(trade(c,...args),undefined)
  assert.deepEqual(c,old)
 }
 for(const q of [0,-2,NaN,1.5,Infinity,'1',false,null,undefined,14])reject(key,true,q)
 for(const k of ['constructor','toString','__proto__','',undefined,null,[key],'Money'])reject(k,true,1)
 reject(key,false,11);reject(key,'buy',1)
 assert.equal(quote(c,key,true,13).after,4)
 trade(c,'Potion',true,1)
 reject(key,true,13)
 c.coins=99999999;reject(key,false,1)
 c.bag[key]=99999999;reject(key,true,2)
 c.bag[key]=1;c.bag[souvenir]=99999999
 assert.equal(capacity(c,key,true),19);reject(key,true,20)
 trade(c,key,true,19);assert.equal(c.bag[souvenir],1e8)
 reject(key,true,10);assert.ok(trade(c,key,true,9))
})

