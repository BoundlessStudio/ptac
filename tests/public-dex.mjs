// Continue a real League-winning save through its outstanding Pokédex
// entries. Use the regular browser interface for every swap, sale, capture
// and evolution. A failed run can resume at the last earned checkpoint.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {ids,species,canEvolve} from '../src/roster.js'
import {requests} from '../src/story.js'
import {places,landmarks,localPool} from '../src/kanto/atlas.js'
import {travelPlan} from '../src/kanto/travel.js'
import {trackable} from '../src/trails.js'
import {guideFor} from '../src/traversal.js'
import {capacity} from '../src/mart.js'

// Train until the actual next evolution, which can take until Lv. 55.
// Partners in the PC do not receive battle XP. Keep the earned family
// member in a reserve slot until it can evolve, even after a reload.
export function trainingReserves(c){
 const pending=new Set(ids.filter(id=>!c.caught.includes(id)&&!trackable(id)))
 const students=new Map()
 for(const [index,m] of c.box.entries()){
  if(!species[m.id].evolutions.some(([to,method,level])=>pending.has(to)&&method==='Level'&&m.level<level))continue
  const prior=students.get(m.id)
  if(prior===undefined||c.box[prior].level<m.level)students.set(m.id,index)
 }
 return [...students.values()].slice(0,2)
}

