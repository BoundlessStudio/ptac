import {trailSpeed,trailGoal} from '../trails.js'
import {receiver} from './silph.js'

// A second clue is the last one, even if a fast scout or the Silph
// receiver would normally find two. Pinning a species doesn't roll a group.
export function trailSteps(c,known=0){
 if(known===trailGoal-1)return 'One clue left. Win an expedition in a marked habitat to finish the trail.'
 if(c&&receiver(c))return 'Your Silph receiver finds both clues when you win one expedition in a marked habitat.'
 return 'Win in a marked habitat for one clue. Send out a partner with at least '+trailSpeed+' Speed for two. Use its Party stat, including gear.'
}
