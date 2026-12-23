// Reproducible motion samples for the Kanto field guide. Draw in the
// shipping renderer and record game time, independent of wall-clock speed.
import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {moves} from '../src/rules.js'
import {moveScene} from './move-scenes.mjs'
import launch from '../tests/launch.cjs'
import seed from '../tests/seeded.cjs'

const dir='preview/kanto/skills/moves'
const work='.work/kanto/moves'
for(const d of [dir,work])mkdirSync(d,{recursive:true})
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16)
const build=hash(Buffer.concat(['assets/game.js','tools/capture-moves.mjs','tools/move-scenes.mjs'].map(f=>readFileSync(f))))
const fps=24
const args=process.argv.slice(2)
const request=args.filter(s=>!s.startsWith('--'))
const scenes=Object.keys(moves).filter(m=>!request.length||request.includes(m)).map(moveScene)
assert.equal(scenes.length,request.length||Object.keys(moves).length)
// Capture the travelling part of a projectile before it breaks, and the
// landing of a ground or support effect after its release.
const phase=({style},name)=>{
 if(['Helping Hand','Soft-Boiled','Wish','Baton Pass','Tri Attack','Rock Slide','Sky Attack','Peck','Air Slash','Tackle','Jump Kick','Horn Attack','Brick Break','Rock Smash','Iron Tail','Fire Punch','Ice Punch','Sludge Bomb'].includes(name))return .24
 if(['Leech Seed','Amnesia','Haze','Fire Blast','Infestation'].includes(name))return .59
 if(['Blast Burn','Rock Wall','Sludge Wave','Earthquake','Fault line'].includes(name))return .56
 if(['Acid Spray','Mud Shot','Energy Ball','Seed Bomb','Aura Sphere','Dark Pulse','Water Pulse','Power Gem','Mystical Fire','Flame Burst','Acid','Toxic','Draining Kiss'].includes(name))return .265
 if(style==='dash'||['Rock Throw','Rock Tomb','Poison Sting','Shadow Ball','Bonemerang','Smack Down','Lunge','Pounce','Razor Leaf','Swift','Dazzling Gleam','Thunder Shock','Feint'].includes(name))return .213
 if(['Bulk Up','Calm Mind','Dragon Dance','Swords Dance','Spore','Life Dew','Ingrain','Rest','Detect','Transform','Teleport','Transpose','Nasty Plot','Substitute','Protect','Harden','Reflect','Light Screen'].includes(name))return .42
 if(['Sing','Fake Tears','Fire Spin','Waterfall','Icy Wind','Power Whip','Bubble Beam'].includes(name))return .29
 if(['shield','glow','hymn','sleep','twine','frost','breach','rock','swirl','weather','mist'].includes(style))return .56
 if(['jet','falling','stars','cinder','torch','wind','arc','wisp','bubbles','tears'].includes(style))return .34
 if(style==='cuts'||style==='rush'||style==='jaw')return .301
 if(style==='crest')return .46
 if(style==='hop')return .83
 return style==='beam'?.48:.395
}
const run=async({page,ready})=>{
 const start=Date.parse('2026-12-14T13:20:00Z')
 await page.clock.install({time:new Date(start)})
 await page.reload()
 await ready()
 await page.clock.pauseAt(new Date(start+45000))
 await page.addStyleTag({content:'#hud,#tags,#float,#toast,#modal,#term-tip{display:none!important}*{cursor:none!important}#sky{transition:none!important;animation:none!important}'})
 await page.evaluate(()=>{Object.assign(game.settings,{reduced:false,speed:1,quality:'High',grid:true,sound:false});game.autosave=false})
 const before=Date.now()
 for(const [index,{ev,s,b,n,id,who,events,resolved}] of scenes.entries()){
  const file=String(n).padStart(3,'0')
  const artifact=dir+'/'+file+'.mp4',stamp=work+'/'+file+'.json'
  if(args.includes('--resume')&&existsSync(stamp)&&existsSync(artifact)&&existsSync(dir+'/'+file+'.jpg')){
   const last=JSON.parse(readFileSync(stamp))
   if(last.name===ev.name&&last.build===build&&hash(readFileSync(artifact))===last.hash)continue
  }
  await page.evaluate(async b=>{
   await game.start(b,{kind:'sandbox'})
   game.acting=true;game.mode='none';game.redraw()
   const f=game.stage
   f.rehearsal=f.planning=f.guided=false
   f.cells('acting')
   await Promise.all([...document.querySelectorAll('#sky img')].map(im=>im.decode()))
  },b)
  const lens=await page.evaluate(({ev,n,events,resolved})=>{
   const f=game.stage,from=f.b.tiles[ev.i],to=f.b.tiles[ev.to]
   const angle=[.34,.46,.38,.29,.41][n%5],pitch=.525+.032*(n%4)
   const p={angle,pitch,x:0,y:0,zoom:1}
   const align=()=>{Object.assign(f.view,p);Object.assign(f.pose,p);f.layout()}
   const poses=events.filter(e=>e.type==='walk').map(e=>f.b.tiles[e.path.at(-1)])
   const end=[to,...poses].sort((a,b)=>b.x-a.x)[0]
   const width=Math.max(6.1,Math.abs(end.x-from.x)+3.9)
   p.zoom=f.widthAt(p)/width;align()
   const line=()=>[f.point(from,.52),f.point(end,.56)]
   const [a,t]=line()
   p.x+=(a.x+t.x)/(2*f.w)-.5;p.y+=.49-(a.y+t.y)/(2*f.h);align()
   game.filmDone=false
   const onscreen=f.b.units
   for(const next of resolved.units){
    const prev=onscreen.find(v=>v.uid===next.uid)
    if(prev)Object.assign(prev,next)
    else onscreen.push(next)
   }
   Object.assign(f.b,resolved,{units:onscreen})
   game.filmCast=f.animate(events).then(()=>{game.filmDone=true})
   return {on:line().every(v=>v.x>f.w*.12&&v.x<f.w*.88&&v.y>f.h*.14&&v.y<f.h*.86),count:f.models.size}
  },{ev,n,events,resolved})
  assert.ok(lens.on&&lens.count===4,ev.name+' framing '+JSON.stringify(lens))
  const frames=[],stop=Math.ceil((s.duration+600)*fps/1000),peak=Math.round((195+s.duration*phase(s,ev.name))*fps/1000)
  for(let i=0;i<stop||i<85&&!await page.evaluate(()=>game.filmDone);i++){
   await page.clock.runFor(Math.round(1000*(i+1)/fps)-Math.round(1000*i/fps))
   if(i===peak){
    const seen=await page.evaluate(name=>{
     const f=game.stage,g=f.scene.getObjectByName('Skill · '+name)
     return !!(g?.visible&&g.children.some(o=>o.visible))
    },ev.name)
    assert.ok(seen,ev.name+' missing effect')
   }
   frames.push(await page.screenshot({type:'jpeg',quality:93,timeout:25000}))
  }
  await page.clock.runFor(660)
  assert.ok(await page.evaluate(()=>game.filmDone&&!game.stage.scene.children.some(g=>g.name.startsWith('Skill · '))),ev.name+' cleanup')
  const render=spawnSync('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-',
   '-an','-pix_fmt','yuv420p','-threads','2','-c:v','libx264','-crf','18','-preset','veryfast',
   '-metadata','title='+who+' · '+ev.name+' · '+b.name,'-movflags','+faststart',artifact],{input:Buffer.concat(frames),windowsHide:true})
  assert.equal(render.status,0,ev.name+' '+render.stderr?.toString())
  writeFileSync(dir+'/'+file+'.jpg',frames[peak])
  const meta={name:ev.name,who,id,map:b.id,field:b.name,cells:ev.cells.length,n,peak,stop:frames.length,fps,hash:hash(readFileSync(artifact)),build}
  writeFileSync(stamp,JSON.stringify(meta))
  console.log(index+1+'/'+scenes.length,ev.name,who,b.name,frames.length+' frames',Math.round((Date.now()-before)/1000)+'s')
 }
}
await launch(run,960,540,seed(791))
