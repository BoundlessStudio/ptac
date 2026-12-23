// Two independent browser profiles. Only the displayed link and code cross
// between them. Run with --all for WebKit and Firefox, --capture for layouts.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium,firefox,webkit} from 'playwright'
import jsQR from 'jsqr'
import {preview} from '../tools/server.mjs'
import {saveSlots,slotKey} from '../src/save-slots.js'
import {validSave} from '../src/saves.js'
import {save,viridian} from './kanto-path.mjs'
import {browserState} from './browser-state.mjs'
import layout from './portrait-layout.cjs'

const all=process.argv.includes('--all'),capture=process.argv.includes('--capture')
const source=process.argv.includes('--candidate')?resolve(process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist'):undefined
const server=process.env.SITE_URL?null:await preview(source)
const url=server?'http://127.0.0.1:'+server.address().port+'/':process.env.SITE_URL
const origin=new URL(url).origin
const dir='.work/save-links/screens'
const button=(p,k)=>p.locator('[data-act="'+k+'"]:visible').last()
const press=(p,k)=>button(p,k).tap()
const current=p=>p.evaluate(()=>localStorage.getItem('ptac-kanto-3-slot'))
const slots=p=>p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),saveSlots.map(slotKey))
const journey=(name,seed)=>{
 const c=viridian(4,seed)
 c.trainer.name=name;c.cityStep=5
 return {...save(c),saved:Date.now()}
}
const record=(slot,data)=>({name:slotKey(slot),value:typeof data==='string'?data:JSON.stringify(data)})
const options=(viewport,storage)=>({viewport,isMobile:false,hasTouch:true,reducedMotion:'reduce',
 storageState:{cookies:[],origins:[{origin,localStorage:storage}]}})

async function inspect(p,name,sizes){
 const before=p.viewportSize()
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(120)
  const errors=await p.evaluate(layout,'.dialog,.dialog-body,.dialog-head,.foot,.save-row,.slot-actions,.transfer-slots,.transfer-slot,.transfer-send,.transfer-summary')
  if(name==='files'||name==='in-game'){
   errors.push(...await p.evaluate(()=>{
    const issues=[]
    if(document.querySelector('#toast.on'))issues.push('A notice is obscuring the save list')
    for(const row of document.querySelectorAll('.save-row')){
     const buttons=Array.from(row.querySelectorAll('.slot-action'))
     const bounds=buttons.map(b=>b.getBoundingClientRect())
     if(bounds.some(r=>Math.abs(r.top-bounds[0].top)>1))issues.push('Wrapped controls')
     for(const b of buttons){
      const {width,height}=b.getBoundingClientRect()
      if(width<44||height<44)issues.push('Small target '+b.dataset.act)
      if(!b.getAttribute('aria-label')?.includes('Slot '))issues.push('Missing label '+b.dataset.act)
      if(innerWidth<=780){
       if(b.querySelector('span').offsetWidth||!b.querySelector('svg').getBoundingClientRect().width)issues.push('Expected only an icon '+b.dataset.act)
      }else if(!b.querySelector('span').offsetWidth)issues.push('Expected text '+b.dataset.act)
     }
    }
    return issues
   }))
  }
  if(capture||errors.length){
   mkdirSync(dir,{recursive:true})
   await p.screenshot({path:dir+'/'+p.context().browser().browserType().name()+'-'+name+'-'+width+'.png',animations:'disabled'})
  }
  assert.deepEqual(errors,[],name+' at '+width+'x'+height)
 }
 await p.setViewportSize(before)
}

