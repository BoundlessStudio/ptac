// Browsing the map and opening the goal or weather panel in battle
// must describe the same version of this location.
import {species} from '../roster.js'
import {complete,catalogByKey} from '../story.js'

export function placeDetail(c,p,b){
 if(c&&complete(c,'flute')){
  if(p.id==='r12')return 'The pier is clear. Take the footpath straight to Lavender Town.'
  if(p.id==='r16')return 'Cycling Road is open. Ride south to Route 17.'
 }
 if(p.id==='r12'&&b?.mode==='Story'&&b.wild&&b.objective==='defeat')
  return 'Clearing the pier also opens Cycling Road on Route 16.'
 if(!c)return p.detail
 // Local paths and the remote preview describe the same point in the
 // journey. A discovery belongs to the save, even if its helper is in the PC.
 if(p.id==='viridian'&&c.badges.length){
  if(c.badges.length===8)return 'Your Earth Badge completes the set. Route 22 leads west toward the Pokémon League.'
  if(c.badges.length===7)return complete(c,'takeover')?'Viridian Gym is open. The last Badge awaits.':
   'The doors of Viridian Gym are shut. Check Officer Jenny’s investigation in the Journal.'
  const left=7-c.badges.length
  return 'Rest at the Center. '+(left===1?'One Gym remains':left+' Gyms remain')+' before Viridian.'
 }
 if(p.id==='moon'&&complete(c,'fossils'))return 'Clefairy is safe. The trail through the fossil dig leads to Route 4.'
 if(p.id==='r24'&&complete(c,'bridge'))return 'Jenny has the recruiter’s delivery list. The path beyond the bridge leads to Bill’s cottage.'
 if(p.id==='tower'){
  if(complete(c,'fuji'))return 'Mr. Fuji and Cubone are safe. Visitors leave flowers among the memorials.'
  if(complete(c,'scope'))return 'The Silph Scope reveals Cubone among the shadows. Help Mr. Fuji guide it to the light.'
 }
 if(p.id==='dojo'&&c.picks.spar){
  if(complete(c,'spar2'))return 'The Dojo has taught you both fighting styles. Hitmonlee and Hitmonchan have joined you.'
  const next=catalogByKey.spar.pick.find(id=>id!==c.picks.spar)
  return species[c.picks.spar].name+' joined you here. '+(c.badges.length<3?'Return with three Badges':'Try the other discipline')+' to train with '+species[next].name+'.'
 }
 if(p.id==='garden'&&complete(c,'trace')){
  if(complete(c,'legend151b'))return 'Mew joined you here. Oak is studying how it copied the two Ditto.'
  if(complete(c,'legend151a'))return 'Mew is back among the trees. Meet it again to earn its trust.'
  return 'Oak spotted Mew in the trees beyond the field. Look for a shadow among the leaves.'
 }
 if(p.id==='indigo'&&c.ending)return 'Your team is in the Hall of Fame. Challenge the Elite Four and defend your title.'
 if(c.opened.includes(p.id)){
  if(p.id==='rock')return 'The tunnel is lit. Follow the passage between Route 9 and Route 10.'
  if(p.id==='grove')return 'The path you cut links Celadon City and Route 3.'
  if(p.id==='seafoam')return 'The boulders are in place. Surf back to the ice cavern.'
  if(p.id==='victory')return 'The boulder is out of the way. The climb from Route 23 is open.'
 }
 return p.detail
}
