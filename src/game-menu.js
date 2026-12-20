import {btn,esc,ico} from './icons.js'
import {whereabouts} from './kanto/atlas.js'
import {placePicture} from './kanto/hub.js'
import {worldOpen} from './kanto/travel.js'
import {night} from './campaign.js'

const pages=[
 ['menu','Map','Campaign'],
 ['modes','ModeFlags','Game modes'],
 ['settings','Settings','Settings']
]
export function menuTabs(selected){
 return '<div class="menu-tabs" role="tablist" aria-label="Game menu">'+pages.map(([key,icon,name])=>{
  const active=selected===key
  return '<button type="button" role="tab" id="game-tab-'+key+'" aria-selected="'+active+'" aria-controls="game-panel" '+
   (active?'tabindex="0"':'tabindex="-1" data-act="'+key+'"')+'>'+ico(icon,20)+'<span>'+name+'</span></button>'
 }).join('')+'</div>'
}
export function menuKey(e){
 const group=e.target.closest?.('.menu-tabs')
 if(!group)return false
 const buttons=[...group.querySelectorAll('[role=tab]')]
 const i=buttons.indexOf(e.target)
 if(i<0)return false
 const next={ArrowLeft:(i+buttons.length-1)%buttons.length,ArrowRight:(i+1)%buttons.length,Home:0,End:buttons.length-1}[e.key]
 if(next==null)return false
 e.preventDefault()
 buttons[next].click()
 return true
}

export const menuCard=(action,icon,title,detail,{count=0,blocked='',extra=''}={})=>
 btn(action,ico(blocked?'Lock':icon,23)+'<span><b>'+esc(title)+'</b><small>'+esc(blocked||detail)+'</small></span>'+
  (count?'<em class="k-unread" aria-hidden="true">'+count+'</em>':blocked?'':ico('ChevronRight',16)),
  'nav-btn'+(count?' cl-notify':'')+(extra?' '+extra:''),'',blocked?'disabled':'')

export function mapReturn(c){
 const p=whereabouts(c)
 if(!worldOpen(c))return menuCard('world','BookOpen','Resume lesson',p.name+' · Professor Oak',{extra:'menu-lesson'})
 return btn('world','<div aria-hidden="true" class="menu-landmark'+(night(c)?' night':'')+'" style="'+placePicture(c,p)+'"></div>'+
  '<span class="menu-location"><small>'+ico('Map',17)+'World map</small><b>'+esc(p.name)+'</b></span>'+ico('ChevronRight',20),'nav-btn menu-map')
}

export function menuTools(app,saveStatus){
 const exit=app.acting?'':btn('returnTitle',ico('DoorOpen',19)+'<span>Main menu</span>','menu-tool',
  app.autosave?'Main menu · Save and return to the title':'Main menu · Save this game first')
 return '<nav aria-label="Game options" class="menu-tools">'+
  btn('saveMenu',ico('Save',19)+'<span>Save files<small>'+esc(saveStatus)+'</small></span>','menu-tool')+
  btn('help',ico('CircleHelp',19)+'<span>How to play</span>','menu-tool')+exit+'</nav>'
}
