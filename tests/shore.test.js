import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {at,battlefields,board,dirs} from '../src/boards.js'
import {createGarden,yAt} from '../src/garden.js'
import {bed,stream,surfaceY,waterfall,Falls} from '../src/shore.js'

// Inspect the actual triangles. A seam hidden behind a tree, a deck or
// a foreground cliff can still be exposed by a different camera angle.
function contact(first,second,vertical){
 const w=vertical?1:2,h=vertical?2:1
 const b=board({id:91,region:0,w,h,feature:'none',rows:vertical?['0','0']:['00']})
 for(const [i,[kind,height]] of [first,second].entries())Object.assign(b.tiles[i],{kind,h:height})
 const garden=createGarden(new Scene(),b)
 const across=vertical?'getZ':'getX',along=vertical?'getX':'getZ'
 const levels=[...new Set(b.tiles.map(t=>Math.fround(surfaceY(t))))]
 const counts=levels.map(()=>[0,0,0,0,0,0])
 try{
  garden.group.traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry.attributes.position,indices=o.geometry.index.array
   for(let i=0;i<indices.length;i++){
    const a=indices[i],c=indices[i%3===2?i-2:i+1]
    if(g[across](a)!==0||g[across](c)!==0||g.getY(a)!==g.getY(c))continue
    const level=levels.indexOf(g.getY(a))
    if(level<0)continue
    const start=Math.round((g[along](a)+.5)*6),end=Math.round((g[along](c)+.5)*6)
    if(Math.abs(end-start)===1)counts[level][Math.min(start,end)]++
   }
  })
  for(const [i,c] of counts.entries())assert.deepEqual(c,[2,2,2,2,2,2],
   `${first} to ${second}, ${across}, at height ${levels[i]}`)
 }finally{garden.dispose()}
}

test('Every contact edge belongs to both adjoining faces, even below a bridge',()=>{
 const pairs=[
  [['grass',0],['water',0]], [['grass',4],['water',0]], [['marsh',0],['road',2]],
  [['road',1],['stone',1]], [['stone',2],['road',1]], [['water',2],['water',1]],
  [['water',3],['ice',0]], [['ice',0],['marsh',0]], [['water',0],['wood',1]],
  [['bridge',1],['lava',0]], [['grass',6],['sand',1]], [['snow',3],['ice',3]]
 ]
 for(const [a,b] of pairs)for(const vertical of [true,false]){
  contact(a,b,vertical);contact(b,a,vertical)
 }
})

test('Deck and path positions stay independent of the terrain underneath',()=>{
 const b=board(20),t=b.tiles[27]
 assert.equal(t.kind,'bridge')
 assert.equal(bed(b,t),'lava')
 assert.equal(surfaceY(t),-.045)
 assert.equal(yAt(t),.365+.024)
 const road=board(0).tiles.find(t=>t.kind==='road')
 assert.equal(surfaceY(road),road.h*.365)
 assert.equal(yAt(road),road.h*.365+.024)
 const river=board(0)
 assert.equal(bed(river,river.tiles[38]),'water')
})

test('Waterfalls lock to banks and share the whole curved profile with parallel falls',()=>{
 const seen=new Set()
 for(const def of battlefields){
  const b=board(def),falls=new Map()
  for(const t of b.tiles)if(stream(b,t))for(const [dx,dz] of dirs){
   const n=at(b,t.x+dx,t.z+dz)
   if(n&&n.kind!=='void')continue
   const fall=new Falls()
   waterfall({add(){}},fall,()=>.5,b,t,t.x,surfaceY(t),t.z,dx,dz)
   assert.equal(fall.uv.length*3,fall.p.length*2)
   assert.ok(fall.uv.every(Number.isFinite)&&fall.p.every(Number.isFinite))
   // A bank endpoint stays at the lip. An adjoining stream instead
   // passes its complete edge and texture coordinates to the next tile.
   for(const sign of [-1,1]){
    const x=t.x+.5*(dx-sign*dz),z=t.z+.5*(dz+sign*dx)
    const key=[x,z,dx,dz,surfaceY(t)].join()
    const edge=new Map()
    for(let j=0;j<fall.p.length/3;j++){
     const [a,h,c]=fall.p.slice(j*3,j*3+3)
     if(Math.abs((a-x)*dz-(c-z)*dx)>1e-7)continue
     edge.set(h,[a,c,fall.uv[j*2],fall.uv[j*2+1]])
    }
    assert.ok(edge.size>=3&&edge.has(surfaceY(t)))
    if(falls.has(key)){
     assert.deepEqual(edge,falls.get(key).edge,def.name+' '+key)
     falls.delete(key);seen.add('joined')
    }else falls.set(key,{edge,x,z})
   }
   seen.add(dx?'east or west':'north or south')
  }
  for(const {edge,x,z} of falls.values())for(const [a,c] of edge.values()){
   assert.equal(x,a,def.name+' horizontal anchor')
   assert.equal(z,c,def.name+' vertical anchor')
   seen.add('anchored')
  }
 }
 assert.deepEqual([...seen].sort(),['anchored','east or west','joined','north or south'])
})
