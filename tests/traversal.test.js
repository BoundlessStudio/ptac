import assert from 'node:assert/strict'
import test from 'node:test'
import {newCampaign,need,travel} from '../src/campaign.js'
import {createMon,evolve,ids,species} from '../src/roster.js'
import {requests,passes} from '../src/story.js'
import {canTraverse,guideFor,fieldSkills,travelNote} from '../src/traversal.js'
const team=(...members)=>({...newCampaign(42),region:0,hour:7,order:members.map((m,i)=>i),box:members,badges:[0,1,2,3,4,5,6,7]})
const trials=requests.filter(q=>q.gate)
const request=gate=>trials.find(q=>q.gate===gate)
test('All eight traversal requests follow current learned moves at every level for all 151 species',()=>{
 const mismatch={swim:[],fly:[],burrow:[],phase:[]}
 assert.equal(trials.length,8)
 assert.deepEqual(passes,{swim:'Surf',climb:'Climb',fly:'Fly',burrow:'Dig',phase:'Teleport'})
 const c=team(createMon(25))
 for(const id of ids){
  const s=species[id]
  for(let level=1;level<=55;level++){
   const m=c.box[0]=createMon(id,level)
   const expected=[]
   for(const [gate,name] of Object.entries(passes)){
    const ok=gate==='climb'?s.mode==='climb':s.learn.some((k,i)=>k===name&&s.levels[i]<=level)
    if(level===55&&ok!==(s.mode===gate))mismatch[gate].push(id)
    assert.equal(canTraverse(m,gate),ok,s.name+' '+level+' '+name)
    if(ok)expected.push(name)
   }
   assert.deepEqual(fieldSkills(m),expected)
   for(const q of trials)assert.equal(!need(c,q),expected.includes(passes[q.gate]),s.name+' '+level+' '+q.title)
  }
 }
 assert.deepEqual(mismatch,{swim:[60,61,62,129],fly:[12,15,49,81,82,84,85,123,151],burrow:[23,24,46],
  phase:[79,80,92,93,94,96,97,102,103,121,124,137,151]})
})
test('Unlocked field skills work unequipped. Storage, future levels and battlefield movement do not qualify',()=>{
 const doduo=createMon(84,5),c=team(createMon(12,55),doduo,createMon(129,55),createMon(92,55))
 assert.match(need(c,request('fly')),/Doduo learns Fly at Lv. 6/)
 assert.match(need(c,request('phase')),/Teleport/)
 assert.match(need(c,request('swim')),/Surf/)
 assert.match(need(c,request('climb')),/climber/)
 c.box.push(createMon(46,5),createMon(60,1),createMon(63,1))
 assert.match(need(c,request('swim')),/Poliwag from the PC/)
 assert.match(need(c,request('burrow')),/Paras from the PC/)
 doduo.level=6
 c.order=[0,1,4,5,6]
 assert.equal(doduo.moves.includes('Fly'),false)
 assert.equal(guideFor(c,'fly'),doduo)
 assert.match(travelNote(c,'fly'),/Doduo knows Fly.*unequipped/)
 for(const q of trials)assert.equal(need(c,q),'')
 assert.equal(canTraverse(null,'fly'),false)
 assert.equal(canTraverse(doduo,'unknown'),false)
 c.badges=[]
 assert.match(need(c,request('fly')),/badge/i)
})
test('Briefings name the actual guide and distinguish natural climbing from learned skills',()=>{
 const climber=ids.find(id=>species[id].mode==='climb')
 const c=team(createMon(84,5))
 assert.equal(travelNote(c,'climb'),'Climb requires a natural climber.')
 assert.match(travelNote(c,'fly'),/^Requires Fly/)
 c.box.push({...createMon(climber,11),nickname:'Alpine'})
 c.order.push(1)
 assert.equal(travelNote(c,'climb'),'Alpine can climb.')
 c.box[0].nickname='Scout'
 c.box[0].level=6
 assert.match(travelNote(c,'fly'),/^Scout knows Fly/)
})
test('Fast travel and the route description use the same party member and preserve natural movement',()=>{
 for(const [id,level,hours] of [[12,55,4],[84,5,4],[84,6,1],[151,55,4]]){
  const m=createMon(id,level),c=team(m),mode=species[id].mode
  c.box.push(createMon(6,30))
  const fly=guideFor(c,'fly')
  travel(c,2)
  assert.equal(c.hour,7+hours)
  assert.equal(!!fly,hours===1)
  assert.equal(species[id].mode,mode)
 }
})
test('Retained moves and legitimate legacy equipment keep working on saved partners',()=>{
 const m=createMon(60,30),c=team(m)
 assert.ok(evolve(m,species[m.id].evolutions[0],c))
 assert.ok(m.legacy.includes('Surf'))
 m.moves=m.moves.filter(k=>k!=='Surf')
 assert.equal(need(structuredClone(c),request('swim')),'')
 const old=createMon(95,15)
 old.legacy=['Dig']
 assert.ok(canTraverse(old,'burrow'))
 old.legacy=[]
 old.moves[3]='Dig'
 assert.ok(canTraverse(old,'burrow'))
})
