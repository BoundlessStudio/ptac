import {rememberTeam} from '../trainer.js'
import {canEnterLeague,leagueEncounter,pendingChoice} from './progress.js'
import {party,carryHealth,useMedicine,fit,bagCeiling} from './care.js'
import {battleSupplies} from '../rules.js'
import {ending} from '../story.js'

// The entry Bag stays intact until the challenger wins. Title defenses
// always draw from a separate kit.
export const leagueKit={Potion:6,'Full Restore':6,Revive:5,Ether:2}
export const leagueStock=c=>c.ending?leagueKit:c.bag
export const leagueContext=c=>({league:c.league.n,rematch:c.league.rematch})
export const leagueMatch=(c,ctx)=>c.league&&ctx?.league===c.league.n&&ctx.rematch===c.league.rematch
export function enterLeague(c){
 if(!canEnterLeague(c)||pendingChoice(c)||c.run||!party(c).some(fit))return false
 c.league={n:0,rematch:!!c.ending,order:c.order.slice(),squad:structuredClone(party(c)),pack:{...leagueStock(c)}}
 if(!c.ending)c.league.supplies='bag'
 return true
}
function withKit(bag,kit){
 const stock={...bag}
 for(const [k,n] of Object.entries(kit))stock[k]=Math.min(bagCeiling,(stock[k]||0)+n)
 return stock
}
// Older challenges started with the defense kit. Add the Bag once to the
// desk and live battle separately so a mid-turn save keeps its spending.
export function restoreLeagueBag({c,b,ctx,resume}){
 const run=c.league
 if(!run||run.rematch||run.supplies!==undefined)return
 run.supplies='combined'
 run.pack=withKit(c.bag,run.pack)
 for(const slot of [{b,ctx},resume]){
  if(slot?.b&&!slot.b.reward&&leagueMatch(c,slot.ctx))slot.b.bag=withKit(c.bag,slot.b.bag)
 }
}
export function withinLeagueStock(pack,stock){
 return Object.keys(pack).length===Object.keys(stock).length&&
  Object.entries(pack).every(([k,n])=>Object.hasOwn(stock,k)&&n<=stock[k])
}
export function validLeaguePack(c){
 const {supplies,rematch,pack}=c.league
 if(supplies===undefined)return withinLeagueStock(pack,leagueKit)
 if(rematch||!['bag','combined'].includes(supplies))return false
 return withinLeagueStock(pack,supplies==='bag'?c.bag:withKit(c.bag,leagueKit))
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
  // Use any remaining loaned items first. They never enter the real Bag.
  for(const k of battleSupplies)if(c.bag[k])c.bag[k]=Math.min(c.bag[k],run.pack[k]??c.bag[k])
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
