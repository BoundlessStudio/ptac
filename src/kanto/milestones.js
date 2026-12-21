import {complete} from '../story.js'
import {ids,species} from '../roster.js'
import {places,localPool,whereabouts} from './atlas.js'
import {pendingChoice,worldOpen} from './progress.js'
import {healTeam,party} from './care.js'
import {grant} from './rewards.js'

const families=ids.filter(i=>!species[i].parent&&species[i].evolutions.length)
function familyMembers(id){
 return [id,...species[id].evolutions.flatMap(([n])=>familyMembers(n))]
}
const branches=families.map(familyMembers)
const habitats=places.filter(p=>p.habitat)
const recorded=(c,key)=>!!c.feats?.includes(key)
const studies={
 catalogue:c=>c.caught.length>=25,
 shine:c=>recorded(c,'shine')||c.box.some(m=>m.luminous),
 habitat:c=>habitats.some(p=>c.visited.includes(p.id)&&localPool(p).every(id=>c.caught.includes(id))),
 family:c=>branches.some(ids=>ids.every(id=>c.caught.includes(id))),
 legend:c=>[144,145,146,150,151].some(i=>complete(c,'legend'+i+'a'))
}

export const milestones={
 catalogue:['Research','Register 25 different species as Caught.'],
 shine:['Research','Discover a shiny Pokémon in the field.'],
 habitat:['Research','Catch every species in a habitat you’ve visited.'],
 family:['Research','Register a full evolution family, including its branches.'],
 legend:['Research','Earn a legendary Pokémon’s respect.'],
 safe:['Rescue','Complete an escort or rescue without a friendly Pokémon fainting.'],
 protect:['Rescue','Prevent a hit from dealing full damage to an escorted Pokémon or friendly beacon. Win that battle.'],
 freed:['Rescue','Recover a stolen Pokémon from Team Rocket.'],
 medic:['Rescue','Help the injured wild Pokémon in Viridian Forest.'],
 intercept:['Rescue','Stop the Rocket shipment at Vermilion City’s harbor or protect Zapdos at the Power Plant.'],
 flawless:['League','Defeat a trainer without a partner fainting.'],
 higher:['League','Win a trainer battle against a team with a higher top level.'],
 tactics:['League','Win a control, stealth or siege challenge.'],
 upset:['League','Win after knocking out a foe with a type advantage over your attacker.'],
 rematch:['League','Win a Gym Leader rematch.']
}
const evidence=['shine','safe','protect','freed','medic','intercept','flawless','higher','tactics','upset','rematch']
const names=Object.keys(milestones)
const safeMenu=c=>worldOpen(c)&&!pendingChoice(c)&&!c.puzzle&&!c.league
const earned=(c,k)=>studies[k]?studies[k](c):recorded(c,k)
export const featLimit=(c,org)=>c.commitment===org?40:39
export function milestoneStates(c){
 return names.map(key=>{
  const [org,label]=milestones[key],done=earned(c,key),claimed=!!c.claimedFeats?.includes(key)
  const available=worldOpen(c)&&done&&!claimed&&c.bond[org]<featLimit(c,org)
  return {key,org,label,done,claimed,available}
 })
}
export function claimFeat(c,key){
 if(!safeMenu(c)||!names.includes(key))return false
 const m=milestoneStates(c).find(t=>t.key===key)
 if(!m.available)return false
 const r={extras:[]}
 grant(c,m.org,1,r)
 ;(c.claimedFeats??=[]).push(key)
 return r.extras
}
function prove(c,key){
 if(recorded(c,key))return false
 ;(c.feats??=[]).push(key)
 return true
}
export function fieldMedicine(c){
 if(!safeMenu(c)||c.place!=='forest'||recorded(c,'medic')||!c.bag.Potion)return false
 c.bag.Potion--
 return prove(c,'medic')
}

export function noteFeats(c,b,q,r){
 if(q.tutorial||!worldOpen(c))return
 const results=[]
 if(b.units.some(u=>u.wild&&u.luminous))results.push('shine')
 if(b.end==='win'){
  const team=b.units.filter(v=>!v.side&&v.deployed&&!v.npc)
  const report=b.report?.[0]
  const safe=team.length&&!report?.faints&&!b.units.some(v=>!v.side&&!v.hp&&(v.deployed||v.npc))
  const rescue=['escort','rescue'].includes(q.objective)
  const trainer=!q.wild&&!q.edict
  if(safe&&rescue)results.push('safe')
  if(report?.protected&&['rescue','guard','escort'].includes(q.objective))results.push('protect')
  if(q.rocket&&rescue)results.push('freed')
  if(['harbor','intercept'].includes(q.key))results.push('intercept')
  if(safe&&trainer)results.push('flawless')
  const top=side=>Math.max(...b.units.filter(v=>v.side===side&&!v.npc).map(v=>v.level))
  if(trainer&&top(1)>top(0))results.push('higher')
  if(['control','sneak','siege'].includes(q.objective))results.push('tactics')
  if(report?.upset)results.push('upset')
  if(q.rematch!=null)results.push('rematch')
 }
 const fresh=results.filter(k=>prove(c,k))
 if(fresh.length)r.extras.push('Journal · '+fresh.length+' new milestone'+(fresh.length===1?'':'s'))
}

export const fieldCallAvailable=c=>c.commitment==='Rescue'&&!whereabouts(c).center&&c.rescueDay!==c.day&&safeMenu(c)
export function fieldCall(c){
 if(!fieldCallAvailable(c))return false
 const n=healTeam(party(c))
 if(!n)return false
 c.rescueDay=c.day
 return n
}
export function milestonesValid(c,{list,num,unique}){
 if(c.feats!==undefined&&(!worldOpen(c)||!list(c.feats,k=>evidence.includes(k),1,evidence.length)||!unique(c.feats)))return false
 if(c.feats?.includes('medic')&&!c.visited.includes('forest'))return false
 if(c.claimedFeats!==undefined&&(!worldOpen(c)||!list(c.claimedFeats,k=>names.includes(k)&&earned(c,k),1,names.length)||!unique(c.claimedFeats)))return false
 if(c.rescueDay!==undefined&&(c.commitment!=='Rescue'||!num(c.rescueDay,1,c.day)))return false
 return true
}
