// The UI must guard a forfeit as long as the confirmation stays open.
import {challengeTemplate,seedLeagueProfile} from './community-fixture.mjs'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {preview} from '../tools/server.mjs'
import {applyFormat,rental} from '../src/community/design.js'
import {cardId} from '../src/community/codec.js'
import {publishable} from '../src/community/match.js'
import assert from 'node:assert/strict'

const live=process.argv.includes('--live')
const host=live?null:await preview(resolve(process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist'))
const target=live?'https://ptac.rgbknights.com/':'http://127.0.0.1:'+host.address().port+'/'
const c=applyFormat(challengeTemplate(),'Gym')
c.team=[rental(129,2)]
c.levels='Original'
const id=cardId(c)
const direct=target+new URL(publishable(c)).hash
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
try{
 const ctx=await browser.newContext({viewport:{width:1280,height:856}})
 const profile=await seedLeagueProfile(ctx)
 ctx.setDefaultTimeout(65000)
 const problems=[]
 const open=async url=>{
  const page=await ctx.newPage()
  page.on('pageerror',e=>problems.push(e.message))
  await page.goto(url)
  const find=k=>page.locator('[data-act="'+k+'"]:visible').last()
  const action=k=>find(k).click()
  return {page,action,visible:k=>find(k).waitFor(),club:k=>action('club:'+k),book:()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),profile.key)}
 }
 const a=await open(direct)
 await a.club('start')
 await a.visible('auto')
 await a.action('menu');await a.club('giveup')
 await a.visible('club:discard')
 const first=await a.book()
 assert.equal(first.records[id].attempts,1)
 assert.equal(first.records[id].losses,0)
 const b=await open(target)
 await b.action('modes');await b.club('enter:home');await b.club('resume')
 await b.visible('auto')
 await b.action('guard')
 await b.action('face:2')
 await b.visible('auto')
 await b.page.waitForFunction(([name,n])=>JSON.parse(localStorage.getItem(name)).active.tape.length>n,[profile.key,first.active.tape.length])
 // Freeze the live tab after the opponent replies. The Auto control
 // is available during that animation, before the next checkpoint.
 await b.action('menu')
 await b.visible('club:pause')
 const saved=await b.book()
 await a.page.bringToFront()
 await a.club('discard')
 await a.visible('club:resume')
 const kept=await a.book()
 assert.deepEqual(kept.active,saved.active)
 assert.deepEqual(kept.records,first.records)
 await b.page.bringToFront()
 await b.action('close')
 await b.action('auto')
 await b.page.locator('[data-render="result"] canvas').waitFor()
 const won=await b.book()
 assert.equal(won.active,undefined)
 assert.equal(won.records[id].wins,1)
 assert.equal(won.records[id].losses,0)
 assert.equal(won.records[id].attempts,1)
 assert.equal(won.profile.show.length,1)
 assert.deepEqual(problems,[])
 console.log('Two tabs, one paused match, newer turns preserved, one attempt, one victory, one Badge.')
}finally{await browser.close();host?.close()}
