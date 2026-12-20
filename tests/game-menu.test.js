import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,viridian,save} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {browserState} from './browser-state.mjs'
import {menuTabs,menuKey} from '../src/game-menu.js'
import {modeBlock,modes} from '../src/challenges.js'
import {ico} from '../src/icons.js'

globalThis.__HOSTED__=true
const {screens}=await import('../src/screens.js')
const {titleModeBlock}=await import('../src/modes.js')
delete globalThis.__HOSTED__

const town=()=>({...viridian(25),cityStep:5})
const saved=data=>({slot:2,data,value:JSON.stringify(data)})
function appFor(data,front=false){
 const slot=data&&saved(data)
 return {...screens,front,c:front?null:data?.c,page:front?'title':'world',slot:2,home:!front&&!!data?.home,
  ctx:front?null:data?.ctx,b:front?null:data?.b,settings:{calls:'Balanced',music:.41,ui:.7,cries:.3,effects:.5},autosave:true,
  titleSlots:()=>({saved:slot}),player:()=>true,key:k=>k,
  dialog(page,title,body,opts){Object.assign(this,{page,title,body,opts})}}
}
const actions=html=>Array.from(html.matchAll(/data-act="([^"]+)"/g),m=>m[1])
const allModes=['club:enter:home','riverLesson',...Object.keys(modes).filter(k=>k!=='campaign').map(k=>'gameMode:'+k)]
test('each section has one tab stop, consistent names and independent keyboard navigation',()=>{
 const pages=['menu','modes','settings']
 for(const [i,key] of pages.entries()){
  const html=menuTabs(key)
  assert.equal((html.match(/role="tab"/g)||[]).length,3)
  assert.equal((html.match(/tabindex="0"/g)||[]).length,1)
  assert.ok(html.includes('id="game-tab-'+key+'" aria-selected="true"'))
  assert.ok(html.includes(ico('ModeFlags',20)))
  assert.deepEqual(actions(html),pages.filter(page=>key!==page))
  const group={querySelectorAll:()=>buttons}
  let hit,prevented
  const buttons=pages.map((page,j)=>({closest:()=>group,click:()=>{hit=j}}))
  for(const [k,index] of [['ArrowLeft',(i+2)%3],['ArrowRight',(i+1)%3],['Home',0],['End',2],['ArrowDown',null]]){
   hit=null;prevented=false
   assert.equal(menuKey({key:k,target:buttons[i],preventDefault(){prevented=true}}),index!==null)
   assert.equal(prevented,index!==null)
   assert.equal(hit,index)
  }
 }
 assert.equal(menuKey({key:'ArrowRight',target:{closest:()=>null}}),false)
})

test('map and battle menus separate campaign actions, modes and preferences without losing notices or battle controls',()=>{
 for(const data of [save(town()),browserState()]){
  const app=appFor(data),before=structuredClone(data)
  app.showMenu()
  const page=actions(app.body)
  assert.equal(app.opts.menuTabs,true)
  assert.equal(page.length,new Set(page).size)
  for(const key of ['bagView','trainer','dex','journal','club:enter:gear','saveMenu','help','returnTitle',data.home?'team':'partyNow'])
   assert.ok(page.includes(key),key)
  assert.equal(page.includes('world'),data.home)
  if(data.home)assert.match(app.body,/Viridian City/)
  else assert.deepEqual(actions(app.opts.foot),['retire','close'])
  assert.ok(!page.some(k=>allModes.includes(k)||k==='editor'||k==='settings'))
  app.modes()
  assert.deepEqual(actions(app.body).sort(),[...allModes].sort())
  assert.equal(app.opts.back,'menu')
  assert.match(app.body,/Trainer challenges.*Practice & create/s)
  app.settingsMenu('modes')
  assert.equal(app.opts.menuTabs,true)
  assert.equal(app.opts.back,'modes')
  assert.deepEqual(Array.from(app.body.matchAll(/<h3>([^<]+)<\/h3>/g),m=>m[1]),['Audio','Display & camera','Battle & adventure','Keyboard'])
  assert.ok(actions(app.body).every(k=>/^(switch:|bind:|resetKeys$)/.test(k)))
  assert.equal((app.body.match(/type="range"/g)||[]).length,4)
  assert.deepEqual(data,before)
 }
 const app=appFor()
 app.settingsMenu('mainTitle')
 assert.equal(app.opts.menuTabs,false)
})

test('title offers practice without a trainer, respects actual campaign gates and never switches profiles to unlock a mode',()=>{
 const champion=postgame(44)
 champion.cityStep=5
 for(const data of [undefined,save(fresh(4)),save(town()),save(champion),browserState(),{...save(champion),towerDraft:{picks:[]}}]){
  const app=appFor(data,true),before=structuredClone(data)
  app.modes()
  assert.equal(app.opts.back,'mainTitle')
  assert.equal(app.opts.cls,'title-modes')
  assert.deepEqual(actions(app.body).sort(),[...allModes].sort())
  assert.equal(app.c,null)
  for(const k of ['skirmish','sandbox','editor'])assert.equal(titleModeBlock(app.modeSlot,k),'')
  for(const k of ['wild','tournament','tower']){
   const check=titleModeBlock(app.modeSlot,k)
   if(!data||!data.home||data.towerDraft)assert.ok(check)
   else assert.equal(check,modeBlock(data.c,k))
  }
  assert.deepEqual(data,before)
 }
 for(const c of [{...town(),cityStep:0},{...town(),puzzle:{}},{...town(),league:{}}]){
  for(const k of ['wild','tournament'])assert.ok(titleModeBlock(saved(save(c)),k))
 }
})

test('stale slots, a paused battle, a Tower draft and a pending decision cannot be overwritten by the title shortcut',async()=>{
 const changed=appFor(save(town()),true)
 changed.modes()
 changed.titleSlots=()=>({saved:saved(save(fresh(7)))})
 changed.enterGame=assert.fail
 changed.toast=message=>assert.match(message,/save changed/)
 await changed.gameMode('tournament')
 assert.equal(changed.page,'modes')
 assert.match(changed.body,/Finish or skip/)
 const pending=town()
 const {catalogByKey}=await import('../src/story.js')
 pending.done.push(catalogByKey.fossils.n)
 for(const data of [browserState(),{...save(town()),towerDraft:{picks:[]}},save(pending)]){
  const app=appFor(data,true)
  app.enterGame=assert.fail
  app.toast=msg=>assert.match(msg,/Continue|Finish/)
  app.modes()
  for(const k of ['wild','tournament'])await app.gameMode(k)
  assert.equal(app.page,'modes')
 }
})

test('browsing modes during a Tower fight is safe, switching out requires confirmation',async()=>{
 const app=appFor(browserState('champion'))
 app.ctx={kind:'tower'}
 app.page='menu'
 let requests=0
 app.confirm=(title,text,action,back)=>{
  assert.match(title,/End your Tower/)
  assert.equal(action,'leave')
  assert.equal(back,'modes')
  requests++
 }
 app.modes()
 assert.equal(requests,0)
 assert.match(app.body,/Tower run is paused/)
 const before=structuredClone(app.c)
 for(const k of ['skirmish','editor','sandbox','tournament','campaign'])await app.gameMode(k)
 await app.modeAction('riverLesson',[])
 assert.equal(requests,6)
 assert.deepEqual(app.c,before)
})
