import test from 'node:test'
import assert from 'node:assert/strict'
import {switchFixture,states} from './switch-repro.mjs'
import {battleParty} from '../src/battle-party.js'
import {chooseSwitch,chooseReplacement,reviewSwitch,confirmReplacement,commitSwitch} from '../src/switch.js'
import {switchTypes} from '../src/matchup-ui.js'
import {active,replacements,switchPlan,unit,recallTicks,sendReplacement,switchPokemon} from '../src/combat.js'
import {restoreSave} from '../src/saves.js'

function manual(b){
 return {b,events:[],page:'',home:false,auto:false,
  player(){return !b.end&&!b.replacement&&!active(b).side},
  dialog(page,title,body,opt){Object.assign(this,{page,title,body,opt})},
  close(){this.page=''},
  execute(fn,mode,id){assert.equal(fn(),true);this.events.push([mode,id])}}
}
const cells=html=>html.split('<span class="match-hit').slice(1)
const movesReady=(cell,state,move)=>{
 assert.ok(cell)
 if(state==='ready')assert.ok(cell.includes('title="'+move+' ·'),cell.slice(0,90))
 else assert.ok(cell.startsWith('"><small>'+(state==='transform'?'Transform':'No attack')+'</small>'),cell.slice(0,90))
}
test('Reported round 2 suspension · Dragonair down, both Vileplume and Pidgeot can be previewed in either order at 0 and 6 opposing EP',()=>{
 for(const theirs of ['empty','ready']){
  const {b}=switchFixture({exact:true,theirs})
  const before=structuredClone(b)
  const app=manual(b)
  assert.deepEqual(replacements(b).map(p=>unit(b,p.uid).id),[45,18])
  for(const uid of [3,4,4,3]){
   chooseReplacement(app)
   assert.equal(app.page,'replace')
   assert.ok(app.body.includes('Dragonair fainted.'))
   assert.doesNotThrow(()=>reviewSwitch(app,uid))
   assert.equal(app.page,'replacePick')
   assert.ok(app.title.includes(unit(b,uid).name))
   assert.equal(cells(app.body).length,2)
   movesReady(cells(app.body)[1],theirs,'Vine Whip')
   assert.deepEqual(b,before)
  }
 }
})
test('Opponent rows use the attacker for empty states and invert incoming effectiveness for the reserve',()=>{
 const {b}=switchFixture({extra:true,theirs:'ready'})
 const foes=b.units.filter(v=>v.side)
 const review=()=>cells(switchTypes(foes,b.units[2]))
 assert.deepEqual(review().map(v=>v.split('"')[0].trim()),['caution','advantage','caution','caution'])
 assert.match(review()[1],/Vine Whip.*Resisted/)
 assert.match(review()[3],/Ember.*Super effective/)
 foes[0].moves=['Transform'];foes[1].moves=['Growl']
 assert.doesNotThrow(review)
 movesReady(review()[1],'transform');movesReady(review()[3],'support')
 assert.equal(switchTypes([],b.units[2]),'')
})
for(const channel of ['replacement','switch','battleParty'])test(channel+' · all 16 combinations of ready, zero EP, support and Transform on both sides, 2 choices, Back, reload and commit',async()=>{
 const forced=channel==='replacement'
 const open=forced?chooseReplacement:channel==='switch'?chooseSwitch:battleParty
 const confirm=forced?confirmReplacement:commitSwitch
 for(const ours of states)for(const theirs of states)for(const id of [3,4]){
  const state=switchFixture({ours,theirs,forced})
  const saved=restoreSave(JSON.parse(JSON.stringify(state)))
  const label=[channel,ours,theirs,id].join(' / ')
  assert.ok(saved,label)
  const {b}=saved
  const frozen=structuredClone(b)
  const down=unit(b,1),enter=unit(b,id)
  const app=manual(b)
  if(forced){
   assert.equal(b.replacement,1)
   assert.equal(b.time,8)
   assert.equal(down.hp,0)
   assert.ok(b.log.some(line=>line.includes('Poison.')))
  }
  for(const pick of [id,7-id,id]){
   open(app);assert.equal(app.page,forced?'replace':channel,label)
   assert.ok(app.body.includes((forced?'replacePick':'switchPick')+':'+pick))
   assert.doesNotThrow(()=>reviewSwitch(app,pick),label)
   assert.equal(app.page,forced?'replacePick':'switchPick',label)
   assert.equal(app.opt.back,forced?'replaceList':channel==='switch'?'switch':'partyNow',label)
   assert.ok(app.opt.foot.includes((forced?'sendNext':'switchYes')+':'+pick))
   const pair=cells(app.body)
   assert.equal(pair.length,2,label)
   movesReady(pair[0],ours,pick===3?'Razor Leaf':'Gust')
   movesReady(pair[1],theirs,'Vine Whip')
   await confirm(app,7-pick)
   assert.deepEqual(b,frozen,label)
  }
  const plan=forced?replacements(b).find(p=>p.uid===id):switchPlan(b,down,enter)
  assert.ok(app.body.includes(forced?'Send out '+plan.ticks:'Recall '+recallTicks+' + send out '+plan.deploy),label)
  const predicted=structuredClone(b)
  assert.equal((forced?sendReplacement:switchPokemon)(predicted,id),true)
  await confirm(app,id);await confirm(app,id)
  assert.deepEqual(app.events,[[forced?'replace':'switch',id]])
  assert.deepEqual(b,predicted)
  assert.equal(b.actions,frozen.actions+Number(!forced))
  assert.equal(b.replacement,undefined)
  assert.equal(!!down.reserve,!forced)
  assert.equal(!!down.replaced,forced)
  assert.equal(enter.i,plan.i)
  assert.equal(enter.at,frozen.time+plan.ticks)
  assert.ok(!enter.reserve&&enter.hp>0)
  assert.equal(active(b).side,0)
  assert.deepEqual(b.bag,frozen.bag)
  const resumed=restoreSave(JSON.parse(JSON.stringify(saved)))
  assert.ok(resumed&&resumed.b.cur===b.cur&&!resumed.b.replacement,label)
 }
})
