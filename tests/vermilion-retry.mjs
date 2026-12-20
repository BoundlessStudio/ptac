// Ivy's 74th battle was the twelfth loss to Surge. This is the game's own
// map save, earned by tests/adventure.mjs with order 6143502. No preset win.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {auto} from '../src/ai.js'
import {encounter,contract,need,settle} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {save,verify} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'

export function vermilionMatch(c){
 const ctx=contextOf(catalogByKey.gym2)
 assert.equal(need(c,contract(c,ctx)),'')
 const b=encounter(c,ctx,'Standard')
 let n=0
 while(!b.end&&n++<240)auto(b)
 assert.ok(b.end)
 settle(c,b,ctx)
 verify(c,b,ctx)
 return save(c,b,ctx)
}

export function vermilionLoss(){
 const raw=readFileSync(new URL('fixtures/vermilion-six-badges.json',import.meta.url),'utf8')
 const {c}=restoreSave(JSON.parse(raw))
 assert.deepEqual(c.badges,[6,1,4,3,5,0])
 const attempt=vermilionMatch(c)
 assert.equal(attempt.b.end,'loss')
 return attempt
}
