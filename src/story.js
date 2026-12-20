// Campaign data are registered in a stable order. Only one storyline is shipped.
import {landmarks,locationsFor} from './kanto/atlas.js'
import {requests} from './kanto/plot.js'
import './kanto/requests.js'
export {storyline,requests,cast,guilds,choices,catalogByKey,complete,contextOf,endings,ending} from './kanto/plot.js'
export {crests} from './kanto/leaders.js'
export {bosses,guardianPhase,guardianPhases} from './kanto/legend-rules.js'
export {populations} from './kanto/atlas.js'
export const passes={cut:'Cut',fly:'Fly',swim:'Surf',strength:'Strength',flash:'Flash',burrow:'Dig',phase:'Teleport'}
export const habitat=id=>[...new Set([...locationsFor(id),...requests.filter(q=>q.edict&&q.enemy[0]===id||q.partner===id||q.pick?.includes(id)).map(q=>landmarks[q.place])])]

export const atlasFocus=['pallet','vermilion','pewter','fuchsia','cinnabar','seafoam','indigo','saffron'].map(k=>[landmarks[k].x/12.6,landmarks[k].y/8.4])
