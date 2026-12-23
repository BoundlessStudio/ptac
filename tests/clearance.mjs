// Independent geometry check. Read playable rigs, sample their idle actions
// between the original bake points and test posed vertices against cell volumes.
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {publicFiles} from '../tools/server.mjs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {rig} from '../tools/rig-envelope.mjs'
import {ids} from '../src/roster.js'
import {fieldSetup,tileFit,floatsAtRest} from '../src/framing.js'
import {stand,hoverFloor} from '../src/stance.js'
import {battlefields,board,valid} from '../src/boards.js'
import {fieldPoses,bankPoses} from '../src/field-poses.js'
import {fieldIdle} from '../src/field-motion.js'
import {openField,newCampaign} from '../src/campaign.js'
import {yAt} from '../src/garden.js'
import {groundPoint} from '../src/footing.js'
const local=JSON.parse(readFileSync('assets/manifest.json'))
const web=process.argv.includes('--hosted')
const openings=[1,4,7,25].map(id=>openField(newCampaign(483,id))),guardians=[144,145,146,150,151]
const failures=[]
const deep=process.argv.includes('--deep')
const overshoot=[],samples=deep?79:19
const maps=deep?battlefields.map(board):[]
const survey={positions:0,guardians:0,shifted:0,raised:0,tucked:0}
const normals=Array.from({length:16},(_,i)=>[Math.sin(i*Math.PI/8),Math.cos(i*Math.PI/8)])
const stats={models:0,placements:0,frames:0,vertices:0,opening:0}
function scenario(u,name){
 const w=6,h=6,n=1
 const tiles=Array.from({length:w*h},(_,i)=>{
  const x=i%w,z=Math.floor(i/w),right=x===2+n,left=x===1,top=z===1
  const prop=name==='tree'&&left&&z===2?'tree':''
  const height=name==='bank'?+left:
   name==='corner'?+left+Number(top):
   name==='diagonal'?(left&&top?3:0):
   name==='pass'?(right?1:left?2:0):
   name==='pit'?(x<2||z<2||x>=2+n||z>=2+n?3:0):0
  return {i,x,z,kind:'grass',h:height,prop}
 })
 return {w,h,tiles}
}
const dirYaw=[Math.PI/2,0,-Math.PI/2,Math.PI]
function place(a,b,u){
 const origin=groundPoint(b,u)
 a.u=u
 stand(b,a,origin)
 const {yaw,offset,lift}=a.stance
 assert.ok(Math.abs(yaw-dirYaw[u.dir])<Math.PI/4)
 assert.ok(offset<=.32&&lift>=0&&Number.isFinite(lift))
 assert.ok(a.show.scale.x===a.scale&&a.show.scale.y===a.scale&&a.show.scale.z===a.scale)
 assert.ok(a.root.scale.x===1&&a.root.scale.y===1&&a.root.scale.z===1)
 assert.ok(a.root.position.x===origin.x&&a.root.position.z===origin.z)
 const hovering=floatsAtRest(u)
 assert.equal(a.root.position.y,origin.y+lift+(hovering?hoverFloor:0))
 if(lift&&!hovering){
  const base=b.tiles[u.i]
  assert.ok(b.tiles.some(t=>t.kind!=='void'&&Math.abs(t.x-base.x)<=2&&Math.abs(t.z-base.z)<=2&&
   yAt(t)>=origin.y+lift-1e-6),'Grounded model raised without a supporting ledge: '+u.id+' '+b.name+' '+u.i)
 }
 return a.stance
}
function check(a,b,u,name){
 const {offset,lift,tucked}=place(a,b,u)
 if(name==='flat')assert.equal(offset,0)
 if(name==='flat'||name==='tree'&&!floatsAtRest(u))assert.equal(lift,0,u.id+' '+name)
 if(name==='opening')stats.opening++
 stats.placements++
 a.root.updateMatrixWorld(true)
 const m=a.show.matrixWorld.clone().premultiply(new T.Matrix4().makeTranslation((b.w-1)/2,0,(b.h-1)/2))
 const h=b.tiles.map(t=>yAt(t))
 for(const points of tucked?a.tucked:a.frames){
  stats.frames++
  stats.vertices+=points.length/3
  const e=m.elements
  for(let j=0;j<points.length;j+=3){
   const x=points[j],y=points[j+1],z=points[j+2]
   const xx=e[0]*x+e[8]*z+e[12],zz=e[2]*x+e[10]*z+e[14]
   const col=Math.floor(xx+.5),row=Math.floor(zz+.5)
   if(col<0||row<0||col>=b.w||row>=b.h)continue
   const i=row*b.w+col
   if(h[i]>e[5]*y+e[13]+.004){
    failures.push({id:u.id,name,dir:u.dir,i,lift,offset,depth:h[i]-e[5]*y-e[13]})
    return
   }
  }
 }
}
for(const id of ids){
 const file=web?readFileSync(publicFiles((process.env.TACTICS_SITE_DIR||'sites/legends-of-the-wild')+'/dist')+'/'+local[id].path.replace('.js','.bin')):
  Buffer.from(readFileSync(local[id].path,'utf8').split('"')[1],'base64')
 const glb=gunzipSync(file),end=20+glb.readUInt32LE(12)
 const data=JSON.parse(glb.toString('utf8',20,end))
 const g=await rig(data,glb.subarray(end+8),id)
 const fit=fieldPoses[id]?.fit||g.scene.userData.fit
 assert.equal(fit.rim.length,192)
 const mixer=new T.AnimationMixer(g.scene)
 const meshes=[],v=new T.Vector3()
 let count=0
 g.scene.traverse(o=>{if(o.isMesh){meshes.push(o);count+=o.geometry.attributes.position.count}})
 function poseSamples(rotations){
  const clip=fieldIdle(g.animations.find(c=>c.name==='idle'),rotations),frames=[]
  const act=mixer.clipAction(clip)
  act.play();act.paused=true
  for(let j=0;j<samples;j++){
   act.time=(j+.41)/samples*clip.duration
   mixer.update(0);g.scene.updateMatrixWorld(true)
   const sample=new Float32Array(count*3)
   let k=0
   for(const mesh of meshes){
    mesh.skeleton.update()
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
     mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
     v.toArray(sample,k);k+=3
    }
   }
   frames.push(sample)
  }
  act.stop()
  return frames
 }
 const frames=poseSamples(fieldPoses[id]?.rotations)
 const tucked=bankPoses[id]&&poseSamples(bankPoses[id].rotations)
 for(const boss of guardians.includes(id)?[false,true]:[false]){
  const u={id,boss,i:14}
  const root=new T.Group(),show=new T.Group()
  root.add(show)
  const {factor:scale,reach}=tileFit(fit,fieldSetup(u))
  const a={root,show,fit,frames,tucked,scale,reach}
  // Check wing beats and other short-lived extremes between bake samples.
  for(const [shape,pointsList] of [[fit,frames],...(tucked?[[bankPoses[id].fit,tucked]]:[])]){
   const [cx,cy,cz,top]=shape.field
   let worst=0
   for(const points of pointsList)for(let p=0;p<points.length;p+=3){
    const x=points[p]*shape.factor-cx,y=points[p+1]*shape.factor-cy,z=points[p+2]*shape.factor-cz
    const band=Math.min(11,Math.max(0,Math.floor(12*y/(top-cy))))*16
    for(let n=0;n<16;n++){
     const gap=(x*normals[n][0]+z*normals[n][1]-shape.rim[band+n])*a.scale/shape.factor
     if(gap>worst)worst=gap
    }
   }
   if(worst>.02)overshoot.push([id,Math.ceil(worst*1000)])
  }
  // Exercise the real display transform on every legal tile and facing.
  // Check extreme vertical and lateral placements against skinned vertices.
  const tight=[],shifted=[]
  for(const b of maps)for(const t of b.tiles)if(valid(t)){
   for(let dir=0;dir<4;dir++){
    const member={...u,i:t.i,dir}
    const p=place(a,b,member)
    if(!boss){
     survey.positions++
     if(p.offset)survey.shifted++
     if(p.tucked)survey.tucked++
     if(p.lift)survey.raised++
    }else survey.guardians++
    if(!tight[dir]||p.lift>tight[dir].lift)tight[dir]={b,member,lift:p.lift}
    if(p.offset&&(!shifted[dir]||p.offset>shifted[dir].offset))shifted[dir]={b,member,offset:p.offset}
   }
  }
  for(const {b,member} of [...tight,...shifted.filter(Boolean)])check(a,b,member,b.name)
  for(const name of ['flat','bank','corner','diagonal','pass','pit','tree']){
   const b=scenario(u,name)
   for(let dir=0;dir<4;dir++)check(a,b,{...u,dir},name)
  }
  for(const opening of openings){
   const actual=opening.units.find(o=>o.id===id)
   if(actual&&!boss)check(a,opening,actual,'opening')
  }
 }
 mixer.uncacheRoot(g.scene)
 for(const mesh of meshes){mesh.skeleton.dispose();mesh.material.dispose();mesh.geometry.dispose()}
 stats.models++
}
if(deep){
 console.log('Terrain survey',survey)
 const positions=maps.reduce((n,b)=>n+4*b.tiles.filter(valid).length,0)
 assert.equal(survey.positions,positions*ids.length)
 assert.equal(survey.guardians,positions*guardians.length)
 assert.ok(survey.tucked&&survey.raised&&survey.shifted)
}
console.log('Extrema beyond the margin, in thousandths of a cell',overshoot)
console.log(web?'Site':'Offline',stats,'intersections',failures.length,failures.slice(0,5))
assert.equal(stats.models,151)
assert.ok(openings.every(b=>b.tutorial==='duel'&&b.units.length===2))
assert.equal(stats.opening,openings.reduce((total,b)=>total+b.units.length,0))
assert.equal(failures.length,0)
assert.deepEqual(overshoot,[])
