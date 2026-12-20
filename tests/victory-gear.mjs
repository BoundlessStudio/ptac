// Earned offline in the desktop journey test, approaching Victory Road
// with eight Badges. Play the approach and the actual rival battle.
import fs from'node:fs'
import {restoreSave} from '../src/saves.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {puzzleMove} from '../src/kanto/travel.js'
import {visit,save,verify} from './kanto-path.mjs'
import {prepare} from './kanto-pregame.mjs'
import {encounter,settle,healAtCentre} from '../src/campaign.js'
import {auto} from '../src/ai.js'
import {invariant} from './battle-invariants.mjs'

const fixture=new URL('./fixtures/pikachu-road.json',import.meta.url)
export function roadFight(c,challenge=contextOf(catalogByKey.summit)){
 const b=encounter(c,challenge,'Standard')
 for(let turn=0;turn<500&&!b.end;turn++){b.events=[];auto(b)}
 invariant(b)
 if(!b.end)throw Error('Unfinished battle on Victory Road')
 return b
}
export function road(){
 const {c}=restoreSave(JSON.parse(fs.readFileSync(fixture)))
 const tips={swaps:0,lessons:0}
 const gate=contextOf(catalogByKey.gate),ctx=contextOf(catalogByKey.summit)
 puzzleMove(c,'right');puzzleMove(c,'right')
 visit(c,'victory',true)
 prepare(c,gate,'Standard',tips)
 const b=roadFight(c,gate)
 if(b.end!=='win')throw Error('The approach to Victory Road failed')
 settle(c,b,gate)
 verify(c)
 visit(c,c.lastCenter,true)
 healAtCentre(c)
 visit(c,'victory',true)
 prepare(c,ctx,'Standard',tips)
 return {c,ctx}
}
export function lostRoad(withVoltorb=false){
 const {c,ctx}=withVoltorb?{
  c:restoreSave(JSON.parse(fs.readFileSync(new URL('./fixtures/voltorb-road.json',import.meta.url)))).c,
  ctx:contextOf(catalogByKey.summit)
 }:road()
 const b=roadFight(c)
 if(b.end!=='loss')throw Error('This route no longer reproduces a rival loss')
 settle(c,b,ctx)
 verify(c,b,ctx)
 return save(c,b,ctx)
}
