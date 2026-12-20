import {discount} from './kanto/care.js'
import {btn,ico,esc} from './icons.js'
import {items,balls} from './rules.js'
import {berryIcon} from './berry-icons.js'
import {ballIcon} from './balls.js'
import {price} from './campaign.js'
import {capacity,earnsBall,quote,sellPrice,souvenir,trade} from './mart.js'

const countField=app=>app.modal.querySelector('[data-opt="cart"]')
const orderSize=el=>/^\d+$/.test(el.value)?Number(el.value):0
const control=(cmd,label,title)=>btn('cartSet:'+cmd,label,'secondary',title)
const lookup=(app,key)=>app.modal.querySelector('[data-act="'+key+'"]')
const money=n=>n.toLocaleString('en-US')+' ₽'

function openOrder(app){
 const {k,buy,icon}=app.cart,c=app.c,max=capacity(c,k,buy),unit=buy?price(c,k):sellPrice(k)
 const art=balls.includes(k)?ballIcon(k,45):berryIcon(k,46)||ico(icon,35)
 const header=`<div class="order-head">${art}<div><strong>${money(unit)} each</strong>${buy&&discount(c,k)?' <span>'+discount(c,k)+'% off</span>':''}
  <small>${esc(items[k][0])}</small></div></div>`
 const step=`<div class="order-amount">
  <div><label for="cart-size">Quantity</label><small>Up to ${max.toLocaleString('en-US')}</small></div>
  ${control('less',ico('Minus',17),'One fewer')}
  <input id="cart-size" data-opt="cart" type="text" inputmode="numeric" autocomplete="off" maxlength="9" value="1" aria-describedby="cart-total">
  ${control('more',ico('Plus',17),'One more')}
 </div><div class="order-presets">${[1,5,10,'Max'].map(n=>control(n,n,n==='Max'?'Maximum quantity':'Set quantity to '+n)).join('')}</div>`
 const back='cartCancel'
 app.dialog('quantity',k,header+step+'<div id="cart-total" aria-live="polite"></div>',{
  label:'Poké Mart · '+(buy?'Buy':'Sell'),back,cls:'mart-order',width:460,
  foot:btn(back,'Cancel','secondary')+btn('cartConfirm',buy?'Buy':'Sell','gold')
 })
 const el=countField(app)
 el.addEventListener('focus',()=>el.select())
 el.addEventListener('keydown',e=>{
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
   e.preventDefault();marketAction(app,'cartSet',e.key==='ArrowUp'?'more':'less')
  }
 })
 updateOrder(app,el)
}

export function updateOrder(app,el){
 if(!app.cart||app.page!=='quantity'||el!==countField(app))return
 const c=app.c,{k,buy}=app.cart,n=orderSize(el),max=capacity(c,k,buy),r=quote(c,k,buy,n)
 const action=lookup(app,'cartConfirm'),summary=app.modal.querySelector('#cart-total')
 el.setAttribute('aria-invalid',String(!r))
 for(const v of [1,5,10,'Max','less','more']){
  const choice=lookup(app,'cartSet:'+v)
  choice.disabled=v==='less'?n<=1:v==='more'?n>=max:v!=='Max'&&v>max
  choice.classList.toggle('chosen',v===n||v==='Max'&&n===max&&![1,5,10].includes(n))
 }
 action.disabled=!r
 action.textContent=(buy?'Buy':'Sell')+(r?' · '+money(r.total):'')
 if(!r){
  summary.innerHTML='<p role="alert">Enter a whole number from 1 to '+max.toLocaleString('en-US')+'.</p>'
  return
 }
 const gift=r.bonus?'Free with this order · '+r.bonus+' '+souvenir+(r.bonus===1?'':'s'):'One free Premier Ball per 10 in this order.'
 summary.innerHTML=`<div><span>In Bag</span><b>${(c.bag[k]||0).toLocaleString('en-US')} → ${r.count.toLocaleString('en-US')}</b></div>
  <div><span>Money</span><b>${money(c.coins)} → ${money(r.after)}</b></div>
  ${buy&&earnsBall(k)?'<p class="order-bonus '+(r.bonus?'earned':'')+'">'+ballIcon(souvenir,21)+gift+'</p>':''}`
}

function finish(app,n){
 const {k,buy,scroll,focus}=app.cart,r=n==null?null:trade(app.c,k,buy,n)
 if(n!=null&&!r)return
 if(r)app.save()
 app.cart=null
 app.inventory(app.itemTab,buy)
 app.modal.querySelector('.dialog-body').scrollTop=scroll
 lookup(app,focus)?.focus({preventScroll:true})
 if(r)app.toast((buy?'Bought ':'Sold ')+k+(n===1?'':' ×'+n)+(r.bonus?' · +'+r.bonus+' '+souvenir+(r.bonus===1?'':'s'):''),r.bonus?3000:1400)
}

export function marketAction(app,cmd,a,itemIcon){
 if(!app.home)return false
 if(['buy','quantity','sell'].includes(cmd)){
  const buy=cmd!=='sell',focus=cmd+':'+a
  if(app.page!=='inventory'||buy!==app.shopOpen||!capacity(app.c,a,buy)||!lookup(app,focus))return true
  app.cart={k:a,buy,icon:itemIcon(a),focus,scroll:app.modal.querySelector('.dialog-body').scrollTop}
  if(cmd==='buy')finish(app,1)
  else openOrder(app)
  return true
 }
 if(app.page!=='quantity'||!app.cart)return false
 const {k,buy}=app.cart,el=countField(app)
 if(cmd==='cartCancel')finish(app)
 else if(cmd==='cartConfirm')finish(app,orderSize(el))
 else if(cmd==='cartSet'){
  const n=orderSize(el),max=capacity(app.c,k,buy)
  const next=a==='Max'?max:a==='less'?n-1:a==='more'?n+1:Number(a)
  if(Number.isInteger(next))el.value=String(Math.max(1,Math.min(max,next)))
  updateOrder(app,el)
 }else return false
 return true
}

