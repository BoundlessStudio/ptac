const assert=require('node:assert/strict')
const keys=['max','attack','defense','spAttack','spDefense','speed']
function brightness(rgb){
 const [r,g,b]=rgb.match(/\d+/g).map(n=>+n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
 return .2126*r+.7152*g+.0722*b
}
module.exports=async function checkStats(page,index,top=false){
 const {derive}=await import('../src/roster.js'),{moves}=await import('../src/rules.js')
 const stats=page.locator('dl.move-stats')
 await stats.waitFor({state:'attached'})
 const info=await stats.evaluate((el,i)=>{
  const dialog=el.closest('.dialog')
  const head=dialog.querySelector('.dialog-head').getBoundingClientRect()
  const first=dialog.querySelector('.move-duel').getBoundingClientRect()
  const r=el.getBoundingClientRect()
  const cards=[...dialog.querySelectorAll('.move-duel h3')].map(e=>e.textContent.trim())
  return {
   partner:game.c.box[i??game.monIndex],cards,height:innerHeight,width:innerWidth,
   atTop:el===dialog.querySelector('.dialog-body').firstElementChild,
   visible:r.top>=head.bottom-1&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&r.bottom<=first.top+1,
   cells:[...el.children].map(c=>{
    const dt=c.querySelector('dt'),dd=c.querySelector('dd'),box=c.getBoundingClientRect()
    return {key:c.dataset.stat,hint:dt.getAttribute('aria-label'),value:Number(dd.textContent),
     lit:c.classList.contains('in-use'),top:Math.round(box.top),width:box.width,overflow:c.scrollWidth-c.clientWidth,
     bg:getComputedStyle(c.classList.contains('in-use')?c:el).backgroundColor,
     colors:[dt,dd].map(d=>getComputedStyle(d).color),label:dt.textContent}
   })
  }
 },index)
 const {partner,cards,cells,width,height}=info
 assert.equal(cards.length,2)
 const values=derive(partner)
 assert.equal(info.atTop,true)
 if(top)assert.ok(info.visible,'All six stats appear directly below the title at '+width+' × '+height)
 assert.deepEqual(cells.map(c=>c.key),keys)
 assert.deepEqual(cells.map(c=>c.label),['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed'])
 assert.equal(new Set(cells.map(c=>c.top)).size,width<=660||height<=530&&width<=1023?2:1)
 for(const c of cells){
  assert.equal(values[c.key],c.value)
  assert.ok(c.width>0&&c.overflow<=1,JSON.stringify(c))
  const relevant=cards.filter(k=>moves[k].p>0&&({Physical:'attack',Special:'spAttack'})[moves[k].category]===c.key)
  assert.equal(c.lit,relevant.length>0)
  for(const k of relevant)assert.ok(c.hint.includes(k))
  for(const color of c.colors)assert.ok((brightness(color)+.05)/(brightness(c.bg)+.05)>=4.5,'Contrast '+JSON.stringify(c))
 }
 return cells.filter(c=>c.lit).map(c=>c.key)
}
