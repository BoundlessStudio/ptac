// Reconstruct the reviewed web bundle from Git objects without altering
// the checkout, the candidate or a linked deployment. The tracked
// assets/game.js is for offline play and loads a different model format.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve,relative} from 'node:path'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {staticFiles,runtimeManifest} from '../../tools/server.mjs'
export const release='20590e2'
const checksums={
 'assets/game.js':'79595cb17dfb6d1443fb62acc1530c0d59af376748e97df469f55aaaf15ec93a',
 'assets/game.css':'9c1a92e189c5ed0997282917db9112f2c21ac465a3b18cc67d3bc899d5448e73'
}
const hash=data=>createHash('sha256').update(data).digest('hex')
const git=(args,input)=>execFileSync('git',args,{input,maxBuffer:64000000,windowsHide:true})
function readSource(){
 const names=git(['ls-tree','--name-only','-r',release,'--','src','assets/game.css']).toString().trim().split('\n')
 const stream=git(['cat-file','--batch'],names.map(name=>release+':'+name+'\n').join(''))
 let offset=0
 return Object.fromEntries(names.map(key=>{
  const end=stream.indexOf(10,offset)
  const [oid,type,size]=stream.toString('ascii',offset,end).split(' ')
  assert.ok(oid&&type==='blob'&&Number.isInteger(+size),'Missing '+key)
  const body=stream.subarray(end+1,end+1+Number(size))
  offset=end+2+Number(size)
  return [key,body]
 }))
}
export async function baseline(root){
 const files=readSource(),images={},motions={}
 for(const name of staticFiles())if(/^assets\/[\w-]+\.webp$/.test(name)){
  images[name.slice(7)]=hash(readFileSync(resolve(root,name))).slice(0,16)
 }
 for(const [id,{path}] of Object.entries(runtimeManifest())){
  const name=path.replace('assets/models/','assets/motions/').replace('.js','.bin')
  motions[id]=hash(readFileSync(resolve(root,name))).slice(0,16)
 }
 const css=files['assets/game.css'].toString().replace(/url\((["']?)([\w-]+\.webp)\1\)/g,(_,q,name)=>
  'url('+q+name+'?v='+images[name]+q+')')
 const built=await build({entryPoints:{game:'src/app.js'},outdir:resolve(root,'assets'),bundle:true,write:false,
  define:{__HOSTED__:'true',__ART_VERSIONS__:JSON.stringify(images),__MOTION_VERSIONS__:JSON.stringify(motions)},
  format:'iife',target:'es2022',minify:true,legalComments:'none',plugins:[{
   name:'release',setup(build){
    build.onLoad({filter:/[\\/]src[\\/]/},({path})=>{
     const key=relative('.',path).replaceAll('\\','/')
     assert.ok(files[key],'Missing release source '+key)
     return {contents:files[key],loader:key.endsWith('.json')?'json':'js'}
    })
   }
  }]})
 const assets={'assets/game.js':Buffer.from(built.outputFiles[0].contents),'assets/game.css':Buffer.from(css)}
 for(const [file,data] of Object.entries(assets))assert.equal(hash(data),checksums[file],release+' web bundle mismatch '+file)
 return assets
}
