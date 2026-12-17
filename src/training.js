// Stat order matches the species records. One choice on each row, in type order.
// Each pair trains a primary stat and a smaller complementary stat.
export const statKeys=['max','attack','defense','spAttack','spDefense','speed']
export const statNames=['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed']
export const statLong=['HP','Attack','Defense','Special Attack','Special Defense','Speed']
const scale=[3,1,1,1,1,2]
const paths={
 Fire:     'IV AV HI IA',
 Water:    'WH IH DI WI',
 Grass:    'HW WD IH HD',
 Electric: 'VI IV VD IW',
 Ice:      'ID WI VI DI',
 Fighting: 'AH DA VA AD',
 Poison:   'WD VH HW IV',
 Ground:   'AD HD AW DH',
 Flying:   'VA VI AV VH',
 Normal:   'HA AH DV HA',
 Rock:     'DH AD HD DA',
 Psychic:  'IW VW WI VI',
 Bug:      'VD DV AH VA',
 Ghost:    'VW IW VH VI',
 Dragon:   'AI IA HA AI',
 Dark:     'AV VA IA VW',
 Steel:    'DW DH AD WD',
 Fairy:    'WI WH IW HW',
 Balance:  'HD HW VW AH'
}
// H health, A attack, D defense, I special attack, W special defense, V speed.
const index=c=>'HADIWV'.indexOf(c)
export const trainingTypes=types=>[types[0],types[1]||'Balance']
export function trainingOptions(types){
 const branches=trainingTypes(types).map(t=>paths[t].split(' '))
 return Array.from({length:8},(_,i)=>Array.from(branches[i%2][i>>1],(c,n)=>{
  const j=index(c)
  return {key:statKeys[j],name:statNames[j],value:scale[j]*(n?1:3)}
 }))
}
export function trainingBonus(types,skills){
 const totals=Object.fromEntries(statKeys.map(k=>[k,0]))
 if(skills.length){
  const options=trainingOptions(types)
  for(const i of skills)for(const {key,value} of options[i])totals[key]+=value
 }
 return totals
}

