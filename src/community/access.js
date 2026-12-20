import {validTrainer} from '../trainer.js'
import {worldOpen} from '../kanto/travel.js'
import {complete} from '../story.js'

// Relay opens the world whether the lessons were played or skipped. The
// optional city tour, practice replays and shared lesson preferences don't count.
const opening=['duel','catch','catch2','relay']
export const leagueHint='Finish or skip Oak’s four opening lessons to unlock Community League.'
export const hasTrainer=c=>validTrainer(c?.trainer)&&!!c.order?.length
export const communityOpen=c=>hasTrainer(c)&&Array.isArray(c.done)&&worldOpen(c)&&opening.every(k=>complete(c,k))
export const lessonCount=c=>Array.isArray(c?.done)?opening.filter(k=>complete(c,k)).length:0
export const playerName=c=>c.trainer.name||'Trainer '+c.trainer.number
