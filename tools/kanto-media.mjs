// Offline Kanto showcase. All assets live beside the original clips.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {color,moves,moveTiming,moveInfo} from '../src/rules.js'
import {species,ids} from '../src/roster.js'
import {moveNote} from '../src/move-guide.js'
import {typeIcon} from '../src/ui.js'
import {ico} from '../src/icons.js'
import {moveScene} from './move-scenes.mjs'

const root='preview/kanto'
const read=path=>readFileSync(path,'utf8')
const bytes=f=>readFileSync(f)
const embed=path=>'data:'+(path.endsWith('.woff2')?'font/woff2':path.endsWith('.svg')?'image/svg+xml':'image/webp')+';base64,'+bytes(path).toString('base64')
const hash=f=>createHash('sha256').update(bytes(f)).digest('hex').slice(0,16)
const json=obj=>JSON.stringify(obj).replaceAll('<','\\u003c')
const file=i=>String(i).padStart(3,'0')
const args=process.argv.slice(2)
const partial=args.includes('--proof')
function render(name,to,vars){
 const template=read('tools/showcase/'+name+'.html')
 const content=template.replace(/\{\{([a-zA-Z0-9.-]+)\}\}/g,(_,v)=>{
  if(v.startsWith('asset.'))return embed('assets/'+v.slice(6))
  if(v.startsWith('ico.'))return ico(v.slice(4),18)
  if(v in vars)return vars[v]
  throw Error('Missing '+v)
 })
 assert.ok(!content.includes('{{asset.'))
 writeFileSync(to,content)
 console.log(to,Math.round(Buffer.byteLength(content)/1024)+' KiB')
}
function gallery(){
 const types={},records=[],maps=new Set(),builds=new Set()
 let frames=0
 for(const [i,m] of Object.values(moves).entries()){
  const num=file(i+1),base=root+'/skills/moves/'+num
  const info='.work/kanto/moves/'+num+'.json'
  if(partial&&!existsSync(info))continue
  const scene=moveScene(m.name)
  const k=JSON.parse(read(info))
  if(partial&&builds.size&&!builds.has(k.build))continue
  const {name,who,id,map,field,cells,stop,fps}=k
  assert.deepEqual([name,who,id,map,field,cells,k.n],[m.name,scene.who,scene.id,scene.b.id,scene.b.name,scene.ev.cells.length,i+1])
  assert.equal(hash(base+'.mp4'),k.hash)
  assert.ok(stop>k.peak&&fps===24)
  assert.ok(bytes(base+'.jpg').length>15000)
  const learners=ids.filter(id=>species[id].learn.includes(name))
  assert.ok(learners.includes(id))
  const level=scene.b.units[0].level,unlock=species[id].levels[species[id].learn.indexOf(name)]
  assert.ok(level>=unlock&&level<=55,name+' is unavailable for '+who+' at Lv. '+level)
  types[m.type]??={color:color(m.type),icon:typeIcon(m.type,17)}
  frames+=stop;builds.add(k.build);maps.add(map)
  records.push({num,name,type:m.type,kind:m.category,when:moveTiming(m),range:m.r,power:m.p,cost:m.c,field,who,id,
   shape:m.shape,detail:moveInfo(m),note:moveNote(m,level),level,unlock,learners,frames:stop})
 }
 if(!partial)assert.equal(records.length,Object.keys(moves).length)
 assert.equal(builds.size,1)
 const partners=Object.fromEntries(ids.map(id=>[id,species[id].name]))
 console.log(records.length,'moves on',maps.size,'fields,',frames,'frames at 24fps. Source',...builds)
 render('moves',root+'/skills/'+(partial?'proof':'index')+'.html',{
  RECORDS:json(records),TYPES:json(types),PARTNERS:json(partners),COUNT:records.length,FIELDS:maps.size
 })
}
mkdirSync('tools/showcase',{recursive:true})
if(!args.includes('--home'))gallery()

