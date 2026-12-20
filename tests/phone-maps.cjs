// Stress the phone camera with distant casts, big models, high ground,
// the tactical view and both orientations on every built-in battlefield.
const fs=require('node:fs')
const dir='.work/phone-maps'
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,cmd,assert,wait})=>{
 await cmd('menu');await cmd('modes');await cmd('gameMode:sandbox')
 const {battlefields,regions}=await import('../src/boards.js')
 const ids=process.argv.slice(2).length?process.argv.slice(2).map(Number):battlefields.map(m=>m.id)
 const failures=[]
 let checks=0
 for(const id of ids){
  const name=await page.evaluate(async ({id,weather})=>{
   const o=game.setup
   o.map=id;o.teams=[[25,6,9],[143,94,95]];o.manual=true
   o.weather=weather
   o.night=[8,16,18,29,39,43,45,47].includes(id)
   await game.launchCustom()
   return game.b.name
  },{id,weather:regions[battlefields[id].region].weather})
  for(const [width,height] of [[390,844],[844,390]]){
   await page.setViewportSize({width,height})
   await wait(([w,h])=>game.stage.w===w&&game.stage.h===h&&game.stage.phone.enabled&&game.player(),[width,height])
   const result=await page.evaluate(()=>{
    const f=game.stage,{phone,b}=f
    const actor=b.units.find(u=>u.uid===b.cur)
    const opponents=b.units.filter(u=>!u.reserve&&u.side!==actor.side)
    const start={...f.pose},ids=phone.points.slice(),issues=[]
    if(f.models.size!==6||!ids.includes(actor.i))throw new Error('Missing combatants')
    const test=(key,tiles,j)=>{
     const failed=[]
     for(const i of tiles){
      const {x,y}=f.point(b.tiles[i],.035)
      if(x<0||x>f.w||y<0||y>f.h||document.elementFromPoint(x,y)!==f.canvas)failed.push([i,Math.round(x),Math.round(y)])
     }
     if(failed.length)issues.push([key,j,failed.slice(0,3)])
    }
    for(let j=0;j<5;j++){
     Object.assign(f.pose,{angle:.507+Math.PI/2*(j%4),pitch:j===4?1.52:.58})
     phone.points=ids;phone.overview=false;f.layout()
     test('actor',[actor.i],j)
     phone.overview=true;f.layout()
     test('overview',b.tiles.filter(t=>t.kind!=='void').map(t=>t.i),j)
     phone.overview=false
     for(const v of opponents){
      phone.action(f,[{type:'cast',i:actor.i,to:v.i,cells:[v.i]}])
      test('cast',[actor.i,v.i],j)
     }
    }
    Object.assign(f.pose,start);phone.points=ids;phone.overview=false;f.layout()
    return {issues,count:5*(2+opponents.length)}
   })
   checks+=result.count
   if(result.issues.length)failures.push([id,width,result.issues])
   await page.waitForTimeout(105)
   await page.screenshot({path:dir+'/'+id+'-'+width+'.png'})
  }
  console.log(id,name,checks,'camera cases',failures.length,'layouts with issues')
 }
 fs.writeFileSync(dir+'/issues.json',JSON.stringify(failures))
 assert.ok(!failures.length,JSON.stringify(failures.slice(0,2)))
 console.log('Phone focus, overview and opposing targets passed',checks,'camera checks on',ids.length,'fields.')
},390,844,require('./seeded.cjs')(483),true)
