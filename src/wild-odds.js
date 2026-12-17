import {species} from './roster.js'

// The saved campaign seed advances with world time. Derive independent
// streams from it so previews, a Charm or a changed party can't spend a throw.
export function freshSeed(){
 return globalThis.crypto?.getRandomValues(new Uint32Array(1))[0]??Math.floor(Math.random()*4294967296)
}
export function mixSeed(n){
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return (n^(n>>>16))>>>0
}
export const trailSeed=c=>mixSeed(c.seed^Math.imul(c.expeditions+1,0x9e3779b9)^Math.imul(c.region+1,0x85ebca6b))
export const rareTrailChance=.10
export const rareTrail=c=>mixSeed(trailSeed(c)^0x719c2a5d)/4294967296<rareTrailChance

// Ordinary trails start at 9% per group and reach 30% in the last region.
// Draw each slot separately so two rare species can still travel together.
export const rareSlotChance=(region,count)=>1-(1-(.09+.03*region))**(1/count)

export const shinyRates={wild:512,leader:256,event:64,legendary:4096}
export function shinyDenominator(id,leader=false,event=false){
 if(species[id].rarity===3)return shinyRates.legendary
 return event?shinyRates.event:leader?shinyRates.leader:shinyRates.wild
}
// Both rolls belong to this individual. A bonus roll never advances the
// regular stream or changes any other Pokémon's traits or palette.
export function rollShiny(denominator,regular,bonus){
 const first=regular()
 const extra=bonus?bonus():1
 return Math.min(first,extra)<1/denominator
}


