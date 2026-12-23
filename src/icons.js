import {artPath} from './art-path.js'
import {modelId} from './forms.js'
import {
 Link2,
 Move,MoveUpRight,Compass,Footprints,Swords,Shield,Backpack,Hourglass,ChevronDown,ChevronRight,ChevronLeft,ChevronsRight,SkipForward,RotateCcw,RotateCw,Grid2x2,Plus,Minus,Layers,Maximize,Minimize,Volume2,VolumeX,Pause,Play,SkipBack,Menu,Settings,BookOpen,ScrollText,Rotate3D,Focus,Crosshair,Undo2,Map,MapPin,Flag,Bed,Sun,Sunrise,Sunset,Moon,CloudRain,Cloud,CloudLightning,CloudSnow,Wind,Mountain,TreePine,Trees,Pickaxe,Castle,Waves,Flame,Droplets,Zap,Leaf,Snowflake,BicepsFlexed,FlaskConical,Orbit,Bug,Gem,Ghost,Crown,Heart,Star,ShieldCheck,ShieldHalf,HeartPulse,ArrowRight,ArrowLeft,ArrowUp,ArrowDown,LoaderCircle,Sparkles,Eye,EyeOff,TriangleAlert,Info,CircleHelp,CircleCheck,Check,X,CircleX,Diamond,DoorOpen,Book,Package,ShoppingBag,Coins,Award,Trophy,Medal,Calendar,Clock,Users,User,UserRound,PlusCircle,MinusCircle,Lock,KeyRound,ChevronsUp,ChevronsDown,Dices,ArrowUpDown,ArrowLeftRight,FastForward,Save,Download,Upload,Trash2,Redo2,Brush,Eraser,Pencil,Rabbit,Infinity as InfinityIcon,Target,Route,Scroll,TestTubeDiagonal,MapPinned,FlaskRound,MountainSnow,NotebookTabs,Search,RefreshCw,SlidersHorizontal,Repeat2,LogOut,SunMedium,Feather,Hand,CloudSun,ChevronUp,SquarePen,BookMarked,HandHeart,Flower2,Move3D,PawPrint,LocateFixed,Sailboat,Music,MousePointer2,Keyboard
} from 'lucide'
const art={
 Link2,
 Move,MoveUpRight,Compass,Footprints,Swords,Shield,Backpack,Hourglass,ChevronDown,ChevronRight,ChevronLeft,ChevronsRight,SkipForward,RotateCcw,RotateCw,Grid2x2,Plus,Minus,Layers,Maximize,Minimize,Volume2,VolumeX,Pause,Play,SkipBack,Menu,Settings,BookOpen,ScrollText,Rotate3D,Focus,Crosshair,Undo2,Map,MapPin,Flag,Bed,Sun,Sunrise,Sunset,Moon,CloudRain,Cloud,CloudLightning,CloudSnow,Wind,Mountain,TreePine,Trees,Pickaxe,Castle,Waves,Flame,Droplets,Zap,Leaf,Snowflake,BicepsFlexed,FlaskConical,Orbit,Bug,Gem,Ghost,Crown,Heart,Star,ShieldCheck,ShieldHalf,HeartPulse,ArrowRight,ArrowLeft,ArrowUp,ArrowDown,LoaderCircle,Sparkles,Eye,EyeOff,TriangleAlert,Info,CircleHelp,CircleCheck,Check,X,CircleX,Diamond,DoorOpen,Book,Package,ShoppingBag,Coins,Award,Trophy,Medal,Calendar,Clock,Users,User,UserRound,PlusCircle,MinusCircle,Lock,KeyRound,ChevronsUp,ChevronsDown,Dices,ArrowUpDown,ArrowLeftRight,FastForward,Save,Download,Upload,Trash2,Redo2,Brush,Eraser,Pencil,Rabbit,Infinity:InfinityIcon,Target,Route,Scroll,TestTubeDiagonal,MapPinned,FlaskRound,MountainSnow,NotebookTabs,Search,RefreshCw,SlidersHorizontal,Repeat2,LogOut,SunMedium,Feather,Hand,CloudSun,ChevronUp,SquarePen,BookMarked,HandHeart,Flower2,Move3D,PawPrint,LocateFixed,Sailboat,Music,MousePointer2,Keyboard
}
export const weatherIcon={Clear:'Sun',Rain:'CloudRain',Sun:'SunMedium',Snow:'CloudSnow',Sandstorm:'Wind',Thunder:'CloudLightning'}
export const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x])
const custom={
 ModeFlags:'<path d="M7 2 17 22M17 2 7 22"/><path d="M7.5 3 1 4.5 4 7 3 11l7.6-1.8M16.5 3 23 4.5 20 7l1 4-7.6-1.8" fill="currentColor" fill-opacity=".33"/>',
 Ball:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><circle cx="12" cy="12" r="3.4" fill="var(--ink,#10222f)"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
 MoveMark:'<path d="m12 2 10 8-10 3L2 10z" fill="currentColor" stroke="none"/><path d="m3 15 9 5 9-5M3 11.8l9 5 9-5"/>',
 Battle:'<path d="M5.9 14.9 2 10l6.7-.8 2-7.2 4.9 5.4 6-2.1-1.9 7.8 2 4.7-6.3.1-4.1 4.4-2.6-4.6-6 1.3z"/><path d="m14.3 5.9-7.1 7.2 4.6-.1-1.3 5.8 6.9-8.3-4.6.8z" fill="currentColor" stroke="none"/>',
 Spade:'<path d="M12 2a21 21 0 0 1 9 7l-2 8-7 5-7-5-2-8a21 21 0 0 1 9-7Z" fill="currentColor" opacity=".23"/><path d="m3 8 9-5 9 5-9 13zM3 8h18M12 3v18"/>',
 Emblem:'<path d="m12 1 3.5 7L23 10l-6 5.5 1 7-6-3.8L5.9 22l1.2-6.9L1 10l7.5-2L12 1Z"/><path d="m12 5 2.6 6-2.6 7-2.6-7Z" fill="currentColor" stroke="none"/>',
 CircleStar:'<circle cx="12" cy="12" r="8.8"/><path d="m12 5 2.4 4.6 4.6 2.4-4.6 2.4L12 19l-2.4-4.6L5 12l4.6-2.4Z" fill="currentColor" stroke="none"/>'
}
export const ico=(key,n=20,cls='')=>{
 const body=custom[key]||(art[key]||art.Star)[2].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
 return '<svg class="icon '+cls+'" aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>'
}
export const facingArrow=d=>'<span class="facing-arrow" style="transform:rotate(var(--face-'+d+',0rad))">'+ico('ArrowRight',17)+'</span>'
export const btn=(action,body,css='',title='',attr='')=>'<button type="button" data-act="'+esc(action)+'" class="'+esc(css)+'" '+(title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':'')+' '+attr+'>'+body+'</button>'
// Keep the visible words as the accessible name for voice input. Put
// shortcuts and extra context in the description instead of replacing it.
export const textButton=(action,body,css,hint,attr='')=>btn(action,body,css,'',
 'title="'+esc(hint)+'" aria-description="'+esc(hint)+'" '+attr)
export const ib=(action,icon,title,css='',n=20)=>btn(action,ico(icon,n),'ib '+css,title)
// Chrome can alias small CSS background crops at fractional zoom levels.
// Crop the decoded image with its frame instead. The browser filters fine
// linework even for a 24px icon. Use a shared, pre-filtered sheet for small
// icons on standard density displays and the full texture for large artwork.
export function sheetImage(file,i,cols,rows,size){
 const x=-(i%cols)*100,y=-Math.floor(i/cols)*100
 const src=artPath(file+'.webp')
 const small=size<=(file==='cast'?104:80)
 const sources=small?` srcset="${artPath('icons-'+file+'.webp')} 1x, ${src} 2x"`:''
 return `<img src="${src}"${sources} class="sheet-image" alt="" draggable="false" style="left:${x}%;top:${y}%;width:${100*cols}%;height:${100*rows}%">`
}
export function artFace(mon,size=48,cls=''){
 const id=mon?.id?modelId(mon):mon
 return '<span class="face '+cls+(mon?.luminous?' luminous':'')+'" style="--s:'+size+'px">'+sheetImage(mon?.luminous?'shiny':'faces',id-1,13,12,size)+'</span>'
}
export const originalFace=(u,size,cls='')=>artFace({id:u.id,luminous:u.luminous},size,cls)
export const fieldFace=(u,size)=>artFace(u,size)+(u.transformed?originalFace(u,18,'form-owner'):'')
export const dexno=id=>'#'+String(id).padStart(3,'0')
export const label=s=>'<span class="overline">'+esc(s)+'</span>'
export const ornament='<span class="ornament"><i></i></span>'
export const cost=(n,icon='Zap')=>'<span class="cost">'+ico(icon,14)+n+'</span>'
export const pad=n=>String(n).padStart(2,'0')

