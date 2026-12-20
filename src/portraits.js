import {cast} from './story.js'
import {esc,sheetImage} from './icons.js'

// Atlas coordinates belong to each speaker, independent of dialog layout.
export function portraitRole(i){
 if([0,12].includes(i))return 'research'
 if([2,3,13].includes(i))return 'rescue'
 if(i>=4&&i<12)return 'gym'
 if(i>=20)return 'league'
 if(i>=16)return 'rocket'
 return 'trainer'
}
export const person=(i,size=72,role=portraitRole(i))=>`<span class="person" data-role="${role}" role="img" aria-label="${esc(cast[i][0])}" style="--p:${size}px">${sheetImage('cast',i,6,4,size)}</span>`
