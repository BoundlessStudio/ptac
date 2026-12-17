import {battle} from '../src/combat.js'
import {template} from '../src/workshop.js'
import {moves} from '../src/rules.js'

export function repliesSetup(enemy=9,action='Magnetic Tug',caster=1){
 const map=template(-1).map
 map.starts=[[48,25],[50,76]]
 const b=battle({map,team:[caster,38],enemy:[enemy,4],fieldLimit:2,wild:false,level:20,seed:910})
 const [u,ally,v,other]=b.units
 b.cur=u.uid;b.time=0;u.at=0;u.turns=1;b.events=[];b.casts=[]
 ally.at=80;v.at=7;other.at=96
 for(const q of b.units){q.hp=q.max;q.energy=q.cap;q.status={};q.moved=false}
 v.moves=[action,'Harden','Sunny Day','Tailwind']
 u.moves=['Solar Beam','Absorb','Tackle','Splash']
 return {b,u,ally,v,other,m:moves['Solar Beam'],i:50}
}

