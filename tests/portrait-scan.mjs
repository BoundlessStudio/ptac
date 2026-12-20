// Run against the shipped UI without a test hook. Inspect the rendered
// boxes before each input. This also covers panels that have no screenshot.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
function scan(){
 const issues=[],groups={}
 let pokemon=0,people=0
 for(const img of document.querySelectorAll('.face>img.sheet-image,.person>img.sheet-image')){
  const el=img.parentElement
  if(!el.offsetWidth||getComputedStyle(el).visibility==='hidden')continue
  const cast=el.classList.contains('person'),cols=cast?6:13,rows=cast?4:12
  if(cast)people++
  else pokemon++
  const w=el.clientWidth,h=el.clientHeight,sw=img.offsetWidth,sh=img.offsetHeight
  const x=Math.round(-img.offsetLeft*cols/sw),y=Math.round(-img.offsetTop*rows/sh)
  const key=(cast?'trainer ':'partner ')+(el.parentElement.classList[0]||el.parentElement.tagName)
  groups[key]=(groups[key]||0)+1
  // Rasterized subpixel widths can differ by one CSS pixel at fractional zoom.
  const size=Math.abs(el.offsetWidth-el.offsetHeight)<=1&&w>0&&h>0
  const cropped=img.offsetParent===el&&['clip','hidden'].includes(getComputedStyle(el).overflow)
  const dimensions=Math.abs(sw-cols*w)<=Math.ceil(cols/2)&&Math.abs(sh-rows*h)<=Math.ceil(rows/2)
  const cell=x>=0&&x<cols&&y>=0&&y*cols+x<(cast?24:151)&&
   Math.abs(img.offsetLeft+x*sw/cols)<=1&&Math.abs(img.offsetTop+y*sh/rows)<=1
  if(!size||!cropped||!dimensions||!cell)issues.push({
   key,screen:el.closest('[role="dialog"]')?.getAttribute('aria-label')||document.querySelector('.mission-title')?.innerText,
   control:el.closest('[data-act]')?.dataset.act,size,cropped,dimensions,cell,w,h,sw,sh,x,y
  })
 }
 return {pokemon,people,groups,issues}
}
export function portraitScan(page,out,log){
 const totals={controls:0,pokemon:0,people:0,groups:{},issues:[]}
 const seen=new Set()
 return {
  async inspect(target){
   await target.waitFor({state:'visible'})
   const row=await page.evaluate(scan)
   totals.controls++
   totals.pokemon+=row.pokemon
   totals.people+=row.people
   for(const [k,v] of Object.entries(row.groups))totals.groups[k]=(totals.groups[k]||0)+v
   for(const issue of row.issues){
    const id=[issue.key,issue.w,issue.h,issue.size,issue.cropped,issue.dimensions,issue.cell].join('/')
    if(seen.has(id))continue
    seen.add(id)
    log('Portrait layout',issue)
    totals.issues.push(issue)
    if(totals.issues.length<=16)await page.screenshot({path:join(out,'portrait-error-'+totals.issues.length+'.png')})
   }
  },
  report(){
   writeFileSync(join(out,'portraits.json'),JSON.stringify(totals,null,2))
   log(totals.controls,'inputs,',totals.pokemon,'Pokémon and',totals.people,'people in',Object.keys(totals.groups).length,'portrait layouts.')
   assert.ok(totals.pokemon&&totals.people)
   assert.deepEqual(totals.issues,[])
  }
 }
}
