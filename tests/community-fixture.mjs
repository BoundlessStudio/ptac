import {viridian,save,verify} from './kanto-path.mjs'
import {withParty} from './kanto-fixtures.mjs'
import {newChallenge,loaners} from '../src/community/design.js'
import {bookKey} from '../src/community/records.js'

// Sample cards exercise the same creator as real players, then select
// preset rentals to keep the codec and simulation fixtures reproducible.
export const challengeTemplate=(portrait=1)=>({...newChallenge(viridian(25),portrait),team:loaners()})

export async function seedLeagueProfile(target){
 const c=withParty(viridian(25),[25,9,6,3,94,143],50)
 c.cityStep=5
 verify(c)
 const raw=JSON.stringify(save(c))
 await target.addInitScript(data=>{
  if(location.protocol==='about:'||localStorage.getItem('ptac-kanto-3-1'))return
  localStorage.setItem('ptac-kanto-3-1',data)
  localStorage.setItem('ptac-kanto-3-slot','1')
 },raw)
 return {key:bookKey(c),raw}
}
