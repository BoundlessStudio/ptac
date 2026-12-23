// The server receives only a lookup digest, a proof and encrypted bytes.
// Even the largest allowed envelope fits comfortably in a single D1 row.
export const saveLinkPath='/api/save-links'
export const linkLifetime=24*60*60*1000
export const maxEnvelope=4*Math.ceil((1024*1024+12+16)/3)
export const maxRequest=maxEnvelope+256
export const base64=bytes=>{
 let binary=''
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(binary)
}
export const digest=async text=>base64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))))
