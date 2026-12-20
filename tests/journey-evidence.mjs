// A complete sweep can span hours. Only combine runs which used identical
// game code, battlefields, campaign data, AI and test strategy.
import {difficulties} from '../src/challenges.js'
import {journeyBuild} from './kanto-build-id.mjs'
export const proof=journeyBuild()
export function journeyEvidence(difficulty){
 if(!difficulties.includes(difficulty))throw Error('Unknown journey difficulty')
 return '.work/kanto/champions-'+proof.id+'/'+difficulty.toLowerCase()
}
