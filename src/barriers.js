// A fort uses the normal beacon HP budget. Its outer 40% is elemental.
// Only authored missions opt in. Ordinary siege maps use a single beacon.
import {list} from './kanto/wording.js'
import {affinity,types} from './rules.js'

export const barriers={
 Water:{sky:'Rain',after:'Sun',target:'the Silph Co. transmitter console',result:'Transmitter disabled',event:'The rain cleared. Sunlight fell across the transmitter console.'},
 Fire:{sky:'Sun',after:'Rain',target:'the furnace in Pokémon Mansion',result:'Mansion furnace shut down',event:'Rain cooled the furnace in Pokémon Mansion.'},
 Ice:{sky:'Snow',after:'Sun',target:'Blaine’s heat sensor',result:'Heat sensor offline',event:'Sunlight melted the ice around Blaine’s heat sensor.'},
 Electric:{sky:'Thunder',after:'Clear',target:'the lift generator in the Rocket Hideout',result:'Rocket lift disabled',event:'The lightning stopped. The lift generator is still running!'},
 Rock:{sky:'Sandstorm',after:'Clear',target:'the machine in Cerulean Cave',result:'Cave machine shut down',event:'The dust settled around the machine in Cerulean Cave.'},
}
for(const [type,info] of Object.entries(barriers))info.weak=types.filter(m=>affinity(m,[type])>1)
export const stronghold=type=>({barrier:type,weather:barriers[type].sky})
export const coreMax=b=>Math.floor(3*b.goalMax/5)
export const barrierUp=b=>!!b.barrier&&(b.goalMax==null||b.goalHP>coreMax(b))
export const layerHP=b=>barrierUp(b)?b.goalHP-coreMax(b):b.goalHP
export const layerLabel=b=>barrierUp(b)?b.barrier+' barrier':'Beacon'
export function barrierTip(b){
 const {after,weak,target}=barriers[b.barrier]
 const marker='The red beacon marks '+target+'. '
 if(!barrierUp(b))return marker+'The '+b.barrier+' barrier is down. The beacon has no type. A defender beside it halves the damage it takes.'
 return marker+list(weak,'or')+' moves are super effective. Other attacks work too. Breaking the barrier brings '+({Clear:'clear skies',Sun:'sunshine',Rain:'rain'})[after]+'. A defender beside the beacon halves damage to it.'
}

