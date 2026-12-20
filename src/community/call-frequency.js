export const callModes=['Important','Balanced','All updates']
export const callFrequency=value=>callModes.includes(value)?value:'Balanced'
const descriptions={
 Important:'Only major Team Rocket and League events and Pokédex completion trigger alerts.',
 Balanced:'Get one alert at a time, with a break between routine calls from the same person.',
 'All updates':'Get every new story invitation and milestone, even when several arrive together.'
}
export const callHint=value=>descriptions[callFrequency(value)]+' Quiet updates stay in Pokégear → History. Earlier alerts stay as they are.'

const major=m=>m.key==='champion'||m.key==='dex-151'||['raid','employees','takeover','summit'].includes(m.mission)

// Decide once, at delivery. Opening a menu, walking another route or
// changing the setting must never rewrite previous Inbox or History rows.
// A quiet invitation is still a normal, actionable letter in History.
export function paceCalls(c,book,updates,preference){
 if(!updates.length)return
 const mode=callFrequency(preference)
 const progress=c.done.length+c.side.length
 let lead,priority=0
 if(mode!=='All updates')for(const m of updates){
  const urgent=major(m)
  if(!urgent){
   if(mode==='Important'||!m.mission&&!m.key.startsWith('dex-'))continue
   // Count completed assignments, never real time, travel or reloads.
   // Leave a mission between ordinary invitations from the same caller.
   if(m.mission&&book.messages.some(v=>v.id===m.id&&v.mission&&Number.isInteger(v.announcedAt)&&
    v.announcedAt>=0&&v.announcedAt<=progress&&progress-v.announcedAt<2))continue
  }
  const score=(urgent?8:0)+(m.place===c.place?4:0)+(m.mission?2:1)
  if(score>priority){priority=score;lead=m}
 }
 for(const m of updates){
  if(mode!=='All updates'&&m!==lead){m.read=true;m.call=false}
  else if(m.mission)m.announcedAt=progress
 }
}
