// Independent geometry check. Read playable rigs, sample their idle actions
// between the original bake points and test posed vertices against cell volumes.
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {rig} from '../tools/rig-envelope.mjs'
import {ids} from '../src/roster.js'
import {fieldSetup,tileFit} from '../src/framing.js'
import {stand,poseAt} from '../src/stance.js'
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
const survey={positions:0,full:0,below75:0,raised:0,tucked:0}
const normals=Array.from({length:16},(_,i)=>[Math.sin(i*Math.PI/8),Math.cos(i*Math.PI/8)])
const stats={models:0,placements:0,frames:0,vertices:0,opening:0,unchanged:0}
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
function check(a,b,u,name){
 const origin=groundPoint(b,u)
 a.u=u
 a.root.position.copy(origin)
 stand(b,a,origin)
 const {yaw,k,offset,tucked}=a.stance
 assert.ok(Math.abs(yaw-dirYaw[u.dir])<Math.PI/4)
 assert.ok(offset<=.137&&k>0&&k<=1)
 if(name==='flat'||name==='opening')assert.equal(k,1,u.id+' '+name)
 if(name==='flat')assert.equal(offset,0)
 if(name==='opening')stats.opening++
 if(k===1)stats.unchanged++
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
    failures.push({id:u.id,name,dir:u.dir,i,k,depth:h[i]-e[5]*y-e[13]})
    return
   }
  }
 }
}
for(const id of ids){
 const file=web?readFileSync((process.env.TACTICS_SITE_DIR||'sites/legends-of-the-wild')+'/dist/'+local[id].path.replace('.js','.bin')):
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
  // Survey every legal cell in four directions. Recheck the most
  // constrained pose per direction against actual animated geometry.
  const tight=[]
  for(const b of maps)for(const t of b.tiles)if(valid(t)){
   for(let dir=0;dir<4;dir++){
    a.u={...u,i:t.i,dir}
    const p=poseAt(b,a,t.i,yAt(t))
    if(!boss){
     survey.positions++
     if(p.k===1)survey.full++
     if(p.k<.75)survey.below75++
     if(p.tucked)survey.tucked++
     if(p.lift)survey.raised++
    }
    if(!tight[dir]||p.k<tight[dir].k)tight[dir]={b,member:a.u,k:p.k}
   }
  }
  for(const {b,member} of tight)check(a,b,member,b.name)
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
 assert.ok(survey.full>survey.positions*.93)
 assert.ok(survey.below75<survey.positions*.015)
 assert.ok(survey.tucked&&survey.raised)
}
console.log('Extrema beyond the margin, in thousandths of a cell',overshoot)
console.log(web?'Site':'Offline',stats,'intersections',failures.length,failures.slice(0,5))
assert.equal(stats.models,151)
assert.ok(openings.every(b=>b.tutorial==='duel'&&b.units.length===2))
assert.equal(stats.opening,6)
assert.equal(failures.length,0)
assert.deepEqual(overshoot,[])
