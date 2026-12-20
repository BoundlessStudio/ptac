import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,helper,verify} from './kanto-path.mjs'
import {fieldParty} from './kanto-fixtures.mjs'
import {boxDefaults,boxSorts,boxFilters,storedPokemon,boxPageSize,releaseDuplicate} from '../src/storage.js'
import {profileRange,profileBar} from '../src/profile-nav.js'
import {createMon} from '../src/roster.js'

function walk(c,order,f){
 for(const [slot,index] of order.entries()){
  const result=profileRange(c,index,f)
  const total=order.length
  assert.deepEqual(result,{position:slot+1,total,slot,
   previous:total>1?order[(slot+total-1)%total]:null,next:total>1?order[(slot+1)%total]:null})
 }
}

test('Party browsing follows the actual one to six slots, even with faints, duplicates and a different lead',()=>{
 const c=fresh(25)
 for(let i=0;i<6;i++){
  if(i)helper(c,i===4?16:25,5+i)
  const m=c.box[i]
  if(i===1||i===5)m.condition=0
  m.nickname=i>2?'Echo':'Pip'
  c.order=c.box.map((_,i)=>i).reverse()
  const before=structuredClone(c)
  walk(c,c.order.slice())
  const item=profileRange(c,0)
  assert.equal(profileBar(c,0,'Party',item).split(' disabled').length,i?1:3)
  assert.deepEqual(c,before)
 }
 const s=profileBar(c,5,'Party',profileRange(c,5))
 for(const t of ['Echo','Pikachu','Level 10','Fainted','1 of 6','ArrowRight','ArrowLeft','Next Pokémon','Previous Pokémon'])assert.ok(s.includes(t))
 c.box[5].nickname='<sync&>'
 assert.ok(profileBar(c,5,'Party',profileRange(c,5)).includes('&lt;sync&amp;&gt;'))
})

test('PC browsing agrees with every displayed page for all sorts and filters, with ties, types and search',()=>{
 const c=fieldParty(21)
 for(let i=0;i<91;i++){
  const m=c.box[helper(c,[25,25,16,7,16,1,4][i%7],5+i%7)]
  if(i%3===0)m.favorite=true
  if(i%4===0)m.luminous=true
  if(i%5===0)m.held='Shell Bell'
  if(i%6===0)m.nickname='Pi Ka'
  m.bond=(i*37)%95
 }
 const before=structuredClone(c)
 for(const opts of [...boxSorts.map(sort=>({sort})),...boxFilters.map(filter=>({filter})),
  {type:'Electric',query:'Pika',sort:'Attack'},{type:'Flying',sort:'Name',query:'pidgey',filter:'Favorites'}]){
  const f={...boxDefaults(),...opts,page:2}
  const pages=storedPokemon(c,f).pageCount
  const order=Array.from({length:pages},(_,page)=>storedPokemon(c,{...f,page}).list).flat()
  assert.ok(!order.some(i=>c.order.includes(i)))
  if(!opts.filter&&!opts.query)assert.ok(order.length>boxPageSize*3)
  walk(c,order,f)
  assert.equal(f.page,2)
 }
 assert.deepEqual(c,before)
 verify(c)
})

test('Changing a nickname keeps a partner in the same results when its equipped move also matches',()=>{
 const c=fieldParty(201)
 helper(c,4);helper(c,7)
 const i=helper(c,25)
 const m=c.box[i]
 assert.ok(m.moves.includes('Thunderbolt'))
 m.nickname='Bolt'
 const filters={...boxDefaults(),query:'bolt',sort:'Name'}
 assert.equal(profileRange(c,i,filters).position,1)
 m.nickname='Watts'
 assert.equal(profileRange(c,i,filters).position,1)
 assert.ok(storedPokemon(c,filters).list.includes(i))
})

test('When a profile leaves the filter, navigate around that gap and handle zero or one remaining match',()=>{
 const c=fieldParty(272)
 helper(c,4);helper(c,7)
 const f={...boxDefaults(),filter:'Favorites',sort:'Name'}
 const [a,b,d]=['Ada','Bo','Dee'].map(nickname=>{
  const i=helper(c,25)
  Object.assign(c.box[i],{nickname,favorite:true})
  return i
 })
 const position=profileRange(c,b,f)
 assert.equal(position.slot,1)
 delete c.box[b].favorite
 assert.deepEqual(profileRange(c,b,f,position.slot),{position:0,previous:a,next:d,total:2,slot:1})
 delete c.box[d].favorite
 assert.deepEqual(profileRange(c,d,f,2),{position:0,previous:a,next:a,total:1,slot:1})
 assert.ok(profileBar(c,d,'PC Storage',profileRange(c,d,f)).includes('1 match<'))
 walk(c,[a],f)
 delete c.box[a].favorite
 const zero=profileRange(c,a,f,0)
 assert.deepEqual(zero,{position:0,previous:null,next:null,total:0,slot:0})
 assert.match(profileBar(c,a,'PC Storage',zero),/0 matches/)
})

test('Switching, storing, rejoining and releasing change only the current index list',()=>{
 const c=fieldParty(48)
 const a=helper(c,16),d=helper(c,16),f=boxDefaults()
 c.order=[0,a,1,d]
 const refresh=()=>{
  walk(c,c.order.slice())
  walk(c,c.box.flatMap((_,i)=>c.order.includes(i)?[]:[i]).reverse(),f)
 }
 refresh()
 ;[c.order[1],c.order[3]]=[c.order[3],c.order[1]]
 refresh()
 c.order.pop()
 refresh()
 c.order.push(a)
 c.order.shift()
 refresh()
 c.order.splice(c.order.indexOf(a),1)
 assert.ok(releaseDuplicate(c,a,c.box[a]))
 refresh()
 verify(c)
})

test('PC navigation crosses the last box and wraps at the actual 5,000-partner limit without sorting the save',()=>{
 const c=fresh(),f={...boxDefaults(),page:3}
 c.box.push(...Array.from({length:4999},(_,i)=>createMon(1+i%151,5)))
 const before=c.box.slice()
 const s=profileRange(c,1,f)
 assert.equal(s.total,4999);assert.equal(s.next,4999)
 assert.equal(profileRange(c,4999,f).previous,1)
 assert.equal(profileRange(c,4976,f).next,4975)
 assert.equal(f.page,3)
 assert.ok(before.every((m,i)=>m===c.box[i]))
})
