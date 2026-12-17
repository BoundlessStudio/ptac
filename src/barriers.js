// A fort uses the normal beacon HP budget. Its outer 40% is elemental.
// Only authored missions opt in. An existing siege save stays single-stage.
import {affinity,types} from './rules.js'

export const barriers={
 Water:{sky:'Rain',after:'Sun',event:'The tide gate opened and the clouds parted.'},
 Fire:{sky:'Sun',after:'Rain',event:'The pumps released a shower of cooling water.'},
 Ice:{sky:'Snow',after:'Sun',event:'The frost melted off the furnace vents.'},
 Electric:{sky:'Thunder',after:'Clear',event:'The signal went silent and the lightning stopped.'},
 Rock:{sky:'Sandstorm',after:'Clear',event:'The gate opened and the dust settled.'},
}
for(const [type,info] of Object.entries(barriers))info.weak=types.filter(m=>affinity(m,[type])>1)
export const stronghold=type=>({barrier:type,weather:barriers[type].sky})
export const coreMax=b=>Math.floor(3*b.goalMax/5)
export const barrierUp=b=>!!b.barrier&&(b.goalMax==null||b.goalHP>coreMax(b))
export const layerHP=b=>barrierUp(b)?b.goalHP-coreMax(b):b.goalHP
export const layerLabel=b=>barrierUp(b)?b.barrier+' barrier':'Beacon'
export function barrierTip(b){
 const {after,weak}=barriers[b.barrier]
 if(!barrierUp(b))return 'The '+b.barrier+' barrier is down. The beacon has no type. An adjacent defender halves the damage it takes.'
 return weak.join(' or ')+' moves are super effective. Other damaging moves work too. Break the barrier to bring '+after+' weather, then hit the beacon. An adjacent defender halves damage to the beacon.'
}

