import {V,span} from './fx-parts.js'

// Sample in local 3D space, then orient the path around the caster or the
// recipient. No dependence on screen resolution or the battle clock.
export function follow(row,t,p=V()){
 const u=span(t,row[0],row[1]),v=1-u
 const a=v*v,b=2*v*u,c=u*u
 p.set(a*row[2]+b*row[5]+c*row[8],a*row[3]+b*row[6]+c*row[9],a*row[4]+b*row[7]+c*row[10])
 return u
}


