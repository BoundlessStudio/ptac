import {communityOpen} from './community/access.js'
import {btn,ib,ico,label,pad,esc,weatherIcon} from './icons.js'
import {cameraBar,tileInfo} from './ui.js'
import {read,saveJSON,select} from './screens.js'
import {setup} from './challenges.js'
import {chooseMap,chooseGoal,setting} from './modes.js'
import {tools,template,fieldFor,brush,validateMap,readyForTest,needsMark,features} from './workshop.js'
import {battlefields,regions} from './boards.js'
import {architectureLabel} from './kanto/field-sites.js'
import {skies} from './rules.js'
import {objectives} from './combat.js'
const key='pwt-field-v1'
const loadField=()=>{try{return validateMap(read(key))}catch{return template()}}
const mark=(text,cls,t)=>`<span class="edit-marker ${cls}" data-tile="${t}">${text}</span>`
const headers=['View & height','Terrain','Cover','Deployment']
export const editorScreens={
 async openEditor(){
  if(this.checkTowerExit())return
  this.suspend()
  await this.enterEditor(loadField())
 },
 async enterEditor(def){
  this.seq++;this.home=false;this.acting=false;this.ctx={editing:true};this.ready=false
  this.modalState(false);this.hideViewer();this.page='';this.modal.replaceChildren()
  this.hud.replaceChildren();this.float.replaceChildren()
  this.editor=def;this.edHistory=[];this.edFuture=[];this.tool='camera';this.auto=false
  this.folded=false;this.hover=null;this.b=fieldFor(def)
  this.audio.setScene('world',def.map.region)
  await this.stage.bind(this.b,true)
  this.stage.view.zoom=innerWidth>880?.85:.93;this.stage.view.x=innerWidth>880?-.063:0
  this.ready=true;this.drawEditor()
 },
 async returnEditor(){
  const def=this.ctx.rules?{format:'wild-field',version:1,map:this.ctx.rules.map,teams:this.ctx.rules.teams,night:this.ctx.rules.night,weather:this.ctx.rules.weather,objective:this.ctx.rules.objective}:loadField()
  await this.enterEditor(validateMap(def))
 },
 saveEditor(){
  try{localStorage.setItem(key,JSON.stringify(this.editor))}catch{this.toast('Local storage is full. Export the battlefield to keep it.')}
 },
 checkpoint(){
  this.edFuture=[];this.edHistory.push(structuredClone(this.editor))
  if(this.edHistory.length>80)this.edHistory.shift()
 },
 drawEditor(){
  if(!this.editor)return
  const d=this.editor,o=d.map,w=d.weather
  const palette=tools.map(([k,i,t],n)=>{
   const title=[0,4,16,20].indexOf(n)
   return (title>=0?'<div>'+label(headers[title])+'</div>':'')+btn('brush:'+k,ico(i,19)+'<span>'+t+'</span>',k===this.tool?'active':'',t)
  }).join('')
  this.hud.innerHTML=`<div class="builder-head panel"><div><div>${label('Battlefield editor')}</div><h3>${esc(o.name)}</h3></div>
   <div class="row">${ib('edUndo','Undo2','Undo stroke','',18)}${ib('edRedo','Redo2','Redo stroke','',18)}
   ${ib('edOptions','Settings','Field settings','',18)}${btn('editorMenu',ico('Menu',20)+'<span>File</span>','secondary')}
   ${btn('edTest',ico('Play',18)+'Test','gold')}</div></div>
   <div class="brushes panel ${this.folded?'folded':''}"><div class="panel-head">${this.folded?'':label('Brushes')}${ib('edFold',this.folded?'Brush':'ChevronLeft','Show or hide brushes','plain',19)}</div>
   <div class="brush-grid">${palette}</div></div>
   ${cameraBar(this)}
   <div class="edit-bottom panel"><div>${btn('edOptions',ico(weatherIcon[w],19)+w+' · '+objectives[d.objective],'plain-editor')}
   <small id="ed-tip"></small></div><div id="terrain"></div></div>`
  this.stage.labels.innerHTML=o.starts.map((row,side)=>row.map((t,n)=>mark((side?'B':'A')+(n+1),side?'red':'blue',t)).join('')).join('')
  this.hoverEditor(this.b.tiles[this.hover]);this.saveEditor()
 },
 hoverEditor(t){
  if(!this.editor)return
  this.hover=t?.i
  const info=document.getElementById('terrain'),hint=document.getElementById('ed-tip')
  if(info)info.innerHTML=t?tileInfo(this.b,t):''
  const name=tools.find(a=>a[0]===this.tool)[2]
  if(hint)hint.textContent=this.tool==='camera'?'Drag to rotate · Shift-drag to pan · Scroll to zoom':name+' · '+(['blue','red','goal'].includes(this.tool)?'Select again to remove.':'Click or drag to paint. Right-drag pans the view.')
  this.stage.cells('grid',[],t?.i)
 },
 editTile(t,drag=false){
  if(!this.editor||this.tool==='camera')return
  if(!drag||!this.drawing){this.checkpoint();this.drawing=true}
  const result=brush(this.editor,t.i,this.tool)
  if(typeof result==='string'){this.toast(result);return}
  if(result)this.refreshEditor(true)
 },
 refreshEditor(rebuild=true){
  this.stage.b=this.b=fieldFor(this.editor)
  if(rebuild)this.stage.rebuild()
  this.stage.climate()
  this.drawEditor()
 },
 editorMenu(){
  const links=[
   ['close','Pencil','Continue painting'],['edOptions','Settings','Field settings'],['edTemplate','Map','Load a template'],
   ...(communityOpen(this.c)?[['club:enter:new:editor','Trophy','Create Challenge']]:[]),['edTest','Play','Set teams & play'],['edExport','Download','Export map'],['edImport','Upload','Import map']
  ]
  this.dialog('editorMenu','Battlefield editor',`<div class="nav-grid">${links.map(([k,i,s])=>btn(k,ico(i,20)+'<span><b>'+s+'</b></span>','nav-btn')).join('')}</div>
   <p class="note">The current field is saved locally as you edit. Export a file to keep more than one design. Use Ally and Foe to mark up to six positions per side in deployment order. Unmarked units use the nearest available tile.</p>
   <input type="file" id="edImport" data-opt="edImport" accept="application/json,.json" hidden>`,
   {back:'close',label:this.editor.map.name,foot:btn('edLeave',ico('LogOut',17)+'Exit editor','secondary')+btn('close','Resume','gold')})
 },
 editorOptions(){
  const d=this.editor,o=d.map
  this.dialog('edOptions','Field settings',`<div class="tune-settings field-options">
   ${setting('Name','<input maxlength="36" data-opt="edName" value="'+esc(o.name)+'">')}
   ${setting('Objective',chooseGoal('edObjective',d.objective))}
   ${setting('Region',select('edRegion',regions.map(r=>r.id),o.region,regions.map(r=>r.name)))}
   ${setting('Architecture',select('edFeature',features,o.feature,features.map(k=>architectureLabel(o.id,k))))}
   ${setting('Weather',select('edWeather',skies,d.weather))}
   ${setting('Lighting',select('edLight',['Day','Night'],d.night?'Night':'Day'))}
   </div><p class="note">Escort, stealth, escape, control, blockade, structure and rescue objectives need a destination. Place it with the Goal brush.</p>`,{label:'Workshop · 11 × 8',back:'close',foot:btn('edApply','Apply settings','gold')})
 },
 editorInput(){},
 async editorChange(el){
  if(el.dataset.opt!=='edImport'||!el.files[0])return
  try{
   const file=el.files[0];if(file.size>160000)throw Error()
   this.importedMap=validateMap(JSON.parse(await file.text()))
   this.confirm('Open '+this.importedMap.map.name+'?','This replaces the current draft. You can undo this change.','edLoad','editorMenu')
  }catch{this.toast('The selected file is not a valid battlefield.')}
 },
 async editorAction(cmd,args){
  const [k]=args,d=this.editor
  if(cmd==='editor'){await this.openEditor();return true}
  if(!d)return false
  switch(cmd){
   case 'editorMenu':this.editorMenu();break
   case 'edOptions':this.editorOptions();break
   case 'edFold':this.folded=!this.folded;this.drawEditor();break
   case 'brush':this.tool=k;this.drawEditor();break
   case 'edUndo':case 'edRedo':{
    const undo=cmd==='edUndo',q=undo?this.edHistory:this.edFuture,other=undo?this.edFuture:this.edHistory
    if(!q.length){this.toast(undo?'Nothing to undo.':'Nothing to redo.');break}
    other.push(structuredClone(d));this.editor=q.pop();this.refreshEditor()
    break
   }
   case 'edApply':{
    this.checkpoint()
    const value=k=>this.modal.querySelector('[data-opt="ed'+k+'"]').value
    d.weather=value('Weather');d.objective=value('Objective');d.night=value('Light')==='Night'
    Object.assign(d.map,{name:value('Name').replace(/[<>]/g,'').trim()||'Untitled glade',region:+value('Region'),feature:value('Feature')})
    if(needsMark(d.objective)&&d.map.goal==null)this.tool='goal'
    this.close();this.refreshEditor();break
   }
   case 'edTemplate':{
    const ids=[-1,...battlefields.map(m=>m.id)]
    this.dialog('edTemplate','Load a template',setting('Starting field',select('baseMap',ids,-1,['Blank glade',...battlefields.map(m=>m.name)]))+'<p class="note">This replaces the draft. Use Undo to return to your previous design.</p>',{back:'editorMenu',width:460,foot:btn('edLoad:base','Use template','gold')})
    break
   }
   case 'edLoad':this.checkpoint();this.editor=k==='base'?template(+this.modal.querySelector('[data-opt="baseMap"]').value):this.importedMap;this.close();this.refreshEditor();break
   case 'edImport':document.getElementById('edImport').click();break
   case 'edExport':saveJSON('Wild-field-'+d.map.name.replace(/[^A-Za-z0-9_-]/g,'-'),d);break
   case 'edLeave':this.saveEditor();this.editor=null;this.stage.editor=false;this.stage.labels.innerHTML='';await this.restoreStory();break
   case 'edTest':{
    const issue=readyForTest(d)
    if(issue){this.toast(issue);if(this.page)this.close();if(needsMark(d.objective)&&d.map.goal==null){this.tool='goal';this.drawEditor()}break}
    this.setup={...setup('skirmish',this.settings.difficulty,d.map),teams:structuredClone(d.teams),objective:d.objective,weather:d.weather,night:d.night,edit:true,wild:['capture','defeat'].includes(d.objective)}
    this.setupScreen();break
   }
   default:return false
  }
  return true
 }
}

