// Flatten the supplied Blender color layers and package each rig as a portable GLB.
// Each .js file is the compressed GLB in a script envelope for offline file:// loading.
import fs from 'node:fs'
import sharp from 'sharp'
import {measureRig,encodeGLB} from './rig-envelope.mjs'
import {gzipSync} from 'node:zlib'
const dst='assets/models'
fs.mkdirSync(dst,{recursive:true})
fs.mkdirSync('.work/glb',{recursive:true})
const pad=(b,c=0)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,c)])
const byte=x=>Math.max(0,Math.min(255,Math.round(x)))
async function bake(root,r,id){
 const data=name=>fs.readFileSync(root+'/'+name)
 // These grayscale textures drive the animated flame opacity in the renderer.
 if([77,78].includes(id)&&/^FireCore/.test(r.name)&&r.albedo){
  return {img:data(r.albedo),alpha:false,type:'image/png'}
 }
 const opaque=id===7731&&/^BodyB/.test(r.name)||id===681&&r.name==='FireA'
 const source=[10041,10141,4501,2611].includes(id)?r.albedo:r.lym||r.albedo
 const eye=/eye/i.test(r.name)
 const fire=/fire|flame/i.test(r.name)
 let {width:w,height:h}=await sharp(data(source)).metadata()
 // The mask on Ninetales carries a full eye highlight, while its layer
 // color is a 2x2 swatch. Preserve the resolution of the actual pattern.
 if(eye&&r.msk){
  const mask=await sharp(data(r.msk)).metadata()
  w=Math.max(w,mask.width);h=Math.max(h,mask.height)
 }
 // Cheek layers on both electric rodents are region selectors. Their
 // albedo already has the final paint, including the round cheek patches.
 const cheek=r.name==='body_c'&&/^pm002[56]_/.test(r.albedo)
 const size=eye?1024:512
 const s=Math.min(1,size/Math.max(w,h))
 w=Math.ceil(w*s);h=Math.ceil(h*s)
 async function read(name,mask=false){
  if(!name)return null
  if(!mask)return sharp(data(name)).ensureAlpha().resize(w,h,{fit:'fill',kernel:'lanczos3'}).raw().toBuffer()
  // RGBA masks store four independent weights. Avoid premultiplication.
  const {data:src,info}=await sharp(data(name)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  if(w===info.width&&h===info.height)return src
  const out=Buffer.alloc(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const j=(Math.floor(y*info.height/h)*info.width+Math.floor(x*info.width/w))*4
   out.writeUInt32LE(src.readUInt32LE(j),4*(y*w+x))
  }
  return out
 }
 const [a,l,m,ao,iris]=await Promise.all([read(r.albedo,opaque),read(r.lym,true),read(r.msk,true),read(r.oa),read(r.iris)])
 if(l&&r.layerUV){
  const [sx,sy,ox,oy]=r.layerUV,src=Buffer.from(l)
  // glTF UVs run down from the top. The Blender mapping runs up from the bottom.
  const wrap=(p,n)=>Math.floor(((p%n)+n)%n)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=wrap((x+.5)*sx+ox*w,w),v=wrap((y+.5-h)*sy-oy*h,h)
   l.writeUInt32LE(src.readUInt32LE(4*(v*w+u)),4*(y*w+x))
  }
 }
 const layers=r.layers.map(arr=>arr.map(v=>byte(255*Math.pow(Math.max(0,v),1/2.2))))
 if(r.eyeUV){
  const [pre,offset,flip]=r.eyeUV
  const src=Buffer.from(a)
  for(let x=0;x<w;x++){
   const u=(x+.5)/w+pre
   const mirror=1-Math.abs(((u%2)+2)%2-1)
   const ix=Math.floor(((flip*(mirror+offset)%1)+1)%1*w)
   for(let y=0;y<h;y++)a.writeUInt32LE(src.readUInt32LE(4*(w*y+ix)),4*(w*y+x))
  }
 }
 let alpha=false
 for(let i=0;i<a.length;i+=4){
  if(l&&![70,10041,10141].includes(id)&&!cheek&&!(id===2611&&!eye)&&!(id===4501&&!eye)){
   for(let k=0;k<4;k++)if(r.weights[k]&&layers[k]){
    const v=Math.min(1,l[i+k]*.00785)
    for(let ch=0;ch<3;ch++)a[i+ch]=byte(a[i+ch]*(1-v)+layers[k][ch]*v)
   }
  }
  let x=i/4%w,y=Math.floor(i/4/w)
  if(iris){
   // Packed eye materials use the alpha channel to reveal the iris under
   // the eyelid. Honour the original mirror direction and texture offsets.
   const [sx,sy,ox,oy]=r.irisUV||[-2,4,0,0]
   const wrap=(p,n)=>Math.floor(((p%n)+n)%n)
   const ix=wrap((x+.5)*sx+ox*w,w),iy=wrap((y+.5)*sy-oy*h,h)
   const p=(iy*w+ix)*4,cover=a[i+3]/255
   for(let ch=0;ch<3;ch++)a[i+ch]=byte(a[i+ch]*cover+iris[p+ch]*(1-cover))
   a[i+3]=255
  }
  if(ao)for(let ch=0;ch<3;ch++)a[i+ch]=byte(a[i+ch]*(.64+.36*ao[i+ch]/255))
  if(id===70&&eye){const f=byte(254-1.9*l[i+1]);a[i]=a[i+1]=a[i+2]=Math.max(15,f);a[i+3]=255}
  if(fire&&l){a[i]=255;a[i+1]=byte(68+l[i+1]*1.3);a[i+2]=byte(20+l[i+1]*.22);a[i+3]=255}
  if(eye&&l&&m&&![70,10041,10141].includes(id)&&m[i]>170)a[i]=a[i+1]=a[i+2]=255
  if(id===9&&eye&&Math.hypot((x/w-.57)/.116,(y/h-.487)/.18)<1){a[i]=41;a[i+1]=23;a[i+2]=23}
  if(id===46&&r.name==='BodyA00'&&x/w>.86&&y/h<.65&&y/h>.34){a[i]=22;a[i+1]=14;a[i+2]=31}
  if(opaque){
   const s=a[i+3]/255
   if(id===7731){
    const t=.5+.5*Math.cos(y/h*6.28+2*Math.sin(x/w*6.28))
    a[i]=byte(125+t*108+s*50);a[i+1]=byte(224-t*62+s*22);a[i+2]=byte(229+s*25)
   }else{
    a[i]=255;a[i+1]=byte(a[i+1]*.75+12+45*s);a[i+2]=byte(14+s*35)
   }
   a[i+3]=255
  }
  if(id===10041&&eye&&a[i]<201){a[i]=25;a[i+1]=17;a[i+2]=11}
  if(id===2611&&eye&&l&&l[i+1]>155&&m[i]<100){a[i]=27;a[i+1]=78;a[i+2]=104}
  if(id===3711&&eye&&l&&l[i+1]>140&&m[i]<100){a[i]=33;a[i+1]=88;a[i+2]=131}
  if(a[i+3]<70)alpha=true
 }
 const sh=sharp(a,{raw:{width:w,height:h,channels:4}})
 const png=eye||alpha||w*h<=128*128
 const img=png?await sh.png({compressionLevel:8}).toBuffer():await sh.jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()
 return {img,alpha,type:png?'image/png':'image/jpeg'}
}
async function pack(n){
 const key=String(n).padStart(3,'0'),root='.work/export/'+key
 if(process.argv.includes('--bounds')){
  const file=fs.readFileSync('.work/glb/'+key+'.glb')
  const end=20+file.readUInt32LE(12)
  return finish(key,JSON.parse(file.toString('utf8',20,end)),file.subarray(end+8))
 }
 const j=JSON.parse(fs.readFileSync(root+'/scene.json'))
 let buf=fs.readFileSync(root+'/scene.bin')
 j.textures=[];j.images=[]
 // Yuka is a projected shadow plane, replaced in-game by contact shading.
 j.meshes[0].primitives=j.meshes[0].primitives.filter(p=>j.materials[p.material].name!=='Yuka')
 j.samplers=[{wrapS:10497,wrapT:10497},{wrapS:33648,wrapT:10497}]
 let cache=new Map()
 for(const mat of j.materials){
  const r=mat.extras
  const pbr=mat.pbrMetallicRoughness={metallicFactor:0,roughnessFactor:.84}
  mat.doubleSided=true
  if(!r.albedo&&j.extras.dex===25&&r.name.startsWith('body_a.'))r.albedo='pm0025_00_00_body_a_alb.png.png'
  if(r.name==='Yuka'){mat.alphaMode='BLEND';pbr.baseColorFactor=[.12,.04,.20,.12]}
  else if(r.name==='smoke'){
   mat.alphaMode='BLEND';mat.doubleSided=false
   pbr.baseColorFactor=[.43,.12,.78,.21]
  }else if(r.name==='clearEye'||(+n===46&&r.name==='BodyA01')){mat.alphaMode='BLEND';pbr.baseColorFactor=[.9,.91,1,.03]}
  else if(r.name.startsWith('FireMask')){mat.alphaMode='BLEND';mat.doubleSided=false;pbr.baseColorFactor=[651,10561].includes(+n)?[.06,.63,.94,.4]:[1,.36,.015,.26]}
  else if(r.name.startsWith('FireCore')&&![77,78].includes(+n)){pbr.baseColorFactor=+n===651?[.015,.26,.96,1]:+n===10561?[.02,.84,.65,1]:[1,.25,.01,1];mat.emissiveFactor=pbr.baseColorFactor.slice(0,3).map(x=>x*.18)}
  else if(r.albedo){
   const {img,alpha,type}=await bake(root,r,+n)
   const hash=img.toString('base64')
   let tex=cache.get(hash)
   if(tex==null){
    const bv=j.bufferViews.push({buffer:0,byteOffset:buf.length,byteLength:img.length})-1
    buf=Buffer.concat([buf,pad(img)])
    const ix=j.images.push({bufferView:bv,mimeType:type})-1
    tex=j.textures.push({source:ix,sampler:+r.mirror})-1
    cache.set(hash,tex)
   }
   pbr.baseColorTexture={index:tex}
   if(alpha){mat.alphaMode='MASK';mat.alphaCutoff=.36}
  }else pbr.baseColorFactor=[...r.base,1]
  delete mat.extras
 }
 j.buffers[0].byteLength=buf.length
 return finish(key,j,buf)
}
async function finish(key,j,buf){
 const {fit,n}=await measureRig(j,buf,+key)
 j.scenes[0].extras={...j.scenes[0].extras,fit}
 const out=encodeGLB(j,buf)
 fs.writeFileSync('.work/glb/'+key+'.glb',out)
 const gz=gzipSync(out,{level:8})
 fs.writeFileSync(dst+'/'+key+'.js','window.__fieldModel('+Number(key)+',"'+gz.toString('base64')+'");')
 console.log('PACKED',key,j.animations.length,n+' poses',Math.ceil(gz.length/1024)+'kb',j.extras.warnings.join(', '))
}
const ids=process.argv.slice(2).filter(v=>v!=='--bounds')
const keys=fs.readdirSync('.work/export').filter(n=>+n!==12531&&(!ids.includes('forms')||+n>151)&&(!ids.includes('base')||+n<=151))
for(const n of ids.length&&!ids.includes('forms')&&!ids.includes('base')?ids:keys)try{await pack(n)}catch(e){console.error('FAILED',n,e);process.exitCode=1}
const manifest={}
for(const name of fs.readdirSync(dst).filter(k=>k.endsWith('.js'))){
 const key=name.split('.')[0]
 const glb=fs.readFileSync('.work/glb/'+key+'.glb')
 const j=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
 const triangles=j.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+j.accessors[p.indices].count/3,0)
 manifest[+key]={path:dst+'/'+name,bytes:fs.statSync(dst+'/'+name).size,rig:j.skins[0].joints.length,...j.extras,triangles}
}
for(const [key,v] of Object.entries(manifest))if(+key>151)(manifest[v.dex].variants??=[]).push(+key)
fs.writeFileSync('assets/manifest.json',JSON.stringify(manifest,null,1))
const forms=Object.fromEntries(Object.entries(manifest).filter(([k])=>+k>151).map(([k,v])=>[k,[v.dex,Object.keys(v.clips)]]))
fs.writeFileSync('src/variants.js','// Generated by tools/pack.mjs from the supplied collection.\nexport const variants='+JSON.stringify(forms)+'\n')

