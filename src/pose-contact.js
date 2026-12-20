import {Matrix4,Vector3} from 'three'

// A curled sleep pose and a running pose can each touch the floor but
// put a tail through it halfway through the joint rotation. Sample the
// outer vertices of each limb only during the short cross-fade. Store
// sample indices on the shared geometry, never a copy of its skeleton.
const samples=new WeakMap()
function rim(g){
 const {position,skinIndex,skinWeight}=g.attributes,byBone=new Map()
 for(let i=0;i<position.count;i++){
  let best=0
  for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,best))best=j
  const bone=skinIndex.getComponent(i,best)
  let group=byBone.get(bone)
  if(!group)byBone.set(bone,group=[])
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  const axes=[x,y,z,x+y,x-y,x+z,x-z,y+z,y-z,x+y+z,x+y-z,x-y+z,x-y-z]
  for(let j=0;j<axes.length;j++){
   const k=j*2
   if(!group[k]||axes[j]<group[k].value)group[k]={i,value:axes[j]}
   if(!group[k+1]||axes[j]>group[k+1].value)group[k+1]={i,value:axes[j]}
  }
 }
 const result=[...new Set([...byBone.values()].flat().map(t=>t.i))]
 samples.set(g,result)
 return result
}
export function plantBlend(body,meshes,fit){
 const inverse=new Matrix4(),object=new Matrix4(),p=new Vector3()
 const origin=body.position.y
 return (active,dt)=>{
  const last=(body.position.y-origin)*fit.factor
  if(!active&&last<=0)return 0
  body.position.y=origin
  let depth=0
  if(active){
   body.updateWorldMatrix(true,false)
   body.updateMatrixWorld(true)
   inverse.copy(body.matrixWorld).invert()
   for(const mesh of meshes){
    object.multiplyMatrices(inverse,mesh.matrixWorld)
    for(const i of samples.get(mesh.geometry)||rim(mesh.geometry)){
     mesh.getVertexPosition(i,p).applyMatrix4(object)
     depth=Math.max(depth,-p.y*fit.factor-fit.y)
    }
   }
  }
  const lift=Math.max(0,depth-.006,last-dt*5)
  body.position.y+=lift/fit.factor
  return lift
 }
}
