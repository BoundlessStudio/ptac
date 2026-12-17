// The Gen1 GLBs carry the image bytes. Decode those bytes directly, so a
// cancelled fetch for a temporary URL cannot leave a white mesh in the cache.
// The glTF parser still owns the texture cache, color space, UVs and samplers.
async function decode(parser,source,url){
 if(parser.textureLoader.isImageBitmapLoader&&typeof createImageBitmap==='function'){
  const data=await parser.getDependency('bufferView',source.bufferView)
  try{
   return await createImageBitmap(new Blob([data],{type:source.mimeType}),{
    premultiplyAlpha:'none',colorSpaceConversion:'none'
   })
  }catch{
   // An interrupted bitmap decode can be recovered using the browser's
   // image decoder. The parser releases its object URL on success.
  }
 }
 const image=new Image()
 image.src=url
 await image.decode()
 return image
}

export function embeddedImages(parser){
 return {
  name:'Gen1EmbeddedImages',
  loadTexture(index){
   const sourceIndex=parser.json.textures[index].source
   const source=parser.json.images[sourceIndex]
   if(source?.bufferView==null)return null
   const loader={
    isImageBitmapLoader:true,
    load(url,done,progress,fail){
     decode(parser,source,url).then(done,error=>{
      URL.revokeObjectURL(url)
      fail(error)
     })
    }
   }
   return parser.loadTextureImage(index,sourceIndex,loader).then(texture=>{
    // Three tolerates an unavailable texture. Our models need all their
    // referenced eyes and body maps, even when several materials share one.
    if(!texture?.image?.width||!texture.image.height)throw Error('Missing model texture '+index)
    return texture
   })
  }
 }
}
