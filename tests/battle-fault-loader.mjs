// Only loaded in a fault-check subprocess. The source on disk stays intact.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
const [file,original,mutated]=JSON.parse(process.env.BATTLE_FAULT)
const target=new URL('../src/'+file+'.js',import.meta.url).href
registerHooks({load(url,context,next){
 if(url!==target)return next(url,context)
 const src=readFileSync(new URL(url),'utf8').replaceAll('\r\n','\n')
 if(src.split(original).length!==2)throw Error('Ambiguous or missing target in '+file+'.js — '+original)
 console.log('BATTLE_FAULT_LOADED')
 return {format:'module',source:src.replace(original,()=>mutated),shortCircuit:true}
}})
