import assert from 'node:assert/strict'
import {field} from '../combat-fixture.mjs'
import {learn} from './learn.mjs'
import {scenario,outcome} from './oracle.mjs'
import {displayedStat} from '../pair-arithmetic.mjs'
import {createMon,levelUp,derive} from '../../src/roster.js'
import {actions,act,affordable,validTarget,forecast} from '../../src/combat.js'
import {preview,targetPoints} from '../../src/planning.js'
import {aimHUD} from '../../src/tactical-ui.js'

const learned=new Map()
function user(row){
 if(!learned.has(row.case)){
  const m=learn(row)
  while(m.level<55)assert.equal(levelUp(m,40+4*m.level),1)
  learned.set(row.case,{...createMon(row.id,55,0),moves:m.moves,legacy:m.legacy})
 }
 return structuredClone(learned.get(row.case))
}
const keys=['id','level','hp','max','attack','defense','spAttack','spDefense','speed','mode','passive']
function prepare(actual,spec){
 for(const k of keys)if(k!=='hp')assert.equal(actual[k],spec[k],'unit '+actual.uid+' '+k)
 assert.deepEqual(actual.types,spec.types)
 actual.i=spec.i
 actual.hp=spec.hp
 actual.status={...spec.status}
 if(Object.keys(spec.stages).length)actual.stages={...spec.stages}
 if(spec.held)actual.held=spec.held
}
// 11 by 8 neutral field. The independent observer acts immediately
// after impact. Other units stay outside all areas of effect.
export function build(s){
 const mon=id=>createMon(id,55,0)
 const f=field({team:[user(s.row),mon(s.g.id),mon(4),mon(s.sub.id)],
  enemy:[mon(s.v.id),mon(35),mon(19)],fieldLimit:3,level:55,weather:s.sky,seed:s.seed})
 const {b,u,g,v,w,y,observer}=f
 b.seed=s.seed
 u.speed=derive(u).speed // field() sets a fixed speed for isolated arithmetic tests
 prepare(u,s.u);prepare(v,s.v);prepare(g,s.g)
 w.i=10;y.i=87
 observer.at=s.delay||s.m.effect==='wish'&&50||1
 if(s.v.casting)b.casts=[{uid:v.uid,name:'Solar Beam',at:75,i:48,first:true,full:true}]
 return f
}
const names={paralysis:'Paralysis · Speed −50%',flinch:'Flinched',seed:'Leech Seed',bind:'Trapped',toxic:'Badly poisoned',
 aquaRing:'Aqua Ring',screen:'Light Screen',help:'Helping Hand',protect:'Protected',recharge:'Recharging',snare:'1 step per turn'}
