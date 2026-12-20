import assert from 'node:assert/strict'
import {postgame} from './kanto-fixtures.mjs'
import {catalogByKey,contextOf} from '../src/story.js'
import {encounter} from '../src/campaign.js'
import {unit,validTarget,occupant} from '../src/combat.js'
import {moves} from '../src/rules.js'
import {dist,valid} from '../src/boards.js'

// Real map, weather, deployment and boss. Advance to just before each threshold
// with a neutral strike so we can tell the arena effect from the attack.
export function encounterFor(id,p){
 const c=postgame(),q=catalogByKey['legend'+id+p]
 if(p==='b')c.side.push(catalogByKey['legend'+id+'a'].n)
 c.place=q.place;c.region=q.region
 return encounter(c,contextOf(q))
}
export function aim(b){
 const v=unit(b,b.mark),u=b.units[0],t=b.tiles[v.i]
 u.moves=['Swift'];u.energy=u.cap;b.cur=u.uid
 const open=b.tiles.filter(s=>valid(s)&&(!occupant(b,s)||occupant(b,s)===u)&&dist(t,s)<=3)
 open.sort((a,b)=>dist(b,t)-dist(a,t))
 for(const s of open){
  u.i=s.i
  if(validTarget(b,u,moves.Swift,t))return
 }
 assert.fail('No line to the boss')
}
