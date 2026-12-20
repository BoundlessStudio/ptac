import {getLearn,learnedAt,species} from './roster.js'

// The Cerulean trail can produce a Lv. 3 Psyduck. A new catch may need
// a little training before the Reminder offers Blaine’s counter.
const duck=species[54]
export const rainLevel=learnedAt(duck.learn.indexOf('Rain Dance'),duck)
export function rainPartner(c){
 const party=c.order.map(i=>c.box[i])
 const ready=m=>m.condition!==0&&getLearn(m).includes('Rain Dance')
 if(party.some(ready))return
 const stored=c.box.find(ready)
 if(stored)return {m:stored,pc:true,ready:true}
 // Prefer the player's own catch, even if it first needs a Center visit.
 const m=party.find(v=>v.id===54)||c.box.find(v=>v.id===54)
 if(m)return {m,pc:!party.includes(m),ready:false}
}
