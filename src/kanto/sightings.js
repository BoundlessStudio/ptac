import {complete} from '../story.js'
export const birdSignals=[
 {id:144,approach:['r19','r20'],home:'seafoam',emblem:'Snowflake',title:'Frost on the tide',
  near:'The current is warm, but a ribbon of ice is winding toward Seafoam. A fishing boat is marooned beyond the reef.',
  here:'You free the skiff. Its captain shows you where the ice began. An immense shadow is circling the cascade, sheltering a nest from the current.',
  later:'The boat is sailing again. A single blue plume marks the path between the floes.',
  end:'The captain waves as you pass. Articuno is watching the open channel.'},
 {id:145,approach:['r10'],home:'plant',emblem:'Zap',title:'The third pulse',
  near:'The Power Plant is shut down. Even so, every third second a white flash runs down the pylons. The far bank is humming.',
  here:'The engineer opens the last breaker. Three seconds pass. Another flash! A Pokémon high above the turbines is sending the current back.',
  later:'Every three seconds the control panel still lights up. This time a second pulse follows the first.',
  end:'The warning lights have gone quiet. Zapdos left enough charge to start the emergency circuit.'},
 {id:146,approach:['r23'],home:'victory',emblem:'Flame',title:'A second sunrise',
  near:'The pass is in shadow, yet there’s an orange glow under the gate. A hiker saw a trail of hot feathers leading into Victory Road.',
  here:'You find a hiker’s lamp with its wick burnt out. A second light moves across the cavern roof. Stone cracks below the beating wings.',
  later:'The hikers have marked a safe path around the cracks. A fresh feather lies at the highest point.',
  end:'The old lamp is burning again. Moltres lit it on the flight down the pass.'}
]
export function birdSignal(c,where=c.place){
 const signal=birdSignals.find(s=>s.home===where||s.approach.includes(where))
 if(!signal)return
 const key='legend'+signal.id
 const stage=complete(c,key+'b')?'end':complete(c,key+'a')?'later':signal.home===where?'here':'near'
 return {...signal,stage,text:signal[stage],mission:key+(stage==='later'||stage==='end'?'b':'a')}
}
