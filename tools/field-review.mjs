// Build a review copy from the captured WebGL frames, outside the runtime.
// Day and night come from separate camera poses in tests/kanto-scenes.cjs.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {setPriority,constants} from 'node:os'
import sharp from 'sharp'
import {fieldSamples,kantoFields} from '../tests/kanto-fields.mjs'
import {battlefields} from '../src/boards.js'

const folder='.work/kanto/venues/'
const settings=fieldSamples()
const cases=kantoFields()
const report=JSON.parse(readFileSync(folder+'report-'+settings.length+'-full.json','utf8'))
const views=[[1360,816],[390,844],[844,390]]
const assets=folder+'review/'
mkdirSync(assets,{recursive:true})
sharp.concurrency(1)
setPriority(constants.priority.PRIORITY_BELOW_NORMAL)
assert.equal(settings.length,99)
assert.equal(cases.length,194)
assert.equal(new Set(settings.map(s=>s.b.id)).size,48)
assert.equal(report.length,settings.length*views.length*16)

async function picture(bytes,width,quality){
 const key=createHash('sha256').update(bytes).update(width+'-'+quality).digest('hex')
 const local=assets+key+'.webp'
 if(!existsSync(local))await sharp(bytes).resize({width,withoutEnlargement:true}).webp({quality,effort:2}).toFile(local)
 return 'data:image/webp;base64,'+readFileSync(local,'base64')
}
const rows=[]
for(const {key,b,q,site,tag} of settings){
 const group=cases.filter(x=>x.site.key===site.key&&x.b.id===b.id&&(x.q.rematch!=null)===(q.rematch!=null))
 const missions=group.map(x=>{
  const branch=x.tag.match(/-(Research|League|Rescue)$/)?.[1]
  const alt=branch?' · '+branch:x.tag.endsWith('-return')?' · Rematch':''
  return {name:x.b.name,title:x.q.title+alt}
 })
 const row={key,layout:b.id,layoutName:battlefields[b.id].name,name:b.name,title:missions[0].title,
  objective:b.objective,sheltered:site.sheltered,weather:b.weather,missions,shots:[]}
 assert.equal(row.title.startsWith(q.title),true,key)
 for(const [w,h] of views){
  const records=report.filter(r=>r.key===key&&r.width===w)
  assert.equal(records.length,16,key)
  for(let i=0;i<16;i++){
   const r=records[i]
   assert.ok(r.height===h&&r.tag===tag&&r.valid&&!r.error&&r.actor&&r.number>0&&r.drawn>0,key)
   assert.ok(r.angle===i%4&&r.close===!!(i&4)&&r.night===!!(i&8),key)
  }
  for(const light of ['day','night']){
   const bytes=readFileSync(folder+key+'-'+w+'-'+light+'.jpg')
   const info=await sharp(bytes).metadata()
   assert.equal(info.width,w)
   assert.equal(info.height,h)
   if(!row.thumb)row.thumb=await picture(bytes,136,68)
   row.shots.push(await picture(bytes,1000,74))
  }
 }
 rows.push(row)
 if(rows.length%20===0)console.log(rows.length,'battlefields packed')
}
assert.equal(rows.reduce((n,x)=>n+x.missions.length,0),cases.length)
if(process.argv.includes('--cache'))process.exit(0)
const html=readFileSync('tools/field-review.html','utf8')
 .replace(/@font\(([\w-]+)\)/g,(_,font)=>'data:font/woff2;base64,'+readFileSync('assets/'+font+'.woff2','base64'))
 .replace('<!--FIELD_COUNTS-->',battlefields.length+' layouts · '+rows.length+' settings · '+report.length.toLocaleString('en-US')+' views')
 .replace('/*FIELD_SCRIPT*/',()=>readFileSync('tools/field-review.js','utf8'))
 .replace('/*FIELD_DATA*/',()=>JSON.stringify(rows).replaceAll('<','\\u003c'))
const bytes=Buffer.byteLength(html)
assert.ok(bytes<85*1024*1024)
mkdirSync('preview/kanto',{recursive:true})
writeFileSync('preview/kanto/field-review.html',html)
console.log(rows.length,'settings,',cases.length,'contexts,',rows.length*6,'screenshots,',(bytes/1048576).toFixed(1),'MiB.')
