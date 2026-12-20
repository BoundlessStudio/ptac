// The same request ID occupies the same stop in every journey.
// A permanent choice changes the people, objective, team and reward.
export const signals={
 Research:{
  title:'Scratches in the aerial',speaker:0,objective:'defeat',enemy:[81,100,132],wild:true,supplies:3,weather:'Clear',gift:'Catching Charm',
  details:'My receiver picked up three heartbeats near the roof aerial. Wild Pokémon! I’ll lend you three Great Balls for the survey.',
  closing:'The recordings tell us exactly where wild Pokémon shelter during a storm. Every station can listen for them now.',
  line:'Something in that aerial just copied the sound of my pencil. Let’s get a closer look!',
  benefit:'A rooftop survey and a Silph receiver. One win completes a tracked trail anywhere in its habitat.'
 },
 Rescue:{
  title:'A light in the stairwell',speaker:2,objective:'escort',traveler:113,enemy:[42,82,97,105],weather:'Thunder',gift:'Leftovers',
  details:'Chansey is carrying the last emergency kit. A storm has cut the lights in the stairwell. Stay beside Chansey and guide it to the exit.',
  closing:'The last kit arrived intact. Every emergency line now rings here, including yours.',
  line:'I can hear Chansey humming so the patients downstairs know she’s coming. Let’s get her there safely.',
  benefit:'A medical escort and one free call per day to heal your party away from a Pokémon Center.'
 },
 League:{
  title:'Three moves ahead',speaker:23,objective:'duel',enemy:[18,130,112,148,65],weather:'Rain',gift:'Expert Belt',
  details:'Silph has linked the training courts. My first team tests your spacing in the rain. Win here and take those lessons into an invitational tournament.',
  closing:'Rain made Water moves stronger. You still found a way to win! I’ll watch for you at the next invitational.',
  line:'I’ve had to teach my dragons to fold their wings indoors. Let’s see how well they listen!',
  benefit:'A training match with Lance and an optional four-round invitational in League tournaments.'
 }
}
export function silphCase(q,org){
 const v=signals[org]
 return {...q,...v,org,talk:[[v.speaker,v.details]],enemy:v.enemy.slice()}
}
export const receiver=c=>c.commitment==='Research'