export async function registerAll(game,{home,battle,trail,callFromPC}){
 const {page,cmd,wait,journey,checkpoint,map,reload,visit,shot,history,log,out}=game
 const start=await journey()
 assert.ok(start.ending&&start.side.length===requests.length,'Use --postgame to finish the story and all partner quests first.')
 assert.equal(start.visited.length,places.length)
 const missing=c=>ids.filter(id=>!c.caught.includes(id))
 const byIndex=(c,id)=>c.box.findIndex(m=>m.id===id)
 const unfinished=c=>missing(c).filter(id=>!trackable(id))
 const stage=c=>unfinished(c).map(id=>byIndex(c,species[id].parent)).filter(i=>i>=0)
 const areas=places.filter(p=>localPool(p).length)
 const firstBattle=history.length
 const firstCount=start.caught.length
 const progress=async()=>log('Pokédex', (await journey()).caught.length+'/151,',history.length-firstBattle,'more expeditions')
 await progress()
 await cmd('menu');await cmd('settings')
 await page.locator('[data-opt="autoCatch"]').selectOption('Unregistered')
 await cmd('back');await cmd('world');await map()
 async function buy(name,tab,n=1){
  const c=await journey()
  assert.ok(capacity(c,name,true)>=n,'Cannot afford '+name+' at '+c.coins+' ₽')
  await cmd('shop');await cmd('shop:'+tab)
  if(n===1)await cmd('buy:'+name)
  else{
   assert.equal(n,10)
   await cmd('quantity:'+name);await cmd('cartSet:10');await cmd('cartConfirm')
  }
  await cmd('back');await map()
  const after=await journey()
  assert.equal(after.bag[name],(c.bag[name]||0)+n)
  if(n===10)assert.equal(after.bag['Premier Ball'],(c.bag['Premier Ball']||0)+1)
 }
 async function prepare(){
  await home()
  // The other starters, the fossils and Eevee are genuine quest rewards.
  // Evolve eligible partners in storage as well as those in the party.
  for(const id of missing(await journey())){
   const c=await journey()
   const parent=species[id].parent,i=byIndex(c,parent)
   if(i<0)continue
   const options=species[parent].evolutions
   const path=options.findIndex(([to])=>to===id)
   if(path<0)continue
   const e=options[path],m=c.box[i]
   if(e[1]==='Item'&&!canEvolve(m,e,c)){
    if(trackable(id)&&c.coins<1800)continue
    await buy(e[2],'Stones')
   }else if(!canEvolve(m,e,c))continue
   const active=c.order.includes(i)
   await cmd('partyHome')
   if(!active){
    await cmd('team:box')
    await page.locator('[data-opt=pcSearch]').fill(species[parent].name)
   }
   await cmd('detail:'+i)
   await cmd('evolve:'+path);await cmd('evolveYes:'+path)
   await cmd('profile:bio')
   await cmd(active?'team:party':'team:box')
   await cmd('world');await map()
   const after=await journey()
   assert.equal(after.box[i].id,id)
   assert.ok(after.caught.includes(id))
   assert.deepEqual(after.order,c.order)
   log(species[parent].name,'evolved into',species[id].name,'in',active?'the party':'the PC')
   await checkpoint()
  }
  const c=await journey()
  // Train one or two low-level partners in the reserves to satisfy their
  // evolution requirements before the last wild catch.
  const students=trainingReserves(c)
  for(const i of students){
   const {order}=await journey()
   if(order.includes(i))continue
   const slot=order.findLastIndex((j,pos)=>pos>=4&&!students.includes(j))
   assert.ok(slot>=4)
   await callFromPC(i,slot)
  }
 }
 async function resupply(){
  for(const name of ['Quick Ball','Ultra Ball','Great Ball']){
   const c=await journey()
   if((c.bag[name]||0)>=4)continue
   if(name==='Quick Ball'&&c.coins<2300)continue
   if(name==='Ultra Ball'&&c.coins<1650)continue
   if(capacity(c,name,true)>=10)await buy(name,'Supplies',10)
  }
 }
 for(let run=0;run<500&&missing(await journey()).length;run++){
  await prepare()
  const c=await journey()
  if(!missing(c).length)break
  await resupply()
  const target=missing(c).filter(trackable)
  if(!target.length)assert.ok(stage(c).length,'Cannot obtain '+missing(c).map(n=>species[n].name))
  // Keep following an open lead. Otherwise prefer a site with several
  // unregistered species. Use only earned returns, including failed catches.
  const id=target.includes(c.trail)?c.trail:target.includes(39)?39:target[0]
  if(id&&c.trail!==id)await trail(id)
  if(!id&&c.trail)await trail(c.trail)
  assert.equal((await journey()).trail,id)
  const rank=p=>localPool(p).filter(n=>target.includes(n)).length*10+Number(p.center)+Number(c.place===p.id)
  const habitat=id?areas.filter(p=>localPool(p).includes(id)&&!travelPlan(c,p.id).blocked).sort((a,b)=>rank(b)-rank(a))[0]:landmarks.viridian
  assert.ok(habitat,'Missing habitat for '+id)
  await visit(habitat.id,guideFor(c,'fly')?'fly':'walk')
  await cmd('explore');await wait('deploy')
  await battle('hunt-'+habitat.id)
  const after=await journey()
  const fresh=after.caught.filter(n=>!c.caught.includes(n))
  if(fresh.length)log('Pokédex',after.caught.length+'/151',fresh.map(n=>species[n].name).join(', '))
  assert.ok(after.caught.length>=c.caught.length)
  assert.equal(after.bag['Master Ball'],start.bag['Master Ball'])
  if(run%10===9)await reload('.k-world')
 }
 const final=await journey()
 await progress()
 assert.deepEqual(final.caught.toSorted((a,b)=>a-b),ids)
 assert.deepEqual(final.seen.toSorted((a,b)=>a-b),ids)
 assert.deepEqual(final.hall,start.hall)
 await checkpoint()
 await reload('.k-world')
 await cmd('dex');await wait('diploma')
 assert.equal(await page.locator('[data-act="diploma"]:visible').count(),1)
 await page.locator('[data-opt=dexStatus]').selectOption('Missing')
 assert.match(await page.locator('.complete-area').innerText(),/Your Shiny Charm is active/)
 await shot('complete-kanto')
 await page.locator('[data-opt=dexStatus]').selectOption('Shiny')
 assert.match(await page.locator('.shiny-guide').innerText(),/Shiny Charm active\. Every wild Pokémon gets two rolls/)
 await shot('shiny-charm')
 await cmd('diploma')
 const art=await page.locator('.diploma-art').textContent()
 assert.match(art,/151 Pokémon species\s*in the Kanto Pokédex/)
 await shot('kanto-diploma')
 const [file]=await Promise.all([page.waitForEvent('download'),cmd('saveDiploma')])
 await file.saveAs(join(out,'trainer-diploma.png'))
 await page.keyboard.press('Escape')
 await cmd('world');await map()
 assert.deepEqual(await journey(),final)
 await checkpoint()
 log('Pokédex and diploma verified,',firstCount,'to 151 in',history.length-firstBattle,'more expeditions.')
}
