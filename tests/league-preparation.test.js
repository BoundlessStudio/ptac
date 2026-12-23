import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldParty} from './kanto-fixtures.mjs'
import {eight,verify,clearBattle} from './kanto-path.mjs'
import {enterLeague,leagueContext} from '../src/kanto/league.js'
import {questGuide} from '../src/kanto/mission-guide.js'
import {contract,encounter} from '../src/campaign.js'
import {matchupAction} from '../src/matchup-ui.js'
import {derive,health} from '../src/roster.js'
globalThis.__HOSTED__=true
const {screens}=await import('../src/screens.js')
delete globalThis.__HOSTED__

const arrival=eight(fieldParty(43,[1,55,143,55,26,18],48),{check:false})
function desk(){
 const c=structuredClone(arrival)
 c.box[1].nickname='Puddles'
 c.box[2].nickname='Tank'
 return {...screens,c,home:true,page:'leagueDesk',settings:{difficulty:'Standard'},audio:{setScene(){},fx(){}},
  modal:{querySelector:()=>({scrollTop:0})},saved:0,messages:[],
  save(){this.saved++;verify(c)},
  toast(message){this.messages.push(message)},
  profile(i,tab){this.page='profile';this.monIndex=i;this.profileTab=tab},
  dialog(page,title,body,opts){Object.assign(this,{page,title,body,opts,previous:opts.back})}}
}

test('The move picker, comparison and confirmation all identify the learner, including duplicate species',()=>{
 const app=desk(),{c}=app
 for(const [index,slot,move,name] of [[1,1,'Power Gem','Puddles'],[1,2,'Psychic','Puddles'],[2,0,'Crunch','Tank'],[3,2,'Psychic','Golduck']]){
  app.profile(index,'moves')
  app.teamAction('moveSlot',[String(slot)])
  assert.equal(app.opts.label,name+' · Move '+(slot+1)+' of 4')
  app.teamAction('teach',[move])
  assert.equal(app.opts.label,name+' · Four moves')
  app.teamAction('confirmTeach',[])
  assert.equal(c.box[index].moves[slot],move)
  assert.equal(app.messages.at(-1),name+' learned '+move+'!')
  assert.equal(app.page,'profile')
 }
 assert.equal(app.saved,4)
})

test('A stale confirmation cannot teach a different partner or act on another screen',()=>{
 const app=desk(),{c}=app
 c.box[3].nickname='Puddles'
 app.profile(1,'moves')
 app.moveSlot(1);app.teamAction('teach',['Power Gem'])
 assert.equal(app.opts.label,'Puddles (Party 2) · Four moves')
 const before=structuredClone(c)
 app.monIndex=3
 app.teamAction('confirmTeach',[])
 app.monIndex=1;app.page='profile'
 app.teamAction('confirmTeach',[])
 assert.deepEqual(c,before)
 assert.equal(app.saved,0)
 assert.deepEqual(app.messages,[])
})

test('A move earned after battle keeps the learner name and returns to the results',()=>{
 const app=desk()
 app.home=false;app.page='result'
 app.b={end:'win',reward:{growth:[{index:1,from:47,moves:['Power Gem']}]}}
 app.results=()=>{app.page='result'}
 app.teamAction('newMove',['1','Power Gem'])
 assert.equal(app.opts.back,'result')
 app.teamAction('confirmTeach',[])
 assert.equal(app.page,'result')
 assert.deepEqual(app.messages,['Puddles learned Power Gem!'])
})

test('Campaign menu counts missions and requests independently',()=>{
 const app=desk()
 app.acting=true;app.slot=1
 for(const [missions,requests,text] of [[0,0,'0 missions · 0 requests'],[1,2,'1 mission · 2 requests'],[2,1,'2 missions · 1 request'],[1,1,'1 mission · 1 request']]){
  app.c.done=arrival.done.slice(0,missions)
  app.c.side=Array.from({length:requests},(_,i)=>i)
  app.showMenu()
  assert.ok(app.body.includes(text+'<'),text)
 }
})

