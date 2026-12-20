import {complete} from '../story.js'
import {freeSpaces} from '../capacity.js'
import {createMon} from '../roster.js'
import {levelFor} from './leaders.js'
import {recruit} from './rewards.js'
import {mixSeed} from '../wild-odds.js'

// Recover an exhausted branch without depending on rental draws.
// Two different habitat visits rather than another finite chain of gifts.
export const canStudy=c=>!!c.ending&&complete(c,'eevee3')
export function studyStep(c){
 if(!canStudy(c)||c.place!=='pallet'||c.league||c.puzzle)return ''
 return !c.familyStudy?'start':c.familyStudy.length===2?'collect':'observe'
}
export function beginStudy(c){
 if(studyStep(c)!=='start')return false
 c.familyStudy=[]
 return true
}
export function noteHabitat(c,q,r){
 if(c.familyStudy&&c.familyStudy.length<2&&!c.familyStudy.includes(q.place)){
  c.familyStudy.push(q.place)
  r.extras.push('Eevee study · '+c.familyStudy.length+'/2 habitats'+(c.familyStudy.length===2?' · Return to Pallet Town':''))
 }
}
export function claimStudy(c){
 if(studyStep(c)!=='collect'||!freeSpaces(c))return false
 const m=createMon(133,levelFor(c),mixSeed(c.seed^0xee7e))
 m.met={place:'pallet',map:1,level:m.level,day:c.day,ball:''}
 recruit(c,m)
 delete c.familyStudy
 return true
}
