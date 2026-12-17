// Test what actually ended a battle. The banner text alone isn't evidence.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {alive,footprint} from '../src/combat.js'
import {plan,auto} from '../src/ai.js'
import {newCampaign,encounter} from '../src/campaign.js'
import {storyline,requests} from '../src/story.js'
import {createMon} from '../src/roster.js'
import {dist} from '../src/boards.js'
import {validSave} from '../src/saves.js'
const groups={},rows=[]
const objectives=['escort','guard','block','control','siege','survive','sneak','rescue','escape']
for(const [kind,missions] of [['main',storyline],['side',requests]])for(const q of missions){
 if(!objectives.includes(q.objective))continue
 const c=newCampaign(483)
 c.region=q.region
 const party=q.level<9?[25,4,7,1,16,133]:q.level<18?[26,5,8,2,17,134]:[26,6,9,3,18,134]
 c.box=party.map((id,i)=>createMon(id,q.level+1,i*13+9))
 c.order=party.map((_,i)=>i)
 const ctx={[kind]:q.n},b=encounter(c,ctx)
 let n=0
 while(!b.end&&n++<600){
  auto(b,plan(b))
  b.events=[]
  assert.ok(validSave({version:2,c,b,ctx,home:false}),b.label+' · turn '+n)
 }
 assert.ok(b.end&&b.round<48,'Stalled · '+b.label)
 const person=b.units.find(v=>v.escort)
 const reached=b.goal!=null&&alive(b).some(v=>!v.side&&!v.npc&&footprint(b,v).some(t=>dist(t,b.tiles[b.goal])<=(b.objective==='rescue'?1:0)))
 const satisfied=!!({escort:person?.hp>0&&person.i===b.goal,control:b.progress>=3,survive:b.round>5,guard:b.round>5&&b.goalHP>0,block:b.round>5,siege:!b.goalHP,escape:reached&&b.round<=5,sneak:reached&&b.progress<3,rescue:!!b.rescue?.uid&&person?.uid===b.rescue.uid&&person.hp>0&&person.i===b.goal&&b.goal!==b.rescue.seal}[b.objective])
 const g=groups[q.objective]??={played:0,won:0,achieved:0,bypassed:0,lost:0}
 g.played++
 if(b.end==='win'){g.won++;if(satisfied)g.achieved++;else g.bypassed++}else g.lost++
 rows.push({kind,n:q.n,label:q.title,goal:q.objective,result:b.end,satisfied,turns:n,round:b.round,progress:b.progress,beacon:b.goalHP,foes:alive(b).filter(u=>u.side).length,travel:person?.i,target:b.goal,reason:b.reason})
}
mkdirSync('.work/combat',{recursive:true})
writeFileSync('.work/combat/latest-objectives.json',JSON.stringify(rows,null,1))
console.table(groups)
console.log(rows.length,'battles,',rows.filter(r=>r.result==='win'&&!r.satisfied).length,'wins without completing the goal')
assert.equal(rows.length,48)
assert.deepEqual(rows.filter(r=>r.result==='win'&&!r.satisfied),[])
