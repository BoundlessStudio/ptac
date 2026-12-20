// Assemble the private, offline runtime from a finite list of files. No source
// Blender projects, node_modules, developer tools, test saves or logs go inside.
import {zipSync,unzipSync} from 'fflate'
import {createHash} from 'node:crypto'
import {resolve,dirname,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {staticFiles,manifestBytes,retiredBackdrops} from './server.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const out=resolve(root,'release')
const file=resolve(out,'Pokemon-Tactics-Combat-Update.zip')
const runtime=staticFiles(root,{offline:true})
runtime.add('PLAY.txt')
const files={}
for(const key of [...runtime].sort()){
 assert.ok(/^(?:[a-zA-Z0-9._-]+\/)*[a-zA-Z0-9._-]+$/.test(key)&&!key.includes('..'),key)
 const bytes=key==='assets/manifest.json'?manifestBytes(root):readFileSync(resolve(root,key))
 assert.ok(bytes.length,key+' is empty')
 files[key]=[bytes,{level:/\.(webp|woff2)$/.test(key)?0:4,mtime:new Date(2026,0,1,0,0,0)}]
}
const models=Object.keys(files).filter(k=>k.startsWith('assets/models/'))
assert.equal(models.length,151)
const actions=Object.keys(files).filter(k=>k.startsWith('assets/motions/'))
assert.deepEqual(actions,models.map(k=>k.replace('models/','motions/')))
mkdirSync(out,{recursive:true})
writeFileSync(file,zipSync(files))

// Decode the actual on-disk zip, check every byte against the build, and keep
// an extracted copy for the offline browser tests.
const data=readFileSync(file)
const sha=createHash('sha256').update(data).digest('hex')
const contents=unzipSync(data)
assert.deepEqual(Object.keys(contents).sort(),Object.keys(files).sort())
const verified=resolve(root,'.work','kanto','packaged')
for(const name of retiredBackdrops)rmSync(resolve(verified,'assets',name),{force:true})
for(const name of runtime){
 const unpacked=Buffer.from(contents[name])
 assert.ok(unpacked.equals(files[name][0]),'Archive mismatch in '+name)
 const into=resolve(verified,name)
 mkdirSync(dirname(into),{recursive:true})
 writeFileSync(into,unpacked)
}
const actual=readdirSync(verified,{recursive:true,withFileTypes:true}).filter(v=>v.isFile())
assert.equal(actual.length,runtime.size,'Unexpected file in the verification folder')
writeFileSync(file+'.sha256',sha+'  '+basename(file)+'\n')
console.log('Verified',runtime.size,'files including',models.length,'models')
console.log(file,'•',(data.length/1048576).toFixed(1),'MiB')
console.log('SHA-256',sha)

