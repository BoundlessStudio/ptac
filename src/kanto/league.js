import {rememberTeam} from '../trainer.js'
import {canEnterLeague,leagueEncounter,pendingChoice} from './progress.js'
import {party,carryHealth,useMedicine,fit} from './care.js'
import {ending} from '../story.js'

// Each attempt battles with copies. Restarting an attempt cannot restore
// spent items to the campaign twice, or leave a half-healed team in the PC.
export const leagueKit={Potion:6,'Full Restore':6,Revive:5,Ether:2}
export const leagueContext=c=>({league:c.league.n,rematch:c.league.rematch})
export const leagueMatch=(c,ctx)=>c.league&&ctx?.league===c.league.n&&ctx.rematch===c.league.rematch
export function enterLeague(c){
 if(!canEnterLeague(c)||pendingChoice(c)||c.run||!party(c).some(fit))return false
 c.league={n:0,rematch:!!c.ending,order:c.order.slice(),squad:structuredClone(party(c)),pack:{...leagueKit}}
 return true
}
export function leaveLeague(c){
 if(!c.league)return false
 delete c.league
 return true
}
// Keep slot identity even if two partners have the same species and name.
export function leagueLead(c,index){
 const r=c.league
 if(!r||!Number.isInteger(index)||index<=0||index>=r.squad.length||!fit(r.squad[index]))return false
 for(const list of [r.squad,r.order])list.unshift(...list.splice(index,1))
 return true
}
// The order editor uses the current run's slot numbers. A fainted member
// stays exactly where it was, including when two healthy partners match.
export function leagueFormation(c,indices){
 const r=c.league
 if(!r||!Array.isArray(indices))return false
 const slots=r.squad.flatMap((m,i)=>fit(m)?[i]:[])
 if(indices.length!==slots.length||new Set(indices).size!==slots.length||indices.some(i=>!slots.includes(i)))return false
 for(const list of [r.squad,r.order]){
  const next=indices.map(i=>list[i])
  for(const [i,slot] of slots.entries())list[slot]=next[i]
 }
 return true
}
export function leagueHeal(c,index,name){
 return !!c.league&&useMedicine(c.league.squad[index],c.league.pack,name)
}
export function leagueFight(c,ctx){
 if(!Number.isInteger(ctx.league)||ctx.league<0||ctx.league>4)return
 return leagueEncounter({...c,league:{n:ctx.league,rematch:!!ctx.rematch}})
}
export function settleLeague(c,b,ctx,r){
 if(!leagueMatch(c,ctx))return
 const run=c.league
 if(b.end!=='win'){
  c.losses++
  leaveLeague(c)
  r.text='The challenge ends here. Your team and supplies have been restored to their entry state. Start again with Lorelei.'
  return
 }
 carryHealth(b,run.squad)
 run.pack={...b.bag}
 c.wins++
 c.rank=1+Math.floor(c.wins/2)
 run.n++
 if(run.n<5){
  r.text=run.n===4?'One door left. Check your team and supplies before the final match.':'Your run is saved. Check your partners before opening the next door.'
  return
 }
 if(!c.ending){
  c.ending=ending(c)
  rememberTeam(c)
  r.coins=1200;c.coins+=r.coins
  r.text='Oak has entered your winning team in the Hall of Fame.'
  r.champion=true
 }else{
  c.leagueRematches=(c.leagueRematches||0)+1
  r.text='Your title defense is recorded in the Hall of Fame.'
 }
 leaveLeague(c)
}
