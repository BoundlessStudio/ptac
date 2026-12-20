// These weights apply only to legal, useful options from the existing
// trainer planner. Its KO checks, movement and friendly fire rules still run.
export function preference(b,u,m,src,target,follow){
 const style=b.community.strategy
 const spacing=Math.abs(src.x-target.x)+Math.abs(src.z-target.z)
 const stop=['push','pull','throw','swap','interrupt','flinch','sleep','slow','snare','wall','vines'].includes(m.effect)
 const setup=['help','weather','splash','defenseDown','spDefenseDown'].includes(m.effect)
 const help=m.p<0||m.target==='ally'||['reflect','screen','cleanse','protect'].includes(m.effect)
 const pressure=m.p>0?(m.delay||m.recharge?9:14)-Math.min(5,spacing):0
 switch(style){
  case 'Aggressive':return pressure+(m.effect==='dash'?9:0)
  case 'Defensive':return (help?16:0)+(m.p>0?Math.min(8,spacing*2):0)+(src.h>=2?3:0)
  case 'Control':return stop?21:!m.p&&m.target==='enemy'?12:m.shape!=='single'?6:0
  case 'Combination':return follow?25:setup?16:m.shape!=='single'?5:0
  case 'Adaptive':return u.hp*2<=u.max?(help?20:stop?13:spacing):(stop&&b.casts.some(v=>v.uid!==u.uid)?19:pressure)
  default:return 0
 }
}
export function creditAttack(b,u,v,lost,info){
 const stats=b.community.stats
 const hit=stats[u.uid]??={damage:0,kos:0,super:0,combos:0}
 hit.damage+=lost
 if(!v.hp)hit.kos++
 if(info.effective)hit.super++
 if(info.assist)hit.combos++
}
