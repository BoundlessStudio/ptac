// Check the two artifacts that actually reach players. This deliberately
// reads the packed ZIP, not the copy used by the browser tests.
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {basename,relative,resolve,sep} from 'node:path'
import {unzipSync} from 'fflate'
import {assertKanto} from './kanto-text.mjs'
import {manifestBytes,retiredBackdrops,staticFiles} from '../tools/server.mjs'
import {statRule} from '../src/battle-stats.js'
import {fieldSkies} from '../src/kanto/field-sites.js'
import {storyline,requests} from '../src/story.js'

const dir=resolve(process.argv[2]||'.work/kanto/candidate/dist')
const zipPath=resolve(process.argv[3]||'release/Pokemon-Tactics-Combat-Update.zip')
const archive=readFileSync(zipPath)
const checksum=createHash('sha256').update(archive).digest('hex')
assert.equal(readFileSync(zipPath+'.sha256','utf8').trimEnd(),checksum+'  '+basename(zipPath),
 'Keep the published ZIP and its SHA-256 file together. This checksum does not match the archive.')
const textFiles=['index.html','NOTICES.txt','assets/crest.svg','assets/game.js','assets/game.css']
// The manifest deliberately excludes variants, old backdrops and test fixtures.
// Reject unexpected entries before reading compressed content, even when the
// main JavaScript file happens to match the working copy.
const entries=staticFiles(process.cwd(),{offline:true})
entries.add('PLAY.txt')
const seen=new Set()
const zipped=unzipSync(archive,{filter:({name})=>{
 assert.ok(entries.has(name)&&!seen.has(name),'Unexpected or repeated ZIP entry '+name)
 seen.add(name)
 return true
}})
assert.deepEqual(seen,entries)
for(const name of entries){
 const local=name==='assets/manifest.json'?manifestBytes():readFileSync(name)
 assert.ok(local.length>0&&local.equals(zipped[name]),'ZIP differs from '+name)
}
const siteFiles=readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
 .map(f=>relative(dir,resolve(f.parentPath,f.name)).split(sep).join('/'))
assert.deepEqual(new Set(siteFiles),staticFiles(dir))
console.log('Complete release inventory and ZIP bytes verified.',entries.size,'offline files,',siteFiles.length,'site files')
const sha=data=>createHash('sha256').update(data).digest('hex').slice(0,16)
function check(source,read,exists){
 const offline=source==='ZIP'
 for(const k of retiredBackdrops)assert.ok(!exists('assets/'+k),source+' has retired '+k)
 for(const k of fieldSkies)assert.ok(exists('assets/'+k+'.webp'),source+' missing backdrop '+k)
 const fetch=path=>Buffer.from(read(path)).toString('utf8')
 for(const path of textFiles){
  let value=fetch(path)
  // Offline art and font payloads can contain any 3-letter name. Ignore
  // encoded bytes and non-rendered comments, never a dialogue string.
  if(path.endsWith('.js'))value=value.replace(/[A-Za-z\d+/=]{1300,}/g,'…')
   .replace(/\\(?:u([\da-f]{4})|x([\da-f]{2}))/gi,(_,a,b)=>String.fromCharCode(parseInt(a||b,16)))
  if(path.endsWith('.css'))value=value.replace(/\/\*[\s\S]*?\*\//g,'')
  assertKanto(value,source+' '+path)
  if(path==='assets/game.js'){
   for(const required of ['Professor Oak','Pallet Town','Pokégear','Team Rocket','Indigo Plateau','Community League',
    'Haze','Clear Smog',statRule,'Beat the sandstorm'])assert.ok(value.includes(required),source+' missing '+required)
   // Static labels, including optional and postgame missions, must be
   // present in each release. Empty or replaced runtime bundles must fail.
   for(const q of [...storyline,...requests]){
    // Coach and rematch titles are assembled from a venue or Leader
    // and a suffix. The continuity suite also resolves the complete text.
    const parts=/^(coach|rematch)\d+$/.test(q.key)?q.title.split(/(?= (?:training|rematch)$)/):[q.title]
    for(const part of parts)assert.ok(value.includes(part),source+' missing '+q.key+' '+part)
   }
  }
 }
 const html=fetch('index.html')
 assert.match(html,/<title>Pokémon Tactics .*The Kanto Journey<\/title>/)
 assert.match(html,/og:description" content="[^"]*Kanto[^"]*Community League/)
 if(offline){
  assertKanto(fetch('PLAY.txt'),'ZIP instructions')
 }else for(const path of ['assets/game.js','assets/game.css']){
  assert.ok(html.includes(path+'?v='+sha(read(path))),source+' cache key '+path)
 }
 console.log(source,'Kanto campaign, stage rules, branding and scenery checked.',sha(read('assets/game.js')))
}
check('ZIP',path=>zipped[path],path=>entries.has(path))
check('Site',path=>readFileSync(resolve(dir,path)),path=>existsSync(resolve(dir,path)))