async function exercise(engine){
 const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}:{}),errors=[]
 const wide={width:1280,height:800},phone={width:390,height:844}
 const data=journey('Robin & Pip',848),existing=journey('Morgan',942)
 data.c.box[0].held='Focus Sash'
 Object.assign(data.c.bag,{'Magic Balloon':1,'Eject Button':4,'Full Heal':2,Protein:3})
 assert.ok(validSave(data))
 const sender=await browser.newPage(options(wide,[record(1,data),record(2,'{damaged'),record(3,{...browserState(),saved:Date.now()})]))
 const destination=await browser.newContext({...options(phone,[record(1,existing),record(2,'{unreadable'),{name:'ptac-kanto-3-slot',value:'1'}]),isMobile:engine!==firefox})
 const receiver=await destination.newPage()
 // Keep simulated share and clipboard calls inside this disposable profile.
 await sender.addInitScript(()=>{
  window.testCopies=[]
  Object.defineProperty(navigator,'share',{value:async value=>{window.testShare=value}})
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.testCopies.push(value)}}})
 })
 const sent=[],received=[]
 for(const [page,requests] of [[sender,sent],[receiver,received]]){
  page.setDefaultTimeout(30000)
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',request=>{
   const u=new URL(request.url())
   if(u.pathname.startsWith('/api/save-links')){
    assert.equal(u.origin,origin)
    assert.equal(request.method(),'POST')
    assert.ok(!u.search&&!u.hash)
    requests.push({path:u.pathname,body:request.postData()})
   }
  })
 }
 const sizes=engine===chromium?[[320,568],[390,844],[480,320],[844,390],[1024,768],[1280,800]]:[[390,844],[844,390]]
 try{
  await sender.goto(url)
  await press(sender,'saveMenu')
  await sender.locator('.save-row').first().waitFor()
  const original=await slots(sender)
  assert.equal(await sender.locator('.save-row').count(),10)
  assert.equal(await sender.locator('.share-link').count(),2,'no share for unreadable or empty slots')
  await inspect(sender,'files',sizes)
  await press(sender,'saveLink:prepare:1')
  assert.equal(sent.length,0)
  await inspect(sender,'prepare',sizes.slice(0,2))
  await press(sender,'saveLink:create')
  await sender.locator('.transfer-url').waitFor()
  const link=await sender.locator('.transfer-url').inputValue()
  assert.equal(new URL(link).origin,origin)
  assert.match(new URL(link).hash,/^#save=[\w-]{43}$/)
  assert.equal(new URL(link).search,'')
  assert.equal(sent.length,1)
  assert.ok(!sent[0].body.includes('Robin')&&!sent[0].body.includes(new URL(link).hash.slice(6)))
  const code=(await sender.locator('.transfer-digits strong').textContent()).replace(/\s/g,'')
  assert.match(code,/^\d{6}$/)
  const pixels=await sender.locator('.transfer-send canvas').evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data))
  assert.equal(jsQR(Uint8ClampedArray.from(pixels),360,360)?.data,link)
  await inspect(sender,'sent',sizes)
  await press(sender,'saveLink:copy')
  await press(sender,'saveLink:share')
  await press(sender,'saveLink:code')
  assert.deepEqual(await sender.evaluate(()=>window.testCopies),[link,code])
  assert.deepEqual(await sender.evaluate(()=>window.testShare),{title:'Pokémon Tactics save',url:link})
  await sender.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('Blocked')}})
  await press(sender,'saveLink:copy')
  await sender.getByRole('status').filter({hasText:'Automatic copying is unavailable'}).waitFor()
  assert.equal(await sender.locator('.transfer-url').evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)),link)
  await press(sender,'saveLink:close')
  assert.deepEqual(await slots(sender),original)
  await receiver.goto(link)
  const input=receiver.locator('#transfer-code')
  await input.waitFor()
  const before=await slots(receiver)
  assert.equal(received.length,0)
  assert.doesNotMatch(await receiver.locator('.dialog-body').innerText(),/Robin|Morgan/)
  await inspect(receiver,'code',sizes)
  await input.fill('12')
  await input.press('Enter')
  await receiver.getByRole('status').filter({hasText:'six-digit'}).waitFor()
  assert.equal(received.length,0)
  if(server){
   await receiver.route('**/api/save-links/open',route=>route.abort(),{times:1})
   await input.fill(code)
   await press(receiver,'saveLink:unlock')
   await receiver.getByRole('status').filter({hasText:'connection'}).waitFor()
   assert.deepEqual(await slots(receiver),before)
  }
  await input.fill(code==='000000'?'111111':'000000')
  await press(receiver,'saveLink:unlock')
  await receiver.getByRole('status').filter({hasText:'Incorrect code'}).waitFor()
  assert.equal(await receiver.locator('.transfer-slot').count(),0)
  assert.deepEqual(await slots(receiver),before)
  const unlock=async()=>{
   await input.fill(code.slice(0,3)+' '+code.slice(3))
   await input.press('Enter')
   await button(receiver,'saveLink:pick:10').waitFor()
   assert.equal(await receiver.locator('.transfer-slot').count(),10)
  }
  await unlock()
  assert.ok((await receiver.locator('.transfer-summary').innerText()).includes('Robin & Pip'))
  await inspect(receiver,'picker',sizes)
  await press(receiver,'saveLink:pick:1')
  const text=await receiver.locator('.dialog').innerText()
  assert.match(text,/Morgan/)
  assert.match(text,/Robin & Pip/)
  await inspect(receiver,'replace',sizes.slice(0,3))
  await receiver.keyboard.press('Escape')
  await press(receiver,'saveLink:pick:2')
  assert.match(await receiver.locator('.dialog-body').innerText(),/unreadable/)
  await press(receiver,'saveLink:choose')
  await press(receiver,'saveLink:close')
  assert.equal(new URL(receiver.url()).hash,'')
  assert.deepEqual(await slots(receiver),before)
  assert.equal(await current(receiver),'1')
  await receiver.goto(link)
  await unlock()
  await press(receiver,'saveLink:pick:1')
  const other=await receiver.context().newPage()
  await other.goto(origin+'/robots.txt')
  const changed=JSON.stringify(journey('Newer',7788))
  await other.evaluate(([key,value])=>localStorage.setItem(key,value),[slotKey(1),changed])
  await other.close()
  await press(receiver,'saveLink:import')
  await receiver.locator('.transfer-warning').filter({hasText:'changed'}).waitFor()
  assert.equal((await slots(receiver))[0],changed)
  assert.match(await button(receiver,'saveLink:pick:1').innerText(),/Newer/)
  await receiver.evaluate(key=>{
   const set=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
    if(k===key){
     Storage.prototype.setItem=set
     throw new DOMException('Storage full','QuotaExceededError')
    }
    return set.call(this,k,v)
   }
  },slotKey(1))
  await press(receiver,'saveLink:pick:1')
  await press(receiver,'saveLink:import')
  await receiver.locator('.transfer-warning').filter({hasText:'storage'}).waitFor()
  assert.equal((await slots(receiver))[0],changed)
  assert.equal(await current(receiver),'1')
  assert.ok(received.every(r=>r.path.endsWith('/open')))
  await press(receiver,'saveLink:pick:10')
  await press(receiver,'saveLink:import')
  await receiver.locator('.k-world').waitFor()
  const after=await slots(receiver),copy=JSON.parse(after[9])
  assert.equal(new URL(receiver.url()).hash,'')
  assert.equal(await current(receiver),'10')
  assert.equal(after[0],changed)
  assert.deepEqual(after.slice(1,9),before.slice(1,9))
  assert.ok(validSave(copy))
  for(const k of ['trainer','box','badges','seed','bag','place','caught'])assert.deepEqual(copy.c[k],JSON.parse(original[0]).c[k])
  await receiver.reload()
  await press(receiver,'continueSlot:10')
  await receiver.locator('.k-world').waitFor()
  await press(receiver,'menu')
  await press(receiver,'saveMenu')
  await inspect(receiver,'in-game',sizes)
  await press(receiver,'saveLink:prepare:10')
  await press(receiver,'saveLink:create')
  await receiver.locator('.transfer-url').waitFor()
  await press(receiver,'saveLink:revoke')
  await receiver.locator('.save-list').waitFor()
  assert.equal(await current(receiver),'10')
  await receiver.goto(link)
  await receiver.reload()
  await input.fill(code)
  await press(receiver,'saveLink:unlock')
  await receiver.getByRole('status').filter({hasText:'expired'}).waitFor()
  assert.equal(await receiver.locator('.transfer-slot').count(),0)
  assert.deepEqual(await slots(sender),original)
  assert.deepEqual(errors,[])
  console.log(engine.name(),'passed link + QR, code gate, cancellation, updated slots, slot 10 import with held and Bag items, reload, in-game sharing and expiry.')
 }catch(error){
  for(const [name,page] of [['sender',sender],['receiver',receiver]]){
   const info=await page.locator('.dialog').first().innerText({timeout:1000}).catch(()=>null)
   if(info)console.log(name,info.replace(/\d{3}\s\d{3}/g,'[code]').slice(0,440))
  }
  console.error(errors)
  throw error
 }finally{await browser.close()}
}
try{
 for(const engine of all?[chromium,webkit,firefox]:[chromium])await exercise(engine)
}finally{server?.close()}
