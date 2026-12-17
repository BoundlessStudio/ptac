import {rate,recordings} from './recordings.js'

export const titleTheme='route209'
export const towns=['vale','strand','range','fen','isles','winter','reach','crown']
export const jingles=['catch','heal','evolve']
const labels={
 route209:'Main menu',opening:'Sunbrook theme',story:'River interlude',lesson:'Practice lesson',
 prep:'Formation',wild:'Wild encounter',battle:'Trainer battle',gym:'Gym Leader',boss:'Guardian',
 danger:'Low health',victory:'Victory',defeat:'Defeat',vale:'Larkspur Vale',strand:'Azure Strand',
 range:'Redspire Range',fen:'Lantern Fen',isles:'The Cinder Isles',winter:'Glasswinter',
 reach:'Aerie Reach',crown:'The Hollow Crown',centre:'Pokémon Centre',finale:'Final battle',ending:'Epilogue'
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
 // From the title through Tamsin's last line, keep the same running
 // player. Only the first real encounter gets an entrance fanfare.
 if(ctx.opening)return titleTheme
 if(b.end==='escaped')return 'world'
 if(b.end)return b.end==='win'?'victory':'defeat'
 if(b.practice&&b.lesson!=null)return b.lesson===steps?'victory':'lesson'
 if(ctx.intro&&!ctx.read)return 'prep'
 if(b.objective==='boss'){
  if(ctx.main===31)return b.units?.some(u=>u.boss&&u.phase===3)?'encore':'showdown'
  return 'boss'
 }
 if(critical)return 'danger'
 if(isGym||ctx.kind==='gym')return 'gym'
 if(b.wild)return 'wild'
 return 'battle'
}