test('The first Champion result opens the epilogue and Hall of Fame names its return screen',async()=>{
 const app=desk(),{c}=app
 assert.ok(enterLeague(c))
 for(let n=0;n<5;n++){
  const {b,ctx}=clearBattle(c,leagueContext(c))
  app.b=b;app.ctx=ctx
 }
 app.home=false
 const before=structuredClone(c)
 app.results()
 assert.match(app.opts.foot,/data-act="review"[^>]*>View epilogue/)
 await app.journey('review',[])
 assert.equal(app.page,'ending')
 assert.match(app.opts.foot,/Keep exploring/)
 app.trainerAction('hall',[])
 assert.equal(app.opts.back,'ending')
 assert.match(app.opts.foot,/data-act="ending".*Back to epilogue/)
 assert.match(app.body,/0 title defenses/)
 app.journalAction('ending',[])
 assert.equal(app.page,'ending')
 assert.deepEqual(c,before)
 app.home=true
 for(const n of [1,2]){
  c.leagueRematches=n
  app.trainerCard()
  app.trainerAction('hall',[])
  assert.equal(app.opts.back,'trainerReturn')
  assert.match(app.opts.foot,/data-act="trainerReturn".*Back to Trainer Card/)
  assert.ok(app.body.includes(n===1?'1 title defense</p>':'2 title defenses</p>'))
 }
})

test('Party returns to its caller through move changes. Center visits retain the League return through healing and Party',()=>{
 const app=desk()
 for(const [from,to] of [['leagueDesk','leagueDesk'],['centre','centre'],['brief','returnBrief'],['menu','menu'],['world','world'],['choice','world']]){
  app.page=from
  app.showTeam()
  app.profile(1,'moves')
  app.showTeam('party')
  assert.equal(app.opts.back,to)
 }
 app.page='leagueDesk';app.centre()
 assert.equal(app.opts.back,'leagueDesk')
 app.centre(1);app.showTeam()
 assert.equal(app.opts.back,'centre')
 app.centre()
 assert.equal(app.opts.back,'leagueDesk')
 assert.match(app.opts.foot,/data-act="leagueDesk"/)
 app.page='world';app.centre()
 assert.equal(app.opts.back,'world')
 assert.match(app.opts.foot,/data-act="world"/)
})

test('Save files returns to the League between matches and to Campaign from the menu',()=>{
 const app=desk()
 assert.ok(enterLeague(app.c))
 app.c.league.n=1
 const before=structuredClone(app.c)
 app.saveMenu()
 assert.equal(app.opts.back,'leagueDesk')
 app.saveMenu() // Refresh after a save.
 assert.equal(app.opts.back,'leagueDesk')
 app.confirm('Replace slot 1?','Confirm overwrite','yesSlot:1:newGame')
 app.saveMenu() // Cancel the confirmation.
 assert.equal(app.opts.back,'leagueDesk')
 app.page='menu'
 app.saveMenu()
 assert.equal(app.opts.back,'menu')
 app.home=false;app.page='menu'
 app.saveMenu()
 assert.equal(app.opts.back,'menu')
 assert.deepEqual(app.c,before)
})

