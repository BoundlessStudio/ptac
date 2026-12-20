import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {journeyEvidence} from './journey-evidence.mjs'
const work=process.argv.includes('--in-progress')
const file=work?'.work/kanto/balance-preview.html':'KANTO_BALANCE.html'
const output='.work/kanto/report'
mkdirSync(output,{recursive:true})
const html=readFileSync(file,'utf8')
const report=JSON.parse(html.split('const data=')[1].split(/\r?\n/)[0])
assert.equal(report.work,work)
assert.equal(report.encounters.length,50)
if(!work)assert.equal(report.runs.length,84)
const seen=new Set()
let overall=0
for(const r of report.runs){
 const i=report.leaders.indexOf(r.leader)
 const key=journeyEvidence(r.difficulty)+'/'+r.starter+'-'+i+'.json'
 assert.ok(!seen.has(key))
 seen.add(key)
 const raw=JSON.parse(readFileSync(key,'utf8'))
 assert.equal(raw.titles.length,720)
 overall+=raw.totals.battles
 for(const [j,[id]] of report.encounters.entries())assert.deepEqual(r.pairs[j],[raw.games[id]||0,raw.losses[id]||0])
 assert.equal(r.returns,raw.totals.returns)
 assert.equal(r.retry.length,Object.keys(raw.replans||{}).length)
 for(const [order,detail] of r.retry){
  const change=raw.replans[order]
  assert.ok(change&&detail.length>25&&!detail.includes('undefined'))
  if(change.recoveries)assert.match(detail,/Revive/)
  else assert.ok(detail.endsWith('attempt '+change.attempts))
  if(change.clock)assert.match(detail,/Round 48 ended in a loss.*Pokémon Center/)
  if(change.searches?.length)assert.match(detail,/expedition/)
  if(change.partners?.length===0)assert.match(detail,/Kept the same team/)
 }
}
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
 for(const [width,height] of [[1440,900],[844,390],[768,1024],[591,625],[390,844],[320,568]]){
  const touch=width<=844
  const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const hit=id=>page.locator('#'+id)[touch?'tap':'click']()
  const number=async sel=>Number((await page.locator(sel).innerText()).replaceAll(/\D/g,''))
  const shot=async name=>{
   await page.screenshot({path:output+'/'+width+'-'+name+'.png'})
   const problems=await page.locator('html,body,main,.control,.controls,label,table,dt,dd,th,td,li,summary,button').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>[n.tagName,n.clientWidth,n.scrollWidth,n.innerText.slice(0,35)]))
   assert.deepEqual(problems,[],width+' '+name+' '+JSON.stringify(problems.slice(0,4)))
   assert.deepEqual(errors,[])
  }
  await page.goto(pathToFileURL(resolve(file)).href)
  assert.equal(await number('#battles'),overall)
  assert.equal(await number('#titles'),report.runs.length*720)
  assert.equal(await page.locator('#rows tr').count(),50)
  await shot('full')
  const r=report.runs.at(-1)
  await page.selectOption('#starter',''+r.starter)
  await page.selectOption('#leader',r.leader)
  await page.selectOption('#mode',r.difficulty)
  await page.selectOption('#group','Gym Leaders')
  assert.equal(await number('#titles'),720)
  assert.equal(await page.locator('#rows tr').count(),8)
  assert.equal(await page.locator('#rows td').count(),8)
  await page.selectOption('#sort','count')
  await page.fill('#query','Surge')
  assert.equal(await page.locator('#rows tr').count(),1)
  assert.match(await page.locator('#rows th').innerText(),/Lt\. Surge/)
  const [n,lost]=r.pairs[report.encounters.findIndex(v=>v[0]==='gym2')]
  assert.equal(await page.locator('#rows small').last().innerText(),lost.toLocaleString('en-CA')+' / '+n.toLocaleString('en-CA'))
  await shot('single')
  const downloaded=page.waitForEvent('download')
  await hit('download')
  const text=readFileSync(await (await downloaded).path(),'utf8')
  assert.match(text,/^.*"Defeats","Attempts","Retreats"\r\n"Lt\. Surge"/)
  assert.ok(text.endsWith(',"'+lost+'","'+n+'","0"\r\n'))
  await page.fill('#query','zzz')
  assert.equal(await page.locator('#rows tr').count(),0)
  assert.ok(await page.isDisabled('#download'))
  await hit('clear')
  await page.focus('#notes summary')
  await page.keyboard.press('Enter')
  assert.ok(await page.locator('#notes p').first().isVisible())
  if(await page.locator('#plans').isVisible())await page.locator('#plans summary').click()
  await shot('methods')
  await page.close()
 }
 console.log(report.runs.length,'sets ·',overall,'battles · 50 encounter records checked. Offline desktop, touch, keyboard, six sizes, filtered CSV and methods passed.')
}finally{await browser.close()}
