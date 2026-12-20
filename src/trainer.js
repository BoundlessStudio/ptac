// The first partner stays attached to the same member of the collection,
// even after evolution, storage and reordering the party.
import {species,createMon} from './roster.js'
export const labPartners=[1,4,7]
export const starters=[...labPartners,25]

export const trainerName=s=>Array.from(String(s||'').replace(/[<>\x00-\x1f\x7f]/g,'').trim().replace(/\s+/g,' ')).slice(0,14).join('').trimEnd()
export const numberForTrainer=()=>10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000
export const firstId=c=>c.trainer?.first||c.box[0]?.id||1
export function firstPartner(c){
 const id=firstId(c),index=0,m=c.box[index]
 let n=m?.id
 while(n&&n!==id)n=species[n]?.parent
 return n===id?m:null
}
export function choosePartner(c,selection){
 const id=selection?.first
 if(!starters.includes(id)||c.trainer||c.wins||c.done.length)return false
 const trainer={name:trainerName(selection.name),first:id,number:selection.number}
 if(!validTrainer(trainer))return false
 c.trainer=trainer
 const starter=createMon(id,5,11)
 starter.met={place:'pallet',map:1,level:5,day:c.day,ball:''}
 starter.bond=25;c.box=[starter];c.order=[0];c.seen=[id];c.caught=[id]
 return true
}
export function validTrainer(t){
 return !!t&&typeof t==='object'&&!Array.isArray(t)&&typeof t.name==='string'&&t.name===trainerName(t.name)
  &&starters.includes(t.first)&&Number.isInteger(t.number)&&t.number>=10000&&t.number<=99999
}
export function rememberTeam(c){
 if(c.hall)return
 c.hall={day:c.day,name:c.trainer?.name||'',team:(c.league?.order||c.order).map(index=>{
  const m=c.box[index]
  return {id:m.id,level:m.level,nickname:m.nickname||'',luminous:!!m.luminous,moves:[...m.moves]}
 })}
}

