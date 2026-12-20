// Historical comparison labels for the combat guide, never used on saves.
const renamed={
 Raincall:'Rain Dance',Noonday:'Sunny Day','Sap tap':'Mega Drain','Gravel spray':'Rock Tomb',
 'Poison fang':'Poison Fang','Metal claw':'Metal Claw','Static veil':'Static Boost',
 Magnet:'Magnetic Tug',Numb:'Venom Jet','Thought lock':'Mind Burst','Drake breath':'Dragon Stream'
}
export const currentName=name=>typeof name==='string'&&Object.hasOwn(renamed,name)?renamed[name]:name
