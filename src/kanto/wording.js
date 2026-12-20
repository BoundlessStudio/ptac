// Use the same short list on the radio and in a battle forecast.
export const list=(names,link='and')=>names.length<2?names[0]:names.slice(0,-1).join(', ')+' '+link+' '+names.at(-1)
