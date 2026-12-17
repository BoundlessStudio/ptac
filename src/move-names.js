// Names in version 28 and earlier are also keys in saved teams and casts.
// Only translate move fields. A held Magnet and a nickname must never change.
const renamed={
 Raincall:'Rain Dance',Noonday:'Sunny Day','Sap tap':'Mega Drain','Gravel spray':'Rock Tomb',
 'Poison fang':'Poison Fang','Metal claw':'Metal Claw','Static veil':'Static Boost',
 Magnet:'Magnetic Tug',Numb:'Venom Jet','Thought lock':'Mind Burst','Drake breath':'Dragon Stream'
}
export const currentName=name=>typeof name==='string'&&Object.hasOwn(renamed,name)?renamed[name]:name

// This pass runs on decoded data after cleanTree, before validating references.
// Teams also occur inside saved runs, custom rules, past evolutions and the Hall.
export function updateMoveNames(node){
 if(!node||typeof node!=='object')return
 for(const key of ['moves','legacy','learned']){
  const names=node[key]
  if(Array.isArray(names))for(let i=0;i<names.length;i++)names[i]=currentName(names[i])
 }
 if(typeof node.assist?.move==='string')node.assist.move=currentName(node.assist.move)
 if(Array.isArray(node.casts))for(const c of node.casts)if(typeof c?.name==='string')c.name=currentName(c.name)
 for(const child of Object.values(node))updateMoveNames(child)
}
