import {variants} from './variants.js'

// All alternate meshes are reserved for hats. Save compatibility must never
// grant access to a model or change the underlying species and combat stats.
const reserved=new Set(Object.values(variants).map(([id])=>id))
export const hasVariants=id=>reserved.has(id)
export const isBaseId=id=>Number.isInteger(id)&&id>=1&&id<=151
// A battle disguise uses a base mesh only. Never use a saved hat or change
// the owner's species for capture, growth, tracking, or collection records.
export const modelId=mon=>isBaseId(mon.transformed)&&mon.original?mon.transformed:mon.id
const caps=['Original','Hoenn','Sinnoh','Unova','Kalos','Alola','Partner','World']
export function formName(n){
 if(!variants[n])return 'Standard form'
 if(n>=2511&&n<=2518)return caps[n-2511]+' cap'
 if(n>1000000)return 'Paldean · '+({1281151:'Combat',1281251:'Blaze',1281351:'Aqua'})[n]
 if(n===651||n===15051)return 'Mega X'
 if(n===652||n===15052)return 'Mega Y'
 return ({1:'Alternate form',11:'Alolan',31:'Galarian',41:'Hisuian',51:'Mega',61:'Alolan',81:'Gigantamax'})[n%100]||'Special form'
}
export const battleMotions=['idle','run','melee','cast','hit','faint','victory']
export function legacyForm(id,key){
 const spec=Number.isInteger(key)&&variants[key]
 return !!spec&&spec[0]===id&&battleMotions.every(k=>spec[1].includes(k))
}

