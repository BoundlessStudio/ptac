// Exact half point on Route 1. Open a legal saved position, inspect the
// guide, then try both adjacent rolls using only public battle controls.
import assert from 'node:assert/strict'
import {fieldParty} from './kanto-fixtures.mjs'
import {clear,visit,verify,save} from './kanto-path.mjs'
import {prepareExpedition,revealExpedition,expedition,encounter} from '../src/campaign.js'
import {move} from '../src/combat.js'
import {completeControls,fit} from './ipad-checks.mjs'
import {pairedBattle} from './ipad-battle.mjs'

const edge=Math.ceil(59*2**32/100)
const seed=roll=>Math.imul(roll-1013904223,4276115653)>>>0
function checkpoint({roll}){
 const c=fieldParty(0)
 for(const i of [0,1])for(const k of ['coach','gym'])clear(c,k+i)
 visit(c,'r1')
 for(const m of c.box)m.level=20
 Object.assign(c,{hour:8,day:5,seed:0})
 revealExpedition(c,prepareExpedition(c))
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 const v=b.units.find(x=>x.wild&&x.id===16)
 assert.deepEqual([v.uid,v.i,v.max,v.level,b.weather],[5,42,124,20,'Clear'])
 v.hp=51
 b.seed=seed(roll)
 assert.equal((Math.imul(b.seed,1664525)+1013904223)>>>0,roll)
 assert.ok(move(b,37))
 verify(c,b,ctx)
 return save(c,b,ctx)
}
const cases=[
 {old:true,key:'under',roll:edge-1},
 {old:false,key:'under',roll:edge-1},
 {old:false,key:'over',roll:edge}
]
await pairedBattle('capture',cases,checkpoint,async({page,item,press,read,photo,data})=>{
 const {old,roll}=data
 const before=await read()
 assert.deepEqual([before.cur,before.seed,before.units[0].i,before.units[4].hp,before.bag['Poké Ball']],[1,seed(roll),37,51,10])
 for(const key of ['capture','aim:Poké Ball','aimAt:5'])await press(key)
 await item('confirm').waitFor()
 const expected=old?58:59
 data.prediction=(await item('confirm').innerText()).trim()
 assert.equal(data.prediction,'Throw · '+expected+'%')
 const target=page.locator('.aim-panel [data-hit="5"]:visible')
 assert.match(await target.innerText(),/Pidgey/)
 assert.ok((await target.innerText()).includes(expected+'%'))
 assert.equal(await target.locator('strong small').innerText(),'51 / 124 HP')
 // The original portrait panel ends halfway through the target row. A
 // viewport check or reading its text still passes behind the ball grid.
 // Inspect all edges before a touch can scroll the row into view.
 const {width,height}=page.viewportSize()
 if(old&&width<height){
  await assert.rejects(()=>completeControls(target,1),{code:'ERR_ASSERTION',message:/clipped by tactics-scroll/})
 }else await completeControls(target,1)
 await completeControls(page.locator('.throw-options button:visible'),3)
 await fit(page,'.aim-panel,.aim-panel .confirm,.aim-panel [data-hit="5"]')
 await photo('.aim-panel .confirm')
 await press('catchDetails')
 const info=await page.getByRole('dialog').innerText()
 assert.ok(info.includes('51 / 124 HP'))
 assert.match(info,/58\.50? points → /)
 assert.ok(info.includes('points → '+expected+'%'))
 await press('close')
 await item('confirm').waitFor()
 assert.deepEqual(await read(),before,'Inspecting the catch must preserve the exact roll')
 await press('confirm')
 const caught=!old&&roll<edge
 if(caught){
  // This trainer already has two Badges. Oak's first-catch dialog is
  // reserved for beginners. Check the player's own return path instead.
  await item('move').waitFor()
  assert.equal((await item('runWild').innerText()).trim(),'Run · Keep 1')
  await press('runWild')
  const dialog=page.getByRole('dialog')
  assert.equal((await dialog.locator('.wild-catches').innerText()).trim(),'Pidgey')
  assert.match(await dialog.innerText(),/Used from your Bag · 1 × Poké Ball/)
  await press('back')
  await item('move').waitFor()
 }else{
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b?.log.some(l=>l.includes('Pidgey broke free')))
  await item('move').waitFor()
 }
 const after=await read()
 assert.equal(after.bag['Poké Ball'],9)
 assert.deepEqual(after.captured,caught?[5]:[])
 if(caught)assert.deepEqual([after.units[4].caughtIn,after.units[4].caughtRound,after.units[4].caughtUnhurt],['Poké Ball',1,false])
 assert.equal(after.log.some(l=>l.includes('Pidgey broke free')),!caught)
 data.end=caught?'caught':'broke free'
})
