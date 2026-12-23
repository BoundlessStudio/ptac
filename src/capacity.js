// A journey has one collection. Party members count toward the limit.
// A catch on a suspended field has not reached the PC yet.
import {ballCount,localBallLoan} from './balls.js'
export const collectionLimit=5000
export const freeSpaces=c=>Math.max(0,collectionLimit-c.box.length)
export const hasBallSupply=(c,q)=>!!(q.emergency||q.supplies||localBallLoan(q)||ballCount(c.bag))
export function canBringBalls(c,q){
 return !q.wild||!!q.tutorial||!!freeSpaces(c)&&hasBallSupply(c,q)
}
export const boxFull='PC Storage is full. Open the PC to release a duplicate first.'
export const blockedCatch=b=>b.catchLimit!=null&&b.captured.length>=b.catchLimit
export const lessonCatch=b=>b.tutorial==='catch'||b.tutorial==='catch2'
export function catchAllowed(b,v){
 return !!v?.wild&&!blockedCatch(b)&&(!lessonCatch(b)||v.uid===b.mark&&!b.captured.length)
}
export function setCatchLimit(c,b){
 if(!b.wild||b.reward)return
 // Freeze only the number of possible catches, never the collection.
 const left=freeSpaces(c)
 if(left<6)b.catchLimit=left
 else delete b.catchLimit
}
export function rewardSpace(q){
 return Number(!!(q?.partner||q?.pick||q?.trial?.previous&&!q.trial.joined||q?.tutorial&&q.wild))
}
