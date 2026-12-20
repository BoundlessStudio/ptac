// Start with the campaign as it stood at the end of the fixed comparison.
// Use the next ordinary outing, with the actual HP, clock, money and team.
// Never replay a failed roll from an earlier checkpoint.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {visit,save,verify} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {swapLeads,setOrder} from '../src/matchups.js'
import {contextOf,catalogByKey} from '../src/story.js'
import {pinTrail} from '../src/trails.js'
import {trade} from '../src/mart.js'
import {healAtCentre,prepareExpedition,revealExpedition,expedition,settle,need} from '../src/campaign.js'

const resume=c=>{
 const data=restoreSave(JSON.parse(JSON.stringify(save(c))))
 assert.ok(data)
 assert.deepEqual(data.c,JSON.parse(JSON.stringify(c)))
 return data.c
}
export function followUp(gym,backups,run,teach=()=>{}){
 const fire=gym===6,species=fire?54:50
 const center=fire?'cerulean':'vermilion',town=fire?'cinnabar':center
 const rows=[]
 for(const {checkpoint,seed} of backups){
  let c=resume(checkpoint)
  const first=c.trainer.first
  assert.deepEqual(c.badges,[])
  const row={first,seed,previous:c.expeditions,coins:c.coins,hadPartner:c.box.some(m=>m.id===species),hunts:[],matches:[]}
  function play(ctx){
   const b=run(c,ctx)
   if(!b.reward)settle(c,b,ctx)
   assert.ok(b.reward)
   verify(c,b,ctx)
   c=resume(c)
   return b.end
  }
  for(let n=0;n<8&&!c.badges.length;n++){
   visit(c,center,true)
   healAtCentre(c)
   for(const [type,max] of [['Great Ball',3],['Poké Ball',5]])while((c.bag[type]||0)<max&&trade(c,type,true,1)){}
   const before=c.expeditions
   const known=c.box.some(m=>m.id===species)
   if(!known&&c.trail!==species)assert.ok(pinTrail(c,species))
   if(!fire)visit(c,'diglett',true)
   // Healthy reserves earn EXP from a successful wild encounter. If a
   // fragile new catch keeps fainting, let the stronger partner lead the
   // next outing. Bring Psyduck back for the Gym after the Center stop.
   if(fire&&known){
    const pos=c.order.findIndex(i=>c.box[i].id===species)
    const backup=c.order.map((i,j)=>({m:c.box[i],j})).filter(t=>t.j>=2)
     .sort((a,b)=>b.m.level-a.m.level)[0]
    if(pos>=0&&pos<2&&backup&&c.box[c.order[pos]].level<backup.m.level){
     assert.ok(setOrder(c,swapLeads(c.order,pos,backup.j)))
     row.rested=(row.rested||0)+1
    }
   }
   const q=prepareExpedition(c)
   if(!known)assert.equal(q.trail,species)
   revealExpedition(c,q)
   row.hunts.push(play({expedition:expedition(c)}))
   assert.equal(c.expeditions,before+1)
   const index=c.order.findIndex(i=>c.box[i].id===species)
   if(index>=0&&!row.hadPartner&&!row.caught)row.caught=n+1
   visit(c,town,true)
   healAtCentre(c)
   const slot=fire&&first===7?1:0
   if(index>=0&&index!==slot)assert.ok(setOrder(c,swapLeads(c.order,index,slot)))
   for(const key of ['coach'+gym,'gym'+gym]){
    const mission=catalogByKey[key]
    if(c.done.includes(mission.n))continue
    healAtCentre(c)
    assert.equal(need(c,mission),'')
    teach(c,mission)
    const outcome=play(contextOf(mission))
    row.matches.push([key,outcome])
    if(outcome==='loss')break
    assert.equal(outcome,'win')
   }
  }
  row.badges=c.badges
  rows.push(row)
 }
 const completed=rows.filter(r=>r.badges[0]===gym)
 const hunts=rows.map(r=>r.hunts.length)
 console.log('Gym',gym,completed.length,'of',rows.length,'remaining teams won. Extra outings',hunts.join(','))
 writeFileSync('.work/kanto/gym-retries-'+gym+'.json',JSON.stringify(rows,null,2))
 for(const r of rows)assert.deepEqual(r.badges,[gym],JSON.stringify(r))
}