test('The League desk shows the campaign Bag and Mart before entry, then only usable stock and treatment',()=>{
 const app=desk(),{c}=app
 Object.assign(c.bag,{Revive:14,'Full Heal':2,Protein:4})
 delete c.bag.Potion
 c.box[c.order[0]].fieldAilments={sleep:2}
 app.leagueDesk()
 assert.match(app.body,/Your Bag/)
 assert.match(app.body,/Revive ×14/)
 assert.match(app.body,/Protein ×4/)
 assert.match(app.body,/data-act="shop"/)
 assert.doesNotMatch(app.body,/League kit|undefined|Master Ball|Leftovers/)
 app.teamAction('shop',[])
 assert.equal(app.opts.back,'leagueDesk')
 app.leagueDesk()
 app.leagueAction('leagueEnter',[])
 assert.doesNotMatch(app.body,/data-act="shop"|League kit|undefined/)
 assert.match(app.body,/Potion ×0/)
 assert.match(app.body,/leagueHeal:0:Full Heal/)
 app.leagueAction('leagueHeal',['0','Full Heal'])
 assert.equal(c.league.pack['Full Heal'],1)
 assert.equal(c.league.squad[0].fieldAilments,undefined)
 assert.equal(c.bag['Full Heal'],2)
 assert.doesNotMatch(app.body,/leagueHeal:0:Full Heal/)
 for(let n=0;n<5;n++)clearBattle(c,leagueContext(c))
 app.leagueDesk()
 assert.match(app.body,/League kit/)
 assert.match(app.body,/Revive ×5/)
 assert.doesNotMatch(app.body,/data-act="shop"|Revive ×14|Protein ×4/)
 app.leagueAction('leagueEnter',[])
 app.leagueAction('leagueNext',[])
 assert.match(app.body,/League kit must last all five rematches/)
})
test('Every League brief points to the actual matchup control and Bag, keeping ordinary duel advice',()=>{
 const app=desk(),{c}=app
 assert.ok(enterLeague(c))
 for(let n=0;n<5;n++){
  c.league.n=n
  app.leagueDesk()
  assert.match(app.body,/Compare types & swap starters/)
  if(n===4)assert.match(app.body,/Last battle! Use any medicine left\. Swap two starters to try new angles with the same team\./)
  else assert.doesNotMatch(app.body,/Swap two starters/)
  app.leagueAction('leagueNext',[])
  assert.equal(app.opts.back,'leagueDesk')
  assert.match(app.body,/Back, then <b>Compare types &amp; swap starters/)
  assert.match(app.body,/Use items from your Bag in battle and heal between matches/)
  assert.doesNotMatch(app.body,/Type matchups shows|Trained Pokémon cannot be captured/)
 }
 const q={...contract(c,leagueContext(c))}
 delete q.league
 assert.match(questGuide(c,q,true),/Trained Pokémon cannot be captured/)
})

test('At the last door, swapping the first and third starters really trades their starting squares',()=>{
 const app=desk(),{c}=app
 assert.ok(enterLeague(c))
 while(c.league.n<4)clearBattle(c,leagueContext(c))
 app.leagueDesk()
 const lineup=()=>encounter(c,leagueContext(c),'Standard').units.filter(u=>!u.side&&!u.npc&&!u.reserve)
 const before=lineup(),run=structuredClone(c.league)
 app.modal.querySelector=()=>({scrollTop:0,focus(){}})
 for(const [key,n] of [['matchups'],['orderPick',0],['orderPick',2]])assert.ok(matchupAction(app,key,n))
 assert.deepEqual(c.league,run)
 assert.ok(matchupAction(app,'orderSave'))
 assert.equal(app.page,'leagueDesk')
 assert.deepEqual(lineup().map(u=>[u.id,u.hp,u.i]),[2,1,0].map((j,i)=>[before[j].id,before[j].hp,before[i].i]))
 assert.deepEqual(c.league.squad.slice(3),run.squad.slice(3))
 assert.deepEqual(c.league.pack,run.pack)
})
test('Revive reports the new starter and displaced reserve, saves once and spends only the active run’s stock',()=>{
 const app=desk(),{c}=app
 c.box[0].condition=0;c.box[2].condition=.75
 assert.ok(enterLeague(c))
 const original=structuredClone(c),r=c.league
 const max=derive(r.squad[0]).max
 app.leagueAction('leagueHeal',['0','Revive'])
 assert.equal(r.pack.Revive,original.league.pack.Revive-1)
 assert.equal(health(r.squad[0],max),Math.ceil(max/2))
 assert.equal(app.messages[0],'Revive · Bulbasaur starts at '+Math.ceil(max/2)+'/'+max+' HP. Golduck moves to reserve.')
 assert.equal(app.saved,1)
 app.leagueAction('leagueHeal',['0','Revive'])
 assert.equal(app.saved,1)
 assert.equal(app.messages.length,1)
 app.leagueAction('leagueHeal',['2','Potion'])
 assert.match(app.messages[1],/^Potion · Tank now has \d+\/\d+ HP\.$/)
 assert.equal(app.saved,2)
 assert.deepEqual(c.box,original.box)
 assert.deepEqual(c.bag,original.bag)
 assert.deepEqual(r.order,original.league.order)
})
