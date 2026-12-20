// Three repeatable expeditions. No mission outcomes or earnings are scripted.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {playJourney} from './kanto-player.mjs'
import {requests,storyline} from '../src/story.js'
const runs={
 Research:{id:1,pick:19,extra:true},
 Rescue:{id:7,pick:69,order:[4,3,1,5,6,2,0],difficulty:'Expert',late:true,profile:'prepared'},
 League:{id:4,pick:69,order:[2,4,6,0,5,3,1],profile:'natural'}
}
const route=process.argv[2]||'Research'
assert.ok(Object.hasOwn(runs,route))
const post=process.argv.includes('--all')
const out='.work/trainer/reports/journeys'+(post?'-all':'')
fs.mkdirSync(out,{recursive:true})
const {c,log}=playJourney({...runs[route],route,post,out,leagueStudy:post,archive:process.argv.includes('--snapshots')})
assert.equal(c.done.length,storyline.length)
if(post)assert.equal(c.side.length,requests.length)
assert.equal(c.ending,route)
console.log({starter:log.id,champion:c.ending,badges:c.badges.length,missions:log.done,requests:log.side,battles:log.battles.length,actions:log.battles.reduce((n,v)=>n+v.turns,0),lost:log.lost})
