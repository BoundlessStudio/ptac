// Manual review only. No CI job or verification command writes the references.
// Pass each reviewed draft directory in order. Additional drafts must be
// complete again for any journey they replace. Slots reuses the invite panel.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import sharp from 'sharp'
import {tabletSizes,reduced} from './ipad-devices.mjs'
import {flows,defaultStarter,checkpoints,requireCheckpoints} from './ipad-checkpoints.mjs'
import {delta} from './ipad-checks.mjs'

const [action,...directories]=process.argv.slice(2)
assert.ok(action==='--approve'&&directories.length,'Review the JPEGs first, then pass --approve <draft> [replacement drafts]')
const references=new Map()
const expected=tabletSizes.flatMap(size=>flows.filter(flow=>flow!=='slots').flatMap(flow=>checkpoints(flow).map(v=>size+'/'+v.reference)))
assert.equal(expected.length,350)
const short=reduced.map(size=>size.join('x'))
for(const size of short)for(const {reference} of checkpoints('targets'))expected.push(size+'/'+reference)
assert.equal(new Set(expected).size,370)
assert.equal(expected.length,370)
const json=file=>JSON.parse(readFileSync(file))
for(const dir of directories){
 const files=readdirSync(dir).filter(f=>/^results-.*\.json$/.test(f))
 assert.equal(files.length,1,'Need an unambiguous completed run in '+dir)
 const rows=json(resolve(dir,files[0]))
 const seen=new Set()
 for(const {engine,size,flow,starter,error,draft,rotate} of rows){
  assert.ok(!error&&draft&&!rotate,'Only a successful draft can supply reference images')
  if(engine!=='chromium'||flow==='slots'||starter!==(defaultStarter[flow]??null))continue
  const viewport=size.join('x')
  assert.ok(tabletSizes.includes(viewport)||short.includes(viewport)&&flow==='targets')
  const id=engine+'-'+viewport+'-'+flow
  const records=json(resolve(dir,id+'-checks.json'))
  requireCheckpoints(flow,starter,rotate,records)
  for(const {phase,reference,view,board,visible,area} of records){
   assert.deepEqual([view.width,view.height],size)
   assert.ok(visible.mean>1.4&&visible.fraction>.008)
   if(board)assert.ok(board.fraction>=.08&&board.terrain>=75)
   const path=resolve(dir,id+'-'+phase)
   const {key,scene,region}=json(path+'.sample.json')
   assert.equal(key,viewport+'/'+reference)
   assert.ok(!seen.has(key),key+' appears twice')
   const screenshot=sharp(path+'.jpg')
   const meta=await screenshot.metadata()
   assert.deepEqual([meta.width,meta.height],size)
   for(const [bytes,image] of [[scene,screenshot.clone().resize(12,12,{fit:'fill'})],
    [region,screenshot.clone().extract(area).resize(10,6,{fit:'fill'})]]){
    const drift=delta(Buffer.from(bytes,'base64'),await image.removeAlpha().raw().toBuffer())
    assert.ok(drift.mean<4&&drift.fraction<.04,'Signature differs from the reviewed image '+path)
   }
   seen.add(key)
   references.set(key,{scene,region})
  }
 }
 assert.ok(seen.size>0)
 console.log(dir,seen.size,'reviewed samples')
}
assert.deepEqual([...references.keys()].sort(),expected.sort())
const lines=expected.map(k=>'  '+JSON.stringify(k)+': '+JSON.stringify(references.get(k)))
writeFileSync(new URL('./contract/2.1/ipad-regions.json',import.meta.url),'{\n'+lines.join(',\n')+'\n}\n')
console.log(references.size,'reference images approved. Inspect and commit this change separately.')
