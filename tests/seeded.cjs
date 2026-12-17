// Reproduce a particular new game through the real menus. Supply only the
// initial 32-bit value. All subsequent rolls are made by the game.
module.exports=seed=>page=>page.addInitScript(n=>{
 const get=crypto.getRandomValues.bind(crypto)
 crypto.getRandomValues=a=>{
  if(a instanceof Uint32Array&&a.length===1)return a.fill(n)
  return get(a)
 }
},seed)


