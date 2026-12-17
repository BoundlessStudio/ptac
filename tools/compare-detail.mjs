// Measure silhouettes in actual rendered frames, including alpha cutouts.
import fs from 'node:fs'
import {resolve} from 'node:path'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const dir=resolve('.work/review',process.argv[2]||'renders')
const all=[]
for(const path of fs.readdirSync(dir).filter(f=>/^\d+$/.test(f)&&+f<=151)){
 const file=name=>resolve(dir,path,name)
 if(!fs.existsSync(file('stats.json')))continue
 const stats=JSON.parse(fs.readFileSync(file('stats.json')))
 const read=async name=>sharp(file(name+'.png')).ensureAlpha().raw().toBuffer()
 const [field,color,shiny,ink]=await Promise.all(['field','idle','shiny','selected'].map(read))
 function compare(a,b){
  let union=0,distinct=0,diff=0,missing=0,gain=0,bright=0
  for(let i=0;i<a.length;i+=4){
   const p=a[i+3],q=b[i+3]
   const common=Math.min(p,q)/255
   union+=Math.max(p,q)/255;distinct+=Math.abs(p-q)/255
   if(p>128&&q<64)missing++
   if(q>128&&p<64)gain++
   for(let j=0;j<3;j++){
    diff+=common*Math.abs(a[i+j]-b[i+j])/3
    bright+=common*b[i+j]/3
   }
  }
  const value=n=>Number((n/union).toFixed(4))
  return {split:value(distinct),missing:value(missing),gain:value(gain),error:value(diff),brightness:value(bright)}
 }
 all.push({id:stats.id,name:stats.name,shade:compare(color,shiny),selected:compare(field,ink)})
}
fs.writeFileSync(resolve(dir,'comparisons.json'),JSON.stringify(all))
for(const [kind,label,dir] of [['shade','error',1],['shade','brightness',-1],['selected','gain',-1]]){
 console.log(kind,label,all.sort((a,b)=>dir*(a[kind][label]-b[kind][label])).slice(0,10).map(m=>m.id+'='+m[kind][label]).join(' '))
}
for(const {id,shade,selected} of all){
 assert.ok(selected.missing<.005,'Selection effect removed pixels '+id)
 assert.ok(shade.split<.02,'Shiny silhouette '+id)
}
console.log(all.length,'standard / shiny and field / selected comparisons')

