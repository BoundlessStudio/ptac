import {field} from './combat-fixture.mjs'
import {fieldParty,fieldSave} from './kanto-fixtures.mjs'
import {wait,withReplacementChoice} from '../src/combat.js'

// Dragonair falls on a toxic cloud. A reserve's moves can also be
// unavailable on entry, e.g. after it used up its EP before recall.
export const states=['ready','empty','support','transform']
export function switchFixture({ours='ready',theirs='empty',forced=true,queued=false,exact=false,extra=false}={}){
 const team=ours==='transform'?[148,25,132,132]:[148,25,45,18]
 const enemy=[theirs==='transform'?132:1,...extra?[4]:[]]
 const {b,u,g,v,w}=field({team,enemy,fieldLimit:2,level:22})
 b.round=2;b.actions=4
 v.moves=[theirs==='transform'?'Transform':theirs==='support'?'Growl':'Vine Whip']
 v.energy=theirs==='empty'?0:6
 if(w)w.moves=['Ember']
 if(!exact){
  for(const mon of b.units.filter(p=>p.reserve)){
   mon.moves=[ours==='transform'?'Transform':ours==='support'?mon.id===45?'Synthesis':'Tailwind':mon.id===45?'Razor Leaf':'Gust']
   mon.energy=ours==='empty'?0:mon.cap
  }
 }
 if(forced){
  if(exact){u.hp=0;b.replacement=u.uid}
  else{
   // Run the knockout with the real start-of-turn, pause and continuation.
   b.cur=g.uid;g.at=0;u.hp=1;u.at=8
   b.tiles[u.i].cloud=3;u.status.poison=2
   if(!queued)withReplacementChoice(b,()=>wait(b))
  }
 }else g.at=8
 return fieldSave(b,fieldParty(22,team,22))
}
