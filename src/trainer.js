// The first partner stays attached to the same member of the collection,
// even after evolution, storage and reordering the party.
import {openingTeam} from './catalog.js'
import {species} from './roster.js'

export const trainerName=s=>Array.from(String(s||'').replace(/[<>\x00-\x1f\x7f]/g,'').trim().replace(/\s+/g,' ')).slice(0,14).join('').trimEnd()
export const numberForTrainer=()=>10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000
export const firstId=c=>c.trainer?.first||25
export function firstPartner(c){
 const id=firstId(c),index=openingTeam.indexOf(id),m=c.box[index]
 let n=m?.id
 while(n&&n!==id)n=species[n]?.parent
 return n===id?m:null
}
export function choosePartner(c,selection){
 const id=selection?.first,index=openingTeam.indexOf(id)
 if(index<0||!c.order.includes(index)||c.trainer||c.wins||c.box[index]?.id!==id)return false
 const trainer={name:trainerName(selection.name),first:id,number:selection.number}
 if(!validTrainer(trainer))return false
 c.trainer=trainer
 c.order=[index,...c.order.filter(n=>n!==index)]
 c.box[index].bond=25
 return true
}
export function validTrainer(t){
 return t===undefined||!!t&&typeof t==='object'&&!Array.isArray(t)&&typeof t.name==='string'&&t.name===trainerName(t.name)
  &&openingTeam.includes(t.first)&&Number.isInteger(t.number)&&t.number>=10000&&t.number<=99999
}
export function rememberTeam(c){
 if(c.hall)return
 c.hall={day:c.day,name:c.trainer?.name||'',team:c.order.map(index=>{
  const m=c.box[index]
  return {id:m.id,level:m.level,nickname:m.nickname||'',luminous:!!m.luminous,moves:[...m.moves]}
 })}
}