const condition=k=>names[k]||k[0].toUpperCase()+k.slice(1)
const signed=n=>n>0?'+'+n:n<0?'−'+(-n):'0'
const labels={attack:'Attack',defense:'Defense',spAttack:'Sp. Atk',spDefense:'Sp. Def',speed:'Speed'}
function projected(p,v,expected,html,required,original,sky,weather){
 const row=p.rows.find(r=>r.uid===v.uid)
 const diff=expected.hp-v.hp
 const added=Object.keys(expected.status).filter(k=>!v.status[k]&&k!=='recharge')
 const removed=Object.keys(v.status).filter(k=>!expected.status[k])
 const stages=['attack','defense','spAttack','spDefense','speed'].filter(k=>(v.stages?.[k]||0)!==(expected.stages[k]||0))
 if(required||diff||v.i!==expected.i||added.length||removed.length||stages.length)assert.ok(row,'missing preview row '+v.uid)
 if(!row)return
 assert.equal(row.hp,expected.hp,'preview HP')
 assert.equal(row.delta,diff,'preview delta')
 assert.equal(row.ko,!expected.hp,'preview KO')
 assert.equal(row.landing,expected.i===v.i?null:expected.i,'preview landing')
 if(diff||added.length||removed.length||stages.length){
  const start=html.indexOf('data-hit="'+v.uid+'"')
  const end=html.indexOf('</strong>',start)
  assert.ok(start>=0&&end>start,'missing HUD recipient '+v.uid)
  const line=html.slice(start,end)
  if(diff){
   const hp=(diff<0?'−':'+')+Math.abs(diff)+' HP<small>'+expected.hp+' / '+v.max+' HP'
   assert.ok(line.includes(hp),'HUD_HP '+v.uid+' expected '+hp+' found '+line.slice(-125))
  }
  if(!expected.hp)assert.ok(line.includes('Knockout'),'HUD KO')
  else{
   for(const [list,key] of [[added,'added'],[removed,'removed']])for(const k of list){
    assert.ok(row[key].includes(k),'preview '+key+' '+k)
    assert.ok(line.includes(condition(k)+(key==='removed'?' cleared':'')),'HUD '+key+' '+k)
   }
   for(const k of stages){
    const change=row.stats?.find(q=>q.key===k)
    assert.equal(change?.prior,v.stages?.[k]||0,'preview prior '+k)
    assert.equal(change?.stage,expected.stages[k]||0,'preview stage '+k)
    if(!row.passing){
     const before=displayedStat(original,k,sky),value=displayedStat(expected,k,weather)
     assert.equal(change.before,before,'preview stat before '+k)
     assert.equal(change.value,value,'preview stat after '+k)
     const detail=labels[k]+' '+before+' → '+value+' ('+signed(change.prior)+' → '+signed(change.stage)+')'
     const text=line.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')
     assert.ok(text.includes(detail),'HUD stage '+detail+' · '+text.slice(-230))
    }
   }
  }
 }
}
function committed(v,want,label){
 for(const k of ['hp','i','passive','speed','mode','transformed','decoy','protectWait','flash','berryUsed']){
  assert.equal(v[k],want[k],label+' '+k)
 }
 assert.deepEqual(v.status,want.status,label+' duration')
 assert.deepEqual(v.stages||{},want.stages,label+' stages')
 assert.equal(v.disabled?.name,want.disabled,label+' disabled')
 if(want.disabled)assert.equal(v.disabled.duration,1)
 if(want.held!=null)assert.equal(v.held,want.held,label+' item')
 if(want.transformed){
  for(const k of ['attack','defense','spAttack','spDefense'])assert.equal(v[k],want[k],label+' copy '+k)
  assert.deepEqual(v.types,want.types)
 }
}
// Straddle recovery by a tick or two with the remote opponents, so the
// expected count is known without asking the game's timeline or AI.
function schedule(s,want,{v,w,y,observer}){
 if(!want||s.delay||s.m.recharge||want.pivot||want.u.status.sleep||!want.u.hp||
    want.first<=observer.at+2||s.v.casting)return
 const count=s.seed%3
 v.at=want.first+3
 w.at=want.first+(count?-2:1)
 y.at=want.first+(count===2?-1:2)
 // A contact reaction can be fatal before the second action. The
 // selected neutral field has no items, active healing or fire here.
 const {hp,max,status}=want.u
 if(status.poison&&hp<=Math.ceil(max/8))return 'Poison could knock you out'
 if(status.burn&&hp<=Math.ceil(7*max/100))return 'Burn could knock you out'
 return ['Go again before the next foe','They get 1 turn before you','They get 2 turns before you'][count]
}
function hud(b,u,m,t,p,want,order,s){
 const points=targetPoints(b,u,m)
 const optionsInRange=[...points.keys()].map(uid=>b.units.find(v=>v.uid===uid))
 const html=aimHUD({b,skill:m,optionsInRange,points,target:t.i},t,p)
 assert.ok(html.includes('data-act="confirm"')&&html.includes('<strong>'+m.name+'</strong>'),'HUD confirm or move')
 if(want.pivot)assert.ok(html.includes(want.ep+' EP left'),'HUD pivot EP')
 else{
  assert.ok(html.includes(' '+want.ep+' / '+u.cap+' '),'HUD EP')
  assert.ok(html.includes((m.recharge?'Act +':'Recovery +')+want.ticks+' ticks'),'HUD recovery ticks')
  const label=s.delay?'Ready in '+want.ticks+' ticks':s.m.recharge?'Miss the next turn':order
  if(label){
   const shown=html.match(/<div class="turn-cost">([\s\S]*?)<\/div>/)?.[1]?.replace(/<[^>]*>/g,' ')
   assert.ok(shown?.includes(label),'HUD turn label '+label+' · '+shown)
  }
 }
 if(want.sky!==b.weather)assert.ok(html.includes(b.weather+' → '+want.sky),'HUD weather')
 for(const k of Object.keys(want.changes)){
  const tag=({prop:want.changes.prop,burn:'ignite',h:'trench',cloud:'poison',flood:'flood'})[k]
  if(!tag)continue
  assert.ok(p.changes[tag]?.includes(t.i),'preview terrain '+tag)
  assert.ok(html.includes('change-'+tag+'"'),'HUD terrain '+tag)
 }
 return html
}
export function exercise(row,id,sky,seed,ally=false,captureStart){
 const s=scenario(row,id,sky,seed,ally)
 const f=build(s),{b,u,g,v,observer}=f,sub=b.units[3]
 const want=s.block?null:outcome(s),order=schedule(s,want,f)
 captureStart?.(b)
 const m=actions(u,b)[0],t=b.tiles[s.i]
 assert.equal(m.name,row.move)
 assert.equal(m.c,s.m.c,'cost')
 assert.equal(m.delay,s.delay,'delay')
 const before=JSON.stringify(b)
 if(s.block){
  assert.ok(!affordable(u,m)||!validTarget(b,u,m,t),'expected block '+s.block)
  assert.ok(!preview(b,u,m,t),'blocked preview')
  assert.equal(act(b,m,s.i),false,'blocked commitment')
  assert.equal(JSON.stringify(b),before)
  return {role:s.role,blocked:s.block}
 }
 assert.ok(affordable(u,m)&&validTarget(b,u,m,t),'unexpected invalid target '+t.i)
 const recipient=s.role==='foe'?v:s.allyTarget?g:u
 if(want.raw){
  const hit=forecast(b,u,m,recipient)
  for(const k of Object.keys(want.raw))assert.equal(hit[k],want.raw[k],'forecast '+k)
 }
 const p=preview(b,u,m,t)
 assert.ok(p?.turn,'valid preview')
 assert.equal(p.turn.ep,want.ep,'preview EP')
 assert.equal(p.turn.ticks,want.ticks,'preview recovery')
 assert.equal(p.turn.skip,m.recharge?want.first:undefined,'recharge')
 assert.equal(p.delay,s.delay,'charge')
 const html=hud(b,u,m,t,p,want,order,s)
 if(want.wish){
  assert.equal(p.wish.hp,want.wish);assert.equal(p.wish.at,50)
  assert.ok(html.includes('Up to '+want.wish+' HP in 50 ticks'))
 }
 if(s.delay)assert.ok(html.includes('Charge'),'HUD delay')
 if(s.m.recharge)assert.ok(html.includes('Miss the next turn'),'HUD recharge')
 if(want.pivot)assert.equal(p.turn.pivot?.uid,sub.uid,'preview pivot')
 if(s.m.effect==='copy')assert.equal(p.rows.find(r=>r.copied)?.form.id,id,'preview form')
 projected(p,u,want.u,html,s.m.target==='ally'&&!s.allyTarget,s.u,sky,want.sky)
 projected(p,v,want.v,html,s.role==='foe',s.v,sky,want.sky)
 if(!want.wish)projected(p,g,want.g,html,s.role==='ally',s.g,sky,want.sky)
 assert.equal(JSON.stringify(b),before,'forecast mutated the field')
 assert.ok(act(b,m,t.i),'rejected action')
 assert.equal(b.actions,1);assert.equal(b.cur,observer.uid,'observer')
 assert.equal(b.time,s.delay||want.wish&&50||1,'impact time')
 assert.ok(b.events.some(e=>e.type==='cast'&&e.uid===u.uid&&e.name===m.name),'missing cast')
 assert.equal(u.at,want.first,'user clock')
 assert.equal(u.energy,want.ep,'EP paid')
 assert.equal(b.weather,want.sky,'weather')
 assert.ok(!b.wishes?.length)
 assert.equal(b.casts.length,Number(!!want.v.casting),'cast interrupted')
 committed(u,want.u,'user')
 committed(v,want.v,'opponent')
 committed(g,want.g,'ally')
 if(s.m.effect==='copy')assert.deepEqual(u.moves,recipient.moves)
 if(want.pivot){
  assert.ok(u.reserve&&!sub.reserve)
  assert.equal(sub.i,48)
  assert.equal(sub.at,want.ticks)
  assert.deepEqual(sub.stages||{},want.sub.stages)
 }else assert.ok(!u.reserve&&sub.reserve)
 if(want.loss){
  assert.equal(b.report[0].damage,want.loss,'reported damage')
  assert.equal(b.report[0].kos,Number(!want.v.hp),'reported KO')
 }
 for(const [k,value] of Object.entries(want.changes))assert.equal(t[k],value,'terrain '+k)
 return {role:s.role,charged:!!s.delay,immune:want.raw?.mult===0,ko:!v.hp,recharge:!!s.m.recharge,
  warning:order?.includes('knock you out'),pivot:!!want.pivot,healed:want.u.hp>s.u.hp||want.g.hp>s.g.hp||want.v.hp>s.v.hp}
}
