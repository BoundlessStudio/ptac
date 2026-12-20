import {derive,species} from './roster.js'

// A form is a snapshot, never a reference to another member or an alternate
// cosmetic. IDs, HP, EP, conditions, equipment and battle roles stay put.
export const formStats=['attack','defense','spAttack','spDefense','speed','steps','jump']
export const transformGuide='Ditto knows only Transform. Choose an ally or opponent in range to copy its form, moves, types, Ability, movement and non-HP stats. Ditto keeps its HP, remaining energy, held item, conditions and its own stat stages. Recall Ditto to choose a new form.'
export function canCopy(u,v){
 return !!(v&&v!==u&&v.uid!==u.uid&&v.hp&&!v.reserve&&!v.left&&v.id!==132&&
  !v.original&&!u.original&&v.moves.some(k=>k!=='Transform'))
}
export function needsStruggle(b,u){
 return u.moves.length===1&&u.moves[0]==='Transform'&&!!b.units&&!b.units.some(v=>canCopy(u,v))
}
function characteristics(v,held){
 const values={types:v.types.slice(),moves:v.moves.slice(),mode:v.mode,passive:v.passive}
 // Equipment bonuses are already baked into a fighter's stats. Substitute
 // only the gear contribution so neither trainer lends or duplicates items.
 const swap=v.held!==held
 const before=swap&&derive(v),after=swap&&derive({...v,held})
 for(const k of formStats)values[k]=v[k]+(swap?after[k]-before[k]:0)
 return values
}
export function transform(u,v){
 if(!canCopy(u,v))return false
 u.original=characteristics(u,u.held)
 u.transformed=v.id
 Object.assign(u,characteristics(v,u.held))
 return true
}
export function revert(u){
 if(!u.original)return
 const {moves,types,mode,passive}=u.original
 u.moves=moves
 u.types=types
 if(u.transformed){
  u.mode=mode
  u.passive=passive
  for(const k of formStats)u[k]=u.original[k]
 }
 // A lock on a move copied from the field ends with the form. This
 // also covers capture, which never goes through a normal recall.
 delete u.locked
 delete u.original
 delete u.transformed
}
export const formNameOf=u=>u.transformed?species[u.transformed].name:''
