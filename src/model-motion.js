// Blender clips use two coordinate systems. The field path owns travel.
// Keep the animated gait and measure the distance before removing root drift.
export function prepareMotion(g,key){
 const run=g.animations.find(c=>c.name==='run')
 const position=run?.tracks.find(t=>/^origin\.position$/i.test(t.name))
 if(position){
  const p=position.values
  const x=p.at(-3),z=p.at(-1)
  g.stride=Math.hypot(x,z)
  // Some exports carry the last frame of the run into unrelated clips
  // as a constant Origin track. Only neutralize that exact translation.
  // Attacks that lunge out and return, and all vertical motion, stay intact.
  if(g.stride>0)for(const clip of g.animations){
   if(clip===run)continue
   const v=clip.tracks.find(t=>t.name===position.name)?.values
   if(!v||v[0]!==x||v[2]!==z)continue
   let frozen=true
   for(let i=3;i<v.length;i+=3)if(v[i]!==x||v[i+2]!==z){frozen=false;break}
   if(frozen)for(let i=0;i<v.length;i+=3){v[i]=0;v[i+2]=0}
  }
  for(let i=0;i<p.length;i+=3){p[i]=0;p[i+2]=0}
 }
 // These flight/swim clips were authored at a different world altitude than
 // battle idle. Shift the entire curve, preserving vertical wing strokes.
 if([16,21,118,11801].includes(key)){
  const waist=name=>g.animations.find(c=>c.name===name)?.tracks.find(t=>/^waist\.position$/i.test(t.name))?.values
  const mid=p=>{
   let lo=Infinity,hi=-Infinity
   for(let i=1;i<p.length;i+=3){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i])}
   return (lo+hi)/2
  }
  const ref=waist('idle')
  if(ref)for(const name of ['run','rest']){
   const v=waist(name)
   if(!v)continue
   const delta=mid(ref)-mid(v)
   for(let i=1;i<v.length;i+=3)v[i]+=delta
  }
 }
}

