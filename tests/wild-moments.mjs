import {field} from './combat-fixture.mjs'
import {plan,auto} from '../src/ai.js'
import {wildGesture,noticeWild} from '../src/kanto/wild-sense.js'
export const examples=[
 [54,null,'curious','Looking around'],[95,'hit','snarl','Defending home'],[104,'hurt','windup','Bracing'],
 [115,'help','windup','Protecting a partner'],[132,null,'look','Studying a form'],[143,'nap','nap','Resting'],
 [143,'hit','shake','Disturbed'],[130,'hit','snarl','Riled up'],
 [144,'Snow','snarl','Snow'],[145,'Thunder','snarl','Thunder'],[146,'Sun','snarl','Sun']
]
export function moment(id,state,difficulty='Standard'){
 const weather=id>=144?state:'Clear'
 const {b,u,v,w}=field({team:[7,1],enemy:id===115?[115,10]:[id],level:50,wild:true,difficulty,weather})
 b.mode='Expedition';b.cur=v.uid
 u.at=55;u.turns=0;v.turns=1;v.at=0
 if(id===54){v.energy=0;u.i=33;b.units[1].i=44}
 if(state==='hit'){v.hp-=3;noticeWild(b,u,v,'hit')}
 if(state==='help'){w.hp=5;noticeWild(b,u,w,'hit')}
 if(state==='hurt')v.hp=Math.ceil(v.max*.25)
 if(state==='nap'){u.i=0;b.units[1].i=11;v.hp=Math.ceil(v.max*.28)}
 const decision=plan(b)
 const expected=wildGesture(b,v,decision)
 const before=structuredClone(b)
 auto(b,decision)
 return {id,state,b,before,v,uid:v.uid,decision,expected}
}
