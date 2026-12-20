// Keep only the orbit and zoom between fields. A pan follows a particular
// tile and a cinematic belongs to a single attack, so neither is retained.
const tau=Math.PI*2
const within=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
export function savedView(value){
 if(!value||!Number.isFinite(value.angle)||!within(value.pitch,.32,1.52)||!within(value.zoom,.42,2.65))return
 return {angle:value.angle%tau,pitch:value.pitch,zoom:value.zoom}
}
export function startView(settings,mobile,locked){
 const view=!locked&&settings.rememberView&&savedView(settings.camera)
 if(!view)return {angle:.507,pitch:.58,zoom:1,x:0,y:0}
 return {...view,zoom:Math.max(mobile?.42:.64,view.zoom),x:0,y:0}
}
export function setView(settings,view,kind){
 if(!settings.rememberView)return false
 if(kind==='reset'){delete settings.camera;return true}
 // A phone may have pulled back to frame a second target, a switch or
 // the whole field since the last pinch. Orbiting must not save that fit.
 const zoom=kind==='orbit'?settings.camera?.zoom??1:view.zoom
 const next=savedView({...view,zoom})
 if(!next)return false
 settings.camera=next
 return true
}
