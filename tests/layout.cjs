require('./launch.cjs')(async({page,snap,cmd,assert})=>{
 const overlaps=async()=>page.evaluate(()=>{
  let names=['.mission-title','.order-strip','.tools','.vitals','.commands','.end-panel','.camera-tools','.side-tools']
  let bad=[]
  const rects=names.map(q=>document.querySelector(q)?.getBoundingClientRect())
  rects.forEach((a,i)=>{
   if(!a)return
   if(a.x<-1||a.y<-1||a.right>innerWidth+1||a.bottom>innerHeight+1)bad.push(names[i]+' outside')
   for(let j=i+1;j<rects.length;j++){
    const b=rects[j]
    if(b&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)bad.push(names[i]+' with '+names[j])
   }
  })
  return bad
 })
 const sizes=[[1920,1080],[1440,900],[1280,720],[1070,690],[1024,768],[900,600],[768,1024],[820,1180],[844,390],[720,400],[663,390],[600,900],[430,932],[390,844],[360,780],[320,640]]
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});await page.waitForTimeout(200)
  const bad=await overlaps()
  assert.deepEqual(bad,[],width+' × '+height+' HUD — '+bad.join(', '))
  if([768,844,390,320].includes(width))await snap('screen'+width)
 }
 await page.setViewportSize({width:390,height:844})
 await cmd('skills');await snap('screenSkills');await cmd('aim:Thunderbolt');await snap('screenAim');await cmd('menu');await cmd('dex');await cmd('entry:1');await snap('screenDex');await cmd('dex');await cmd('menu');await cmd('retire');await cmd('leave')
 for(let [width,height] of [[390,844],[768,1024],[1024,768],[844,390]]){
  await page.setViewportSize({width,height});await snap('map'+width)
 }
})

