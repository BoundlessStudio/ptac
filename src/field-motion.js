import {Quaternion} from 'three'

// Apply the same small joint rotations to every sample of the idle clip.
// The gait, key timing, limb lengths and shared Pokédex rig stay intact.
export function fieldIdle(clip,offsets){
 if(!offsets||clip.name!=='idle')return clip
 const idle=clip.clone(),q=new Quaternion()
 for(const track of idle.tracks){
  if(!track.name.endsWith('.quaternion'))continue
  const entry=offsets[track.name.slice(0,-11)]
  if(!entry)continue
  const rotation=new Quaternion().fromArray(entry).normalize()
  for(let i=0;i<track.values.length;i+=4){
   q.fromArray(track.values,i).premultiply(rotation).normalize().toArray(track.values,i)
  }
 }
 return idle
}

