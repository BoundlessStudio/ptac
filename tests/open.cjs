require('./launch.cjs')(async({page,snap,cmd})=>{
 console.log(await page.evaluate(()=>({units:game.b.units.map(u=>[u.name,u.uid,u.side,u.i,u.moves]),paths:[...game.paths.keys()],cur:game.b.cur})))
 await snap('open')
 await cmd('skills');await snap('skills')
 await cmd('menu');await snap('pause')
 await cmd('close');await cmd('move')
 for(let [width,height] of [[1280,720],[1024,768],[844,390],[390,844]]){await page.setViewportSize({width,height});await snap('open'+width)}
},1480,900)

