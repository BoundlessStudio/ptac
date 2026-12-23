// Test groups as they actually deploy. This is an inactivity and safety
// audit, not a difficulty estimate. A player who only guards should lose.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {wildCase,runWild} from './kanto-wild-fixtures.mjs'
import {habitats} from './kanto-fixtures.mjs'
import {species} from '../src/roster.js'
import {preview} from '../src/planning.js'
import {active,move,unit} from '../src/combat.js'
import {ailment} from '../src/conditions.js'
import {changes} from '../src/battle-stats.js'
import {contactStatus} from '../src/abilities.js'
import {unsafeWildHit} from '../src/kanto/wild-tactics.js'

// Runs with the same campaign seed can share a color roll across habitats.
// 410 and 965 are normal wild Metapod and Paras shinies in Viridian Forest.
// Keep the original 16 reproductions and exercise both real shiny rolls.
const seeds=[43,337,331,77,369,1023,5481,410,17,104,7,1,55,29,3314,757,23821,965].slice(0,Number(process.argv[2])||4)
const report={seeds,shiny:0,responses:{},visits:0,habitats:habitats.length,runs:0,rare:0,tracked:0,finished:0,turns:0,reloads:0,moved:0,attacks:0,stationary:0,
 used:{},styles:{},danger:[],conditions:[],rest:0,counters:0,clouds:0,earlyWake:[],sameTile:[],loops:[],skippedRoute:[],incomplete:[]}
const note=(d,k)=>d[k]=(d[k]||0)+1
for(const seed of seeds)for(const full of [false,true])for(const difficulty of ['Relaxed','Standard','Expert']){
 for(const place of habitats)for(const policy of ['guard','play']){
  const sample=[place.id,seed,full,policy,undefined,difficulty]
  // An idle level 50 defender takes one damage per hit on early routes.
  // Match the party to the area so inactivity is measured at a playable level.
  const state=wildCase(...sample,{track:policy==='play',matchHabitat:true})
  const ctx=sample.join(' ')
  report.runs++
  if(state.ctx.expedition.rare)report.rare++
  if(state.b.trailUid)report.tracked++
  if(state.b.units.some(u=>u.wild&&u.luminous))report.shiny++
  if(place.id==='forest'&&[410,965].includes(seed)&&policy==='guard')
   assert.ok(state.b.units.some(u=>u.wild&&u.luminous&&u.id===(seed===410?11:46)),ctx+' natural shiny')
  const inspected=new Set()
  const trace=runWild(state,{
   limit:240,
   check(u){
    if(report.runs%11||u.turns<2||inspected.has(u.uid))return false
    inspected.add(u.uid);report.reloads++
    return true
   },
   detour:true,each(b,u,a){
    report.turns++
    if(u.notice)note(report.responses,u.notice.reason)
    if(u.turns>1)report.visits++
    if(u.wild)note(report.styles,species[u.id].style)
    if(a.i!==u.i)report.moved++
    if(!a.m){
     if(a.i===u.i)report.stationary++
     return
    }
    note(report.used,a.m.name)
    if(a.m.p>0)report.attacks++
    if(a.m.effect==='copy')return
    // Moving onto a cloud or water can change status, consume a berry
    // or activate Guts. Preview from the position the game really entered.
    const field=structuredClone({...b,events:[],log:[]}),actor=active(field)
    if(a.i!==actor.i)assert.ok(move(field,a.i))
    assert.ok(actor.hp&&active(field)===actor)
    assert.equal(actor.i,a.i)
    const p=preview(field,actor,a.m,field.tiles[a.target],a.passenger)
    const desc=[ctx,u.name,u.turns,a.m.name,a.i,a.target]
    assert.ok(p,desc.join(' · '))
    if(unsafeWildHit(field,actor,a.m,p))report.danger.push(desc)
    for(const r of p.rows){
     const v=unit(field,r.uid)
     if(v.side)for(const k of r.added){
      if(!ailment(k)&&changes[k]?.up!==false)continue
      // Intentional Rest sleep and retaliation for contact are distinct
      // from targeting a partner or sleeping the user with a powder.
      if(v===actor&&a.m.name==='Rest'&&k==='sleep'){report.rest++;continue}
      if(v===actor&&k==='poison'&&r.landing!=null&&field.tiles[r.landing].cloud>0){report.clouds++;continue}
      if(v===actor&&p.rows.some(hit=>{
       const defender=unit(field,hit.uid)
       if(defender.side===actor.side)return false
       if(defender.passive==='Synchronize'&&['poison','burn','toxic','paralysis'].includes(k)&&hit.added.includes(k))return true
       return hit.delta<0&&a.m.category==='Physical'&&contactStatus(defender.passive)===k
      })){report.counters++;continue}
      report.conditions.push([...desc,v.name,k])
     }
     if(v===actor)continue
     if(v.side&&r.delta<0)report.danger.push([...desc,v.name,r.delta])
     if(!v.side&&v.status.sleep&&r.removed.includes('sleep')&&r.delta<0&&!r.ko&&!v.status.poison&&!v.status.burn&&!b.tiles[v.i].burn)
      report.earlyWake.push([...desc,v.name])
    }
   }
  })
  if(state.b.end)report.finished++
  else report.incomplete.push(ctx)
  const histories=new Map()
  for(const r of trace){
   const chain=histories.get(r.uid)||[]
   if(r.move){
    histories.delete(r.uid)
    continue
   }
   chain.push(r)
   histories.set(r.uid,chain)
   const desc=[ctx,r.name,r.turn,r.from,r.to,r.ep,r.reason]
   if(chain.length>=3&&r.detour!=null)report.skippedRoute.push(desc)
   if(chain.length>=4&&chain.slice(-4).every(x=>x.from===x.to&&x.ep===r.ep)&&
     !chain.slice(-5,-4).some(x=>x.from===x.to&&x.ep===r.ep))report.sameTile.push(desc)
   if(chain.length===5&&new Set(chain.map(x=>x.from)).size===2)report.loops.push(desc)
  }
 }
 console.log(report.runs,difficulty,full?'postgame':'early',seed,report.turns,'wild turns',report.sameTile.length,'holds',report.loops.length,'cycles',report.danger.length,'risks',report.conditions.length,'friendly conditions')
}
console.log(report.finished,'full battles',report.reloads,'independent reloads',report.styles)
console.log('Moves',Object.keys(report.used).length,'skipped routes',report.skippedRoute.length,'early wakes',report.earlyWake.length)
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,1))
assert.equal(report.runs,seeds.length*habitats.length*12)
assert.equal(report.finished,report.runs)
if(seeds.length>=4)assert.ok(report.rare&&report.tracked)
if(seeds.length>=4)assert.equal(Object.keys(report.styles).length,6)
assert.ok(report.reloads>0&&report.visits>0)
if(seeds.length>=8)assert.ok(report.shiny&&report.responses.hit&&report.responses.help)
for(const issues of ['danger','conditions','earlyWake','skippedRoute','sameTile','loops'])assert.deepEqual(report[issues].slice(0,5),[],issues)
