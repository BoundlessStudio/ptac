// Reproduce a campaign report row with e.g. node tests/kanto-review-trips.mjs 2.
// The argument is the Badge count at which to follow the missing lead to
// Silph. Add --resume to continue that trainer's local checkpoint.
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const matrix=[
 // report directory, trainer, starter, catch, Silph, Mt. Moon, Gym order, play options
 ['early-moon','Kai',25,69,'League','Rescue','4062153','--postgame --collect'],
 ['review-ember','Ember',4,19,'Rescue','Research','6031524','--direct --landscape'],
 ['review-ivy','Ivy',1,19,'Rescue','Rescue','3456201','--direct --forest --difficulty=Relaxed --mobile --engine=webkit'],
 ['review-brook','Brook',7,69,'League','League','2504316','--direct --landscape'],
 ['review-fern','Fern',1,69,'Research','Rescue','1320564','--practice-relay --second'],
 ['review-storm','Storm',25,19,'Research','Research','5104362','--engine=firefox'],
 ['review-ash','Ash',4,69,'League','League','0624351','--mobile --difficulty=Expert'],
 ['late-moon','Rei',7,19,'Research','League','0524613','--postgame']
]
export const reviewTrips=matrix.map(([run,trainer,first,pick,group,path,order,play],rocketAt)=>{
 const options=play.split(' ')
 const engine=options.includes('--engine=webkit')?'WebKit':options.includes('--engine=firefox')?'Firefox':'Chromium'
 const size=options.includes('--mobile')?'portrait':options.includes('--landscape')?'landscape':'desktop'
 const args=['--candidate','--read-story','--milestones','--portraits','--scenes','--adapt','--scout','--mentors','--try-stone',
  '--rocket-at='+rocketAt,'--run='+run,'--trainer='+trainer,'--first='+first,'--pick='+pick,'--group='+group,
  '--path='+path,'--order='+order,...options]
 return {run,trainer,first,pick,group,path,order,rocketAt,channel:engine+' · '+size,args}
})
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const index=process.argv[2]
 assert.match(index||'',/^[0-7]$/,'Choose the Badge count at Silph Co. from 0 through 7.')
 const r=spawnSync(process.execPath,['tests/adventure.mjs',...reviewTrips[index].args,...process.argv.slice(3)],{stdio:'inherit',windowsHide:true})
 if(r.error)throw r.error
 process.exitCode=r.status??1
}
