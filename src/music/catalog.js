import {rate,recordings} from './recordings.js'

export const titleTheme='route209'
export const towns=['vale','strand','range','fen','isles','winter','reach','crown']
export const jingles=['catch','heal','evolve']
const labels={
 route209:'Main menu',opening:'Pallet Town',story:'Route 1 interlude',lesson:'Practice lesson',
 prep:'Formation',wild:'Wild encounter',battle:'Trainer battle',gym:'Gym Leader',boss:'Legendary battle',
 danger:'Low health',victory:'Victory',defeat:'Defeat',vale:'Kanto Meadows',strand:'Vermilion Coast',
 range:'Mt. Moon',fen:'Lavender Town',isles:'Cinnabar Island',winter:'Seafoam Islands',
 reach:'Indigo Plateau',crown:'Saffron City',centre:'Pokémon Center',finale:'Pokémon Championship',ending:'Epilogue'
}
export const songs=Object.entries(labels).map(([id,label])=>({
 id,label,title:recordings[id].title,region:towns.indexOf(id),alternate:!!recordings[id+'-night']
}))

// Both cuts use the same performance. A listening pass includes the
// recorded outro. In play, the intro runs once before the marked repeat.
export function piece(id,afterDark=false,album=false){
 const night=!!(afterDark&&recordings[id+'-night'])
 const key=id+(night?'-night':'')
 const {title,bpm,loopStart,loopEnd,frames}=recordings[key]
 const loop=album||loopStart==null?null:loopStart/rate
 return {id,key,title,bpm,night,loop,duration:(loop==null?frames:loopEnd)/rate}
}

export function encounterMusic(b,ctx,isGym,critical,steps){
 // Keep Route 209 uninterrupted through the lab and Route 1.
 if(b.tutorial&&b.tutorial!=='forest')return titleTheme
 if(b.end==='escaped')return 'world'
 if(b.end)return b.end==='win'?'victory':'defeat'
 if(b.practice&&b.lesson!=null)return b.lesson===steps?'victory':'lesson'
 if(ctx.intro&&!ctx.read)return 'prep'
 if(ctx.league===4)return b.units.filter(u=>u.side&&u.hp).length<=2?'encore':'showdown'
 if(b.objective==='boss')return 'boss'
 if(critical)return 'danger'
 if(isGym||ctx.kind==='gym')return 'gym'
 if(b.wild)return 'wild'
 return 'battle'
}

