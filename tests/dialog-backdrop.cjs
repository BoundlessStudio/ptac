// #modal scales up over 180 ms. Wait for its own opening transition, then
// hit-test the actual shade. Don't wait for animated children or the battle.
module.exports=async function backdropPoint(page){
 const point=await page.locator('#modal').evaluate(async m=>{
  await Promise.all(m.getAnimations().filter(a=>a.animationName==='appear').map(a=>a.finished))
  for(const [x,y] of [[2,innerHeight/2],[innerWidth/2,2],[2,2],[innerWidth-2,innerHeight-2]]){
   if(document.elementFromPoint(x,y)===m)return {x,y}
  }
 })
 if(!point)throw new Error('No exposed backdrop on '+await page.evaluate(()=>game.page))
 return point
}
