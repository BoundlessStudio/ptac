import {moveStyles} from './skill-style.js'

// Small accents over the authored take. Each rotation is relative to the
// current sampled joint, and is removed before the next mixer evaluation.
export function gestureFor(name){
 switch(name){
  case 'Tri Attack':return 'triple'
  case 'Sludge Bomb':case 'Seed Bomb':return 'lob'
  case 'Lick':case 'Bind':case 'Wrap':return 'reach'
  case 'Iron Tail':case 'Poison Tail':case 'Dragon Tail':case 'Tail Whip':return 'tail'
  case 'Low Kick':case 'Low Sweep':case 'Jump Kick':return 'kick'
  case 'Fire Punch':case 'Ice Punch':case 'Thunder Punch':case 'Brick Break':return 'punch'
  case 'Vine Whip':case 'Power Whip':return 'whip'
  case 'Psychic':case 'Confusion':return 'focus'
  case 'Thunder':case 'Storm Call':return 'sky'
  case 'Thunder Shock':case 'Shock Wave':return 'spark'
  case 'Icy Wind':case 'Heat Wave':return 'sweep'
  case 'Hydro Pump':return 'pump'
 }
 return moveStyles[name]
}

export function jointPerformance(body,id){
 const bones=new Map(),saved=new Map(),changed=[]
 body.traverse(b=>{
  if(b.isBone)bones.set(b.name.toLowerCase(),b)
 })
 const pick=(...names)=>names.map(k=>bones.get(k)).find(Boolean)
 const waist=pick('waist'),spine=pick('spine_02','spine2','spine_01','spine','neck_01')||waist
 const head=pick('head','head1','head_a','spine_a_02','neck')||spine
 const jaw=pick('jaw','lower_jaw','lowerbeak','lower_jaw_a_01')
 const left=pick('left_arm_01','larm','left_arm','left_arm_a')
 const right=pick('right_arm_01','rarm','right_arm','right_arm_a')
 const tail=pick('tail_01','tail1','tail')
 const star=id===120||id===121
 let kind='',seconds=1,elapsed=0,contact=.45
 function restore(){
  for(const joint of changed)joint.quaternion.copy(saved.get(joint))
  changed.length=0
 }
 function rotate(b,x=0,y=0,z=0){
  if(!b)return
  if(!changed.includes(b)){
   if(!saved.has(b))saved.set(b,b.quaternion.clone())
   else saved.get(b).copy(b.quaternion)
   changed.push(b)
  }
  if(x)b.rotateX(x)
  if(y)b.rotateY(y)
  if(z)b.rotateZ(z)
 }
 function start(action,duration,impact=.45){
  restore()
  kind=action;seconds=duration;elapsed=0;contact=impact
 }
 function sample(dt){
  if(!kind)return
  elapsed+=dt
  const p=elapsed/seconds
  if(p>=1){kind='';return}
  const x=Math.min(1,p/contact),j=Math.max(0,(p-contact)/(1-contact))
  const load=Math.sin(x*Math.PI),fire=x*x*(1-j)**2,hold=Math.sin(p*Math.PI)
  const snap=fire-.48*load,swing=Math.sin(2*Math.PI*p)*hold
  if(id===81||id===82){
   for(const [index,suffix] of (id===81?['']:['_a','_b','_c']).entries()){
    const twist=kind==='triple'?hold*Math.sin(2*Math.PI*(p-index/3)):
     kind==='beam'||kind==='spark'?1.3*snap:kind==='arc'||kind==='sky'?3.1*swing:.42*swing
    rotate(bones.get('left_arm'+suffix),twist)
    rotate(bones.get('right_arm'+suffix),-twist)
   }
  }
  if(id===109){
   if(kind==='lob')rotate(waist,.3*snap,0,.18*load)
   if(kind==='mist'||kind==='venom')rotate(waist,.19*hold,.29*swing)
  }
  if(id===110){
   const lob=kind==='lob'
   rotate(bones.get('spine_b_01'),(lob?-.28:.1)*snap,(lob?-.38:.16)*hold)
   rotate(bones.get('spine_a_01'),(lob?.16:-.12)*snap,(kind==='spray'?-.21:.08)*hold)
  }
  if(id===91){
   const open=kind==='pump'||kind==='jet'||kind==='crest'?.16:kind==='beam'?-.065:.055
   rotate(bones.get('upper_jaw_a'),-open*hold)
   rotate(jaw,open*hold)
   if(kind==='swirl')rotate(waist,0,.49*swing,.18*swing)
  }
  if(id===64||id===65){
   const fan=kind==='focus'?(id===65?-.48:.42):kind==='sphere'?-.36:.16
   rotate(left,kind==='mind'?-.08*hold:.19*snap,0,fan*hold)
   rotate(right,kind==='mind'?.43*snap:.19*snap,0,-fan*hold)
  }
  if(id===116){
   if(kind==='bubbles')rotate(bones.get('nose_01'),.17*hold*Math.sin(6*Math.PI*p))
   if(kind==='pump')rotate(spine,-.24*fire)
  }
  if(star){
   if(kind==='pump'||kind==='jet')rotate(right,.35*snap,0,-.22*load)
   if(kind==='swirl'&&id===121)rotate(tail,0,0,-1.8*swing)
  }
  if(star&&['swirl','crest','stars','gem'].includes(kind)){
   rotate(waist,0,0,(kind==='swirl'?2.2:.8)*swing)
   return
  }
  switch(kind){
   case 'jaw':case 'reach':
    rotate(head,.18*snap)
    rotate(jaw,.26*load-.08*fire)
    if(id===108)rotate(pick('tongue1'),0,.3*swing)
    break
   case 'tail':case 'whip':
    rotate(tail,0,.68*swing)
    rotate(spine,.05*hold,.25*snap)
    break
   case 'cuts':case 'punch':
    rotate(spine,0,.21*snap);rotate(right,.22*snap,0,.09*hold);break
   case 'kick':
    rotate(spine,-.13*snap);rotate(pick('right_leg_01','rthigh'),.25*snap);break
   case 'spray':case 'torch':case 'jet':case 'sweep':case 'pump':
    rotate(head,kind==='pump'?.24*snap:.11*snap,(kind==='spray'?.24:kind==='sweep'?.44:.055)*swing)
    rotate(jaw,.13*hold);break
   case 'beam':case 'lob':case 'sky':
    rotate(head,(kind==='beam'?.11:.22)*snap);rotate(spine,-.09*load);break
   case 'focus':case 'energy':case 'strength':
    rotate(spine,-.12*hold);rotate(left,0,0,.18*hold);rotate(right,0,0,-.18*hold);break
   case 'cleanse':case 'mist':case 'smoke':
    rotate(head,0,.17*hold*Math.sin(p*4*Math.PI));break
   case 'flinch':case 'brace':case 'veil':case 'shield':
    rotate(spine,.14*fire);rotate(head,-.08*hold);break
   case 'lure':case 'watch':case 'give':
    rotate(head,.13*swing,(kind==='give'?-.18:.25)*hold,.07*swing);break
   case 'swallow':case 'recover':case 'bite':
    rotate(head,.17*swing);rotate(jaw,.1*load);break
   case 'dash':case 'speed':case 'boots':case 'rush':
    rotate(spine,.13*snap);break
   case 'bubbles':case 'pulse':
    rotate(head,.12*hold*Math.sin(p*6*Math.PI));break
   default:rotate(head,.075*snap)
  }
 }
 return {restore,start,sample}
}
