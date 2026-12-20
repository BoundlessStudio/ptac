import {levelMoves} from './level-moves.js'
import {abilityOf} from './abilities.js'
import {evolutionPaths} from './evolution-paths.js'
import {dex} from './species.js'
// Scale the six individual base stats to the campaign's damage and turn clocks.
const names={29:'Nidoran♀',32:'Nidoran♂',83:'Farfetch’d',122:'Mr. Mime'}
const cap=s=>s[0].toUpperCase()+s.slice(1)
const routes={
 fly:[6,12,15,16,17,18,21,22,41,42,49,81,82,83,123,142,144,145,146,149,151],
 burrow:[23,24,27,28,31,34,50,51,74,75,76,95,104,105,111,112],
 phase:[63,64,65,92,93,94,122,150],
 jump:[4,5,19,20,25,26,29,30,32,33,35,36,37,38,39,40,52,53,56,57,58,59,60,61,62,77,78,84,85,106,107,115,125,133,135,136],
 climb:[1,2,3,10,11,13,14,43,44,45,46,47,48,66,67,68,69,70,71,108,114,127,147,148]
}
const lookup=(table,id)=>Object.keys(table).find(k=>table[k].includes(id))
const evolved=id=>dex[id-1]&&dex[id-1][4]<=151?dex[id-1][4]:0
const stages=id=>evolved(id)?1+stages(evolved(id)):0
const big=[3,6,9,59,68,76,95,103,112,115,130,131,142,143,144,145,146,149,150]
export const catalog={}
for(let [id,n,h,raw,parent,rate,v,a,d,sa,sd,s] of dex){
 const name=names[id]||cap(n)
 const types=raw.split(' ').map(cap)
 const mode=lookup(routes,id)||(types.includes('Water')?'swim':'walk')
 const passive=abilityOf[id]
 const stage=stages(id)
 const rare=[144,145,146,150,151].includes(id)?3:rate<=45?2:rate<135?1:0
 const size=big.includes(id)?([6,95,130,149].includes(id)?1.65:1.31):Math.min(1.19,.86+h*.026)
 const evolutions=dex.filter(r=>r[4]===id).map(([next])=>[next,...evolutionPaths[next]])
 const kit=levelMoves[id].split('/').slice(0,4).join('/')
 catalog[id]=[name,types.join(' '),mode,passive,Math.round(43+v*.42),Math.round(5+a*.158),Math.round(4+d*.142),Math.round(55+s*.66),Math.round(5+sa*.158),kit,evolutions,stage,rare,size,Math.round(4+sd*.142)]
}
export const openingTeam=[25,4,7,1],openingFoes=[19,16,133]

