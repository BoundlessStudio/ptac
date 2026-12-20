// Direct file URLs keep the extracted game usable offline. The hosted bundle
// gets the same content keys as the stylesheet, including both atlas sizes.
const images=typeof __ART_VERSIONS__==='undefined'?{}:__ART_VERSIONS__
export function artPath(file){
 const hash=images[file]
 return 'assets/'+file+(hash?'?v='+hash:'')
}
