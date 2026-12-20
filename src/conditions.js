// Shared by move resolution, the Pokédex and held-item comparisons.
// Adjacent allies and water can supply additional protection on the field.
export const conditions=['burn','poison','snare','sleep','paralysis','flinch','seed','bind','toxic','confusion','pursuit','grounded']
export const ailment=k=>conditions.includes(k)
export function innateBlock(v,k){
 if(k==='burn'&&v.types.includes('Fire'))return 'Fire type'
 if(k==='poison'||k==='toxic'){
  if(v.types.includes('Poison'))return 'Poison type'
  if(v.types.includes('Steel'))return 'Steel type'
 }
 if(k==='paralysis'&&v.types.includes('Electric'))return 'Electric type'
 if(k==='paralysis'&&v.passive==='Limber'||k==='flinch'&&v.passive==='Inner Focus'||
    k==='confusion'&&v.passive==='Own Tempo'||k==='sleep'&&['Insomnia','Vital Spirit'].includes(v.passive)||
    k==='attackDown'&&v.passive==='Hyper Cutter'||
    (k==='slow'||k.endsWith('Down'))&&v.passive==='Clear Body')return v.passive
 if(k==='seed'&&v.types.includes('Grass'))return 'Grass type'
 if(v.boss&&['sleep','flinch','seed','bind'].includes(k))return 'Boss'
 return ''
}

