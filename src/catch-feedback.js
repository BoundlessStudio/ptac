import {ballCount} from './balls.js'
import {blockedCatch} from './capacity.js'
import {catchTarget,throwLimit} from './auto-catch.js'
import {exposure,projectStart,unit,where} from './combat.js'
import {incoming,orderImpact} from './planning.js'
import {dist} from './boards.js'
import {breakFree} from './action-motion.js'

// Read the selected target from Auto Catch itself. On an enemy's turn,
// display only risks. Auto may choose a new target after the turn.
export function catchWatch(app){
 const {b}=app
 if(!b.wild||b.practice||b.end||b.objective!=='defeat')return
 const target=app.auto&&!app.clubMatch&&app.c&&catchTarget(app)
 const pause=!app.auto&&!app.acting&&app.autoPause
 const attempts=target?Math.max(0,throwLimit-(app.autoThrows?.get(target.uid)||0)):0
 const rare=b.units.filter(v=>v.wild&&v.side&&v.hp&&!v.reserve&&(v.luminous||v.uid===b.trailUid))
 const orders=rare.length?incoming(b).map(o=>[o,orderImpact(b,o).hits]):[]
 const risks=[]
 for(const v of rare){
  const e=exposure(b,v,where(b,v),Math.max(v.at,b.time)),reasons=[]
  if(v.passive!=='Magic Guard'){
   if(v.status.burn)reasons.push('Burn')
   if(v.status.toxic)reasons.push('Toxic')
   else if(v.status.poison)reasons.push('Poison')
   if(v.status.bind)reasons.push('Trapped')
   if(v.status.seed)reasons.push('Leech Seed')
   if(v.passive==='Dry Skin'&&b.weather==='Sun'&&v.held!=='Utility Umbrella')reasons.push('Dry Skin in sunlight')
  }
  if(v.turns&&e.scorch)reasons.push('Scorch')
  if(v.turns&&e.poison&&!v.status.poison&&!v.status.toxic&&v.held!=='Lum Berry')reasons.push('Poison cloud')
  const fieldRisk=reasons.length>0
  let lethal=!!fieldRisk&&!projectStart(b,v).hp
  for(const [order,hits] of orders){
   const hit=hits.find(h=>h.uid===v.uid)
   if(!hit||hit.damage<=0&&!hit.added.some(s=>['burn','poison','toxic','bind','seed'].includes(s)))continue
   reasons.push(order.name+' in '+order.tick+' ticks')
   lethal||=hit.ko
  }
  if(reasons.length)risks.push({uid:v.uid,name:v.name,shiny:!!v.luminous,lethal,reasons})
 }
 risks.sort((a,b)=>Number(b.lethal)-Number(a.lethal)||Number(b.shiny)-Number(a.shiny))
 if(!target&&!pause&&!risks.length)return
 const auto=pause?'Auto paused · '+pause.reason:target?'Auto Catch · '+target.name+' · '+attempts+' left':''
 const first=risks[0]
 const warning=first?(first.shiny?'Shiny ':'Tracked ')+first.name+' · '+first.reasons[0]:''
 const tip=blockedCatch(b)?'There’s no room left for a catch.':!ballCount(b.bag)?'You’re out of Poké Balls.':'Try a ball on your turn if you’re in range.'
 const lines=risks.map(r=>(r.shiny?'Shiny ':'Tracked ')+r.name+' · '+r.reasons.join(', ')+
  (r.lethal?' can knock it out.':' can harm it.')+' '+tip)
 if(pause)lines.unshift(pause.pause)
 else if(auto)lines.unshift('Auto Catch is targeting '+target.name+'. '+attempts+' of '+throwLimit+' automatic throws left. Use Auto to take over.')
 return {uid:target?.uid,name:target?.name,attempts,risks,auto,paused:pause?.reason,warning,lines}
}

export function captureMoment(app,before,event){
 const {c,b,ctx}=app,v=unit(before,event.target)
 if(!v)return
 if(!event.success)return {title:'Broke free',note:breakFree(event).text}
 const registration=!!c&&!b.practice&&!ctx?.lab&&!ctx?.replay&&!ctx?.practice&&
  (ctx?.expedition||b.tutorial==='catch'||b.tutorial==='catch2'||b.wild&&(ctx?.main!=null||ctx?.side!=null))&&
  !c.caught.includes(v.id)&&!before.captured.some(id=>unit(before,id)?.id===v.id)
 const first=registration&&b.tutorial==='catch'
 const kind=event.shiny?'shiny':first?'first':registration?'new':'caught'
 const title=kind==='shiny'?'Shiny caught!':first?'First catch!':'Caught!'
 const note=registration?'New Pokédex entry · '+v.name:v.name
 return {title,note,kind}
}
export function witnesses(b,ev){
 const target=b.tiles[ev.to]
 return b.units.filter(v=>v.uid!==ev.target&&v.side&&v.wild&&v.hp&&!v.reserve&&
  !v.status.sleep&&!v.status.flinch&&dist(target,where(b,v))<=3)
}
