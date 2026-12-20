import {complete,catalogByKey} from '../story.js'
import {landmarks,placeEnding} from './atlas.js'
import {investigation,pendingChoice,unmet,missionAt} from './progress.js'
import {travelPlan} from './travel.js'

// Spoken directions depend on where the player is standing. Keep the
// original invitation intact when the player reads it again on arrival.
export function checkIn(c,q){
 if(c.place===q.place)return 'You’re here · '+landmarks[q.place].name
 const tracking=c.focus===q.key
 if(tracking&&c.destination===q.place){
  const trip=travelPlan(c,q.place)
  if(trip.to&&trip.to!==q.place)return 'Next stop · '+landmarks[trip.to].name+' · Then '+landmarks[q.place].name
  if(trip.to)return 'On the way to '+landmarks[q.place].name
 }
 return landmarks[q.place].name
}

export function caseReport(c){
 const {text,next,missing}=investigation(c)
 const here=next.find(q=>q.place===c.place)
 if(here?.key==='raid')return 'You’re inside the Rocket Hideout. Look for the lift under the Game Corner.'
 if(here?.key==='lift')return 'Your rival has the service key. Help the staff escape from Silph Co.'
 if(here?.key==='riverside')return 'You’re in Cerulean City. Look for your rival by the river.'
 if(!next.length&&missing.some(q=>q.place===c.place)){
  const q=missing.find(q=>q.place===c.place)
  return 'You can investigate “'+q.title+'” here. '+(missing.length===1?'It’s the last report we need for Silph Co.':text)
 }
 return text
}

export function pausedStep(c){
 const pick=pendingChoice(c)
 if(pick?.pick)return 'Choose a partner for “'+pick.title+'” before you head out again.'
 if(pick)return 'Finish your decision for “'+pick.title+'”. Then we can plan your next stop.'
 if(c.puzzle)return 'Finish the puzzle or return to your map before you choose another destination.'
}

export function nextTrip(c){
 if(!c.destination||c.destination===c.place||!landmarks[c.destination])return
 const trip=travelPlan(c,c.destination)
 if(!trip.to)return
 const to=landmarks[c.destination]
 const q=catalogByKey[c.focus]
 const lead=q&&q.place===to.id&&!complete(c,q)&&!unmet(c,q)?'You’re following “'+missionAt(c,q).title+'”. ':''
 return {place:to.id,text:lead+(trip.to===to.id?'Your next stop is '+placeEnding(to):
  'On the way to '+to.name+', stop at '+placeEnding(landmarks[trip.to]))}
}
