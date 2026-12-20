// Preserve the artist's original names for master and playlist lookup.
// Only the names in the second column ship with the game.
import assert from 'node:assert/strict'
const takes={
 "story":["Postcard by Ferry","Postcard from Route 1"],
 "gym":["Eight Pins","Eight Badges"],
 "boss":["The Keeper Wakes","A Legend Awakens"],
 "vale":["Hometown, 8 AM","Pallet at Eight"],
 "strand":["Saltglass Ferry","Vermilion Ferry"],
 "range":["Up to Redspire","Climbing Mt. Moon"],
 "fen":["Lantern Fen","Lavender Bells"],
 "isles":["Ember Island","Cinnabar Tide"],
 "winter":["Snow on the Roof","Seafoam Drift"],
 "reach":["Above the Clouds","Indigo Ascent"],
 "crown":["The Hollow Crown","Saffron Skyline"],
 "vale-night":["Hometown, 8 PM","Porch Lights in Pallet"],
 "strand-night":["Harbour Lights","Vermilion Lights"],
 "range-night":["The Last Lift","Mt. Moon Lullaby"],
 "fen-night":["Moths at the Window","Lavender Vigil"],
 "isles-night":["Coal & Fireflies","Cinnabar Embers"],
 "winter-night":["First Star","Stars over Seafoam"],
 "reach-night":["The Night Flight","Indigo After Dark"],
 "crown-night":["The Empty Throne","Midnight in Saffron"],
 "showdown":["Worldheart","Championship"],
 "encore":["Worldheart Ascending","Champion Rising"]
}
export function studioTitle(id,name){
 if(!takes[id])return name
 const [source,release]=takes[id]
 assert.equal(name,release,id+' title')
 return source
}
export function releaseTitle(id,name){
 if(!takes[id])return name
 const [source,release]=takes[id]
 assert.equal(name,source,id+' master')
 return release
}
