// One slider per family. Keep old two-slider preferences, including a
// deliberately muted Effects channel, until the player changes the mix.
export const audioChannels={
 music:['Music','Music','Background score'],
 effects:['Zap','Effects','Skills, field & fanfares','Skills, movement, ambience, Poké Balls, catching, healing and evolution'],
 cries:['PawPrint','Pokémon','Cries & previews'],
 ui:['MousePointer2','Interface','Buttons & targeting']
}

export function volumeSettings(saved){
 const level=(key,fallback)=>Number.isFinite(saved?.[key])?Math.max(0,Math.min(1,saved[key])):fallback
 const effects=level('effects',.59)
 return {music:level('music',.36),effects,cries:level('cries',effects),ui:level('ui',effects)}
}

