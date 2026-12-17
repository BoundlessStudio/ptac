// Shared by move resolution, the Pokédex and held-item comparisons.
// Adjacent allies and water can supply additional protection on the field.
export const conditions=['burn','poison','snare','slow','stun','sleep','marked']
export const ailment=k=>conditions.includes(k)
export function innateBlock(v,k){
 if(k==='burn'&&v.types.includes('Fire'))return 'Fire type'
 if(k==='poison'){
  if(v.types.includes('Poison'))return 'Poison type'
  if(v.types.includes('Steel'))return 'Steel type'
 }
 if(v.boss&&['stun','sleep'].includes(k))return 'Guardian'
 if(k==='stun'&&(v.passive==='Static'||v.passive==='Limber')||k==='snare'&&v.passive==='Light feet'||
   k==='slow'&&['Clear scales','Frost coat'].includes(v.passive)||
   k==='sleep'&&v.passive==='Clarity')return v.passive
 return ''
}