async function home(){
 const {default:sharp}=await import('sharp')
 const {execFileSync}=await import('node:child_process')
 const covers=root+'/covers'
 mkdirSync(covers,{recursive:true})
 const gallery=[
  ['opening','First steps','Meet Professor Oak, face your rival and catch a wild Pidgey.',60],
  ['tactics','Play the terrain','Use Surf to connect two opponents. Follow the water with electricity.',150],
  ['finale','The Championship','A six-partner showdown at Indigo Plateau. Contains ending spoilers.',30]
 ]
 const rows=[]
 for(const [i,[key,title,detail,frame]] of gallery.entries()){
  const path=root+'/'+key+'.mp4',frameTime=frame/30
  let duration,image
  if(partial){
   const base='.work/kanto/reels/'+key+'-proof/'
   const index=JSON.parse(read(base+'index.json'))
   duration=index.n/index.fps
   image=bytes(base+String(frame).padStart(5,'0')+'.jpg')
  }else{
   duration=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',path],{windowsHide:true,encoding:'utf8'}))
   image=execFileSync('ffmpeg',['-v','error','-ss',String(frameTime),'-threads','1','-i',path,'-frames:v','1','-c:v','mjpeg','-q:v','2','-f','image2pipe','-'],{windowsHide:true,maxBuffer:6*1024*1024})
  }
  await sharp(image).resize(1440).webp({quality:92}).toFile(covers+'/'+key+'.webp')
  const s=Math.floor(duration)
  assert.ok(s>=25&&s<=155)
  rows.push(`<button class="row" data-movie="${key}" aria-pressed="${!i}"><span class="index">${ico('Play',17)}</span><span><small>0${i+1} &nbsp;·&nbsp; ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}</small><span class="song">${title}</span><span class="blurb">${detail}</span></span></button>`)
 }
 const partners=[]
 for(const [id,w,x,y] of [[1,166,92,270],[7,141,545,265],[4,183,247,313],[25,156,405,305]]){
  const input=await sharp('.work/review/kanto-final/'+id+'/victory.png').trim({threshold:6}).resize({width:w,height:264,fit:'inside'}).png().toBuffer()
  const {width,height}=await sharp(input).metadata()
  partners.push({input,left:x-Math.round(width/2),top:y-height})
 }
 const backdrop=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360">
  <radialGradient id="a" cx=".5" cy=".58" r=".6"><stop stop-color="#caeede"/><stop offset="1" stop-color="#6095b6"/></radialGradient>
  <rect width="640" height="360" fill="url(#a)"/>
  <g fill="none" stroke="#e5f8f5" stroke-opacity=".35"><circle cx="320" cy="180" r="246" stroke-width="17"/><circle cx="320" cy="180" r="270" stroke-width="3"/>
  <circle cx="320" cy="180" r="168" stroke-width="3" stroke-dasharray="3 11"/></g>
  <g fill="#183753" opacity=".24"><ellipse cx="92" cy="264" rx="78" ry="15"/><ellipse cx="545" cy="269" rx="62" ry="15"/><ellipse cx="248" cy="306" rx="79" ry="17"/><ellipse cx="406" cy="302" rx="66" ry="15"/></g></svg>`)
 await sharp(backdrop).composite(partners).webp({quality:94}).toFile(covers+'/partners.webp')
 await sharp('.work/terrain-views/25-play2.jpg').resize(640,360).webp({quality:92}).toFile(covers+'/field.webp')
 render('home',root+'/index.html',{ROWS:rows.join('\n'),FIRE:file(moveScene('Flamethrower').n),MOVECOUNT:String(Object.keys(moves).length)})
 render('directory','preview/index.html',{HEADING:'Pokémon Tactics',KICKER:'Gameplay gallery',LINKS:`<a href="kanto/index.html">Kanto combat update <small>${Object.keys(moves).length} move clips, all 151 Pokémon, 48 fields and three Kanto story clips</small></a>
 <a href="history/index.html">Earlier releases <small>The original Kanto move list and earlier gameplay galleries</small></a>`})
 render('directory','preview/history/index.html',{HEADING:'Earlier releases',KICKER:'Gameplay archive',LINKS:`<a href="../kanto/index.html">The Kanto Journey <small>Return to the current gallery</small></a>
 <a href="kanto-moves/index.html">First Kanto move library <small>257 examples from before the combat update</small></a>
 <p>These earlier recordings show the original region, story and rules. They predate Kanto.</p>
 <a href="../opening.mp4">Original opening</a><a href="../tactics.mp4">Original tactical battles</a><a href="../finale.mp4">Original finale</a>
 <a href="../skills/index.html">Original skill previews</a><a href="../skills/library.html">Earlier move library</a>
 <a href="../model-review.html">Earlier Pokémon models</a><a href="../terrain-review.html">Earlier battlefields</a>`})
}
if(args.includes('--home'))await home()
