import {cast} from './story.js'
import {esc} from './icons.js'

// Atlas coordinates belong to each speaker, independent of dialog layout.
export const person=(i,size=72)=>`<span class="person" role="img" aria-label="${esc(cast[i][0])}" style="--p:${size}px;--x:${(i%4)*100/3}%;--y:${Math.floor(i/4)*50}%"></span>`

