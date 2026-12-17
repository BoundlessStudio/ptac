// Build a portable report from the same WebGL frames the inspector checked.
// No model loaders, external requests or archived variants are embedded.
import {readFileSync,writeFileSync,existsSync,mkdirSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
import {species} from '../src/roster.js'
import {color} from '../src/rules.js'
import {battleMotions} from '../src/forms.js'
const src=process.argv[2]||'renders'
assert.match(src,/^[a-z0-9_-]+$/i)
const base='.work/review/'+src+'/'
const read=p=>JSON.parse(readFileSync(p))
const report=read(base+'report.json')
const compare=read(base+'comparisons.json')
const list=report.series.filter(m=>m.key<=151).sort((a,b)=>a.key-b.key)
const original=read('assets/manifest.json')
const audit=read('.work/review/blender-audit.json')
assert.equal(Object.keys(audit.files).length,222)
assert.deepEqual(audit.issues,[])
assert.deepEqual(report.errors,[])
assert.deepEqual(report.warnings,[])
assert.equal(list.length,151)
assert.equal(compare.length,151)
const embedded=p=>readFileSync(p).toString('base64')
const notes={
 3:'The roar keeps the flower and body visible during victory.',
 4:'The tail clears the bank on Sunbrook Bridge. The movement grid now appears behind the flame, so the tip stays bright.',
 5:'The flame follows the animated tip of the tail.',
 6:'The tail flame and wing tips stay visible while turning.',
 16:'The run and resting poses now stay inside the viewer.',
 21:'The body stays in the frame throughout movement and rest.',
 25:'The cheek texture and eye glints retain their painted detail.',
 26:'The original painted cheeks replace the white patches. The victory pose uses the roar.',
 38:'The eye highlight is sampled from the full mask. The color swatch alone missed it.',
 41:'The game now accounts for the full wingbeat when finding room in a narrow pass.',
 42:'Extra samples between keyframes keep the wing tips clear of raised ground.',
 66:'The eyes now follow their own texture coordinates.',
 77:'The mane and tail use the animated fire mask.',
 78:'The flame contours follow the mane, ankles and tail.',
 83:'The mirrored eye texture uses the original offsets.',
 88:'The export keeps the animated body and omits detached liquid props that fell beneath the floor.',
 92:'Animated wisps surround the face. The old opaque shell hid the silhouette.',
 95:'In battle, four sections of the team ring follow the four tiles under Onix.',
 114:'The iris now appears once in each eye.',
 118:'The swimming and resting poses stay inside the viewer.',
 123:'The battle stance leaves the face visible in the turn portrait.',
 126:'The flame follows the supplied animated mesh.',
 137:'The eye mask uses one tile in the expression sheet. The old mapping repeated the pupil.'
}
const models=list.map((m,i)=>{
 const id=m.key
 assert.equal(id,i+1)
 assert.equal(m.id,id)
 assert.deepEqual(m.issues,[])
 assert.equal(m.orbit.length,16)
 assert.equal(m.clearance.length,8)
 assert.ok(battleMotions.every(k=>m.clips[k]))
 const check=compare.find(p=>p.id===id)
 assert.ok(check.shade.split<.02&&check.selected.missing<.005)
 const s=species[id],record=original[id]
 const motionCount=Object.keys(m.clips).length
 const samples=Object.values(m.clips).reduce((n,c)=>n+c.poses.length,0)
 const keys=['idle','reverse','field','selected','shiny','run','melee','cast','hit','faint','victory']
 const frames=Object.fromEntries(keys.map(k=>[k,embedded(base+id+'/'+k+'.png')]))
 const old='.work/review/baseline/'+id+'/idle.png'
 const fallback=record.clips.faint===record.clips.hit
 const cropped=existsSync(old)&&read('.work/review/baseline/'+id+'/stats.json').clips.idle.frame.edge<1
 const note=notes[id]||(fallback?'Fainting uses the supplied hit reaction and the in-game fade.':cropped?'The full idle silhouette now fits inside the viewer.':'')
 const bank='preview/comparisons/charmander-'
 const bridge=id===4&&existsSync(bank+'before.png')&&existsSync(bank+'after.png')
 const before=bridge?embedded(bank+'before.png'):note&&existsSync(old)?embedded(old):null
 const after=bridge?embedded(bank+'after.png'):null
 return {id,after,name:s.name,types:s.types,color:color(s.types[0]),mode:s.mode,wide:m.wide,frames,samples,motionCount,
  orbit:m.orbit.length,hp:m.clearance.length,note,before,source:record.source,triangles:record.triangles}
})
const stamp=new Intl.DateTimeFormat('en-CA',{dateStyle:'medium',timeZone:'America/Toronto'}).format(statSync(base+'report.json').mtime)
const page=readFileSync('tools/review-gallery.html','utf8')
 .replaceAll('%CREST%',embedded('assets/crest.svg'))
 .replaceAll('%FONT%',embedded('assets/nunito-sans600.woff2'))
 .replaceAll('%TITLE%',embedded('assets/lora600.woff2'))
 .replaceAll('%DATE%',stamp)
 .replace('%MODELS%',()=>JSON.stringify(models))
const file='preview/model-review.html'
mkdirSync('preview',{recursive:true})
writeFileSync(file,page)
console.log(file,models.length+' base models',models.filter(m=>m.note).length+' notes',models.reduce((n,m)=>n+Object.keys(m.frames).length,0)+' images',Math.round(page.length/1048576)+' MiB')

