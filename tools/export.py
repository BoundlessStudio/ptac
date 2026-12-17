"""Convert locally supplied Gen1 .blend files into glTF 2.0. No asset scripts run.
Read the selected skeleton in armature (Y up) space. Preserve mesh normals, corner
UVs, weights and joint relationships. Sample Blender pose evaluation including
constraints, then drop constant tracks. pack.mjs bakes PBR material channels.
Usage: blender -b --factory-startup --disable-autoexec -P tools/export.py -- 25 6
"""
import bpy, sys, json, re, traceback, struct, math
from pathlib import Path
import numpy as np
from mathutils import Matrix
root=Path.cwd()
source=root/'Gen1'
out=root/'.work'/'export'
out.mkdir(exist_ok=True,parents=True)
files={}
for p in source.rglob('*.blend'):
 m=re.fullmatch(r'pm(\d{4})(?:_00)?',p.stem)
 if m and (int(m[1]) not in files or '_00' in p.stem):files[int(m[1])]=p
forms={}
for p in sorted(source.rglob('*.blend')):
 m=re.fullmatch(r'pm(\d{4})((?:_\d\d)+)',p.stem)
 if m and m[2]!='_00':
  key=int(m[1]+m[2].replace('_',''))
  assert key not in files, 'Overlapping model keys'
  files[key]=p
  forms[key]=int(m[1])
# The pack also stores some forms as additional rigs inside one file.
rig_names={}
for base in [3,12,25,26,44,45,84,85,97,111,112,123,129,130,133]:
 for sub in ([1,*range(11,19)] if base==25 else [1,11] if base==26 else [1]):
  key=base*100+sub
  path=next(source.rglob('pm%04d.blend'%base),files[base])
  rig='pm%04d_%02d_00'%(base,sub)
  if key==1201:rig='012Butterfree.001'
  if key==2611:rig='pm0026_00_11'
  rig_names[key]=rig
  forms[key]=base
  files[key]=path
# The extra pm0125_31 file has the same Zapdos rig and geometry as pm0145_31.
if 12531 in forms:del forms[12531]
def add(arr,val):
 arr.append(val)
 return len(arr)-1
def pad(buf,fill=b'\0'):
 return buf+fill*((-len(buf))%4)
def col(c):
 return [round(float(k),5) for k in c[:3]]
def read_material(m):
 nodes=list(m.node_tree.nodes) if m and m.node_tree else []
 images=[n for n in nodes if n.type=='TEX_IMAGE' and n.image and n.image.packed_file]
 def img(pat):
  node=next((n for n in images if re.search(pat,n.image.name,re.I)),None)
  if not node:return
  im=node.image
  dst=folder/(re.sub('[^a-zA-Z0-9_.-]','_',im.name)+'.png')
  if not dst.exists():dst.write_bytes(im.packed_file.data)
  return dst.name
 alb=img('eye_col') or img('_(alb|col)(\\.|$)')
 if not alb:alb=img('diffuse|color') or img('.')
 layers=[]
 weights=[]
 g=next((n for n in nodes if n.type=='GROUP' and n.inputs.get('BaseColorLayer1')),None)
 if g:
  layers=[col(g.inputs['BaseColorLayer'+str(i)].default_value) for i in range(1,5)]
  weights=[1]*4
 else:
  for n in sorted([n for n in nodes if n.type=='MIX_RGB' and n.blend_type=='MIX'],key=lambda n:n.name)[:4]:
   layers.append(col(n.inputs[2].default_value))
   weights.append(1 if n.inputs[0].is_linked else 0)
 mirror=any(n.type=='GROUP' and n.node_tree and 'mirror' in n.node_tree.name.lower() for n in nodes)
 node=next((n for n in nodes if n.type=='BSDF_PRINCIPLED'),None)
 base=col(node.inputs['Base Color'].default_value) if node else [1,1,1]
 iris=img('iris_(col|lyc)')
 transform=None
 eyeUV=None
 layerUV=None
 if 'eye' in m.name.lower():
  # Some layer masks are expression atlases. Keep the authored frame
  # independent of the underlying albedo and the iris transforms.
  mask=next((n for n in images if '_lym' in n.image.name.lower()),None)
  if mask and mask.inputs[0].links:
   mapping=mask.inputs[0].links[0].from_node
   if mapping.type=='MAPPING' and mapping.vector_type=='POINT':
    layerUV=[*mapping.inputs['Scale'].default_value[:2],*mapping.inputs['Location'].default_value[:2]]
  tex=next((n for n in images if 'eye_col' in n.image.name.lower()),None)
  if tex and tex.inputs[0].links:
   edge=tex.inputs[0].links[0]
   uv=edge.from_node
   flip=1
   if uv.type=='MAPPING' and uv.inputs[0].links:
    if uv.inputs['Scale'].default_value.x<0 or abs(uv.inputs['Rotation'].default_value.z)>3:flip=-1
    edge=uv.inputs[0].links[0]
    uv=edge.from_node
   if uv.type=='GROUP':
    pre,offset=0,0
    if edge.from_socket.name=='Eye Vector':
     if uv.inputs.get('PreMirror Eye XAdjust'):pre=uv.inputs['PreMirror Eye XAdjust'].default_value
     if uv.inputs.get('Eye Adjust'):offset=uv.inputs['Eye Adjust'].default_value.x
    elif uv.inputs.get('Location'):pre=uv.inputs['Location'].default_value.x
    if pre or offset or flip<0:eyeUV=[pre,offset,flip]
 if iris:
  source=next(n for n in images if re.search(r'iris_(col|lyc)',n.image.name,re.I))
  # The eye masks are mirrored atlas tiles. The iris uses a second mapping
  # of the original UV, with a separate sign and offset for each eye.
  if source.inputs[0].links:
   link=source.inputs[0].links[0]
   mapping=link.from_node
   location=None
   if mapping.type=='GROUP' and mapping.node_tree:
    loc=mapping.inputs.get('Iris Location') or mapping.inputs.get('Location')
    if loc:location=loc.default_value
    if mapping.inputs.get('Scale') and location is not None:
     transform=[*mapping.inputs['Scale'].default_value[:2],*location[:2]]
    output=next((n for n in mapping.node_tree.nodes if n.type=='GROUP_OUTPUT'),None)
    channel=output.inputs.get(link.from_socket.name) if output else None
    if channel and channel.links:mapping=channel.links[0].from_node
   if mapping.type=='MAPPING' and transform is None:
    if location is None:location=mapping.inputs['Location'].default_value
    transform=[*mapping.inputs['Scale'].default_value[:2],*location[:2]]
 return dict(name=m.name,albedo=alb,lym=img('_lym'),layerUV=layerUV,msk=img('_msk'),oa=img('_ao'),iris=iris,irisUV=transform,eyeUV=eyeUV,mirror=mirror,layers=layers,weights=weights,base=base)
def local(bone):
 return bone.parent.matrix_local.inverted_safe()@bone.matrix_local if bone.parent else bone.matrix_local
def trs(mat):
 a,q,s=mat.decompose()
 return [*a,q.x,q.y,q.z,q.w,*s]
def node_dict(m):
 v=trs(m)
 return dict(translation=v[:3],rotation=v[3:7],scale=v[7:])
def write_glb(id):
 global folder
 folder=out/('%03d'%id)
 folder.mkdir(exist_ok=True)
 file=files[id]
 bpy.ops.wm.open_mainfile(filepath=str(file),use_scripts=False,load_ui=False)
 scene=bpy.context.scene
 arm=sorted([o for o in bpy.data.objects if o.type=='ARMATURE'],key=lambda a:(not a.name.startswith(file.stem if id in forms else 'pm%04d_00'%id),a.name))[0]
 if id in rig_names:arm=bpy.data.objects[rig_names[id]]
 meshes=[o for o in arm.children_recursive if o.type=='MESH' and not o.hide_render and o.visible_get()]
 if not meshes:meshes=[o for o in arm.children_recursive if o.type=='MESH' and not o.hide_render]
 # Grimer's detached particle props fall below the floor without the original
 # particle system. Retain the entire animated body, eyes, and teeth.
 if id in (88,8811):meshes=[o for o in meshes if '_liquid_' not in o.name]
 if not meshes:raise ValueError('No meshes')
 names=[o.name for o in meshes]
 gl=dict(asset=dict(version='2.0',generator='Legends of the Wild / Blender'),nodes=[],meshes=[],skins=[],scenes=[dict(nodes=[])],scene=0,accessors=[],bufferViews=[],buffers=[{}],materials=[],animations=[])
 buf=bytearray()
 def accessor(data,kind='SCALAR',dtype='f',bounds=False):
  a=np.asarray(data,dtype=dtype)
  idx=add(gl['bufferViews'],dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes))
  buf.extend(pad(a.tobytes()))
  props=dict(bufferView=idx,componentType={'f':5126,'H':5123,'B':5121}[dtype],type=kind,count=len(a))
  if bounds:
   props.update(min=a.reshape(len(a),-1).min(axis=0).tolist(),max=a.reshape(len(a),-1).max(axis=0).tolist())
  return add(gl['accessors'],props)
 bones=list(arm.data.bones)
 scale=arm.scale[0]
 gl['nodes']=[dict(name=re.sub('[^A-Za-z0-9_]','_',bone.name),**node_dict(local(bone))) for bone in bones]
 index={bone.name:i for i,bone in enumerate(bones)}
 for i,bone in enumerate(bones):
  if bone.parent:gl['nodes'][index[bone.parent.name]].setdefault('children',[]).append(i)
  else:gl['scenes'][0]['nodes'].append(i)
 gl['skins'].append(dict(joints=list(range(len(bones))),inverseBindMatrices=accessor([np.array(b.matrix_local.inverted_safe()).T.reshape(-1) for b in bones],'MAT4')))
 materials={}
 pieces={}
 warnings=[]
 for obj in meshes:
  me=obj.data
  mat=arm.matrix_world.inverted_safe()@obj.matrix_world
  normal=mat.to_3x3().inverted_safe().transposed()
  group_index={g.index:index.get(g.name,-1) for g in obj.vertex_groups}
  verts=[]
  for v in me.vertices:
   joints=sorted([(g.weight,group_index[g.group]) for g in v.groups if group_index.get(g.group,-1)>=0 and g.weight>.0001],reverse=True)[:4]
   if not joints:joints=[(1,0)]
   joints+=[(0,0)]*(4-len(joints))
   total=sum(j[0] for j in joints)
   verts.append((tuple(mat@v.co),[j[1] for j in joints],[j[0]/total for j in joints]))
  me.calc_loop_triangles()
  uv=me.uv_layers.active.data if me.uv_layers.active else None
  normals=me.corner_normals
  for tri in me.loop_triangles:
   material=me.materials[tri.material_index] if me.materials else None
   if not material:continue
   if material.name not in materials:
    data=read_material(material)
    materials[material.name]=add(gl['materials'],dict(name=material.name,extras=data))
    if not data['albedo']:warnings.append('No albedo in '+material.name)
   mid=materials[material.name]
   mesh=pieces.setdefault(mid,dict(pos=[],norm=[],uv=[],weights=[],bones=[],idx=[],lookup={}))
   for vi,li in zip(tri.vertices,tri.loops):
    u,v=uv[li].uv if uv else (.5,.5)
    if gl['materials'][mid]['extras']['mirror']:u*=2
    n=tuple(round(x,5) for x in (normal@normals[li].vector).normalized())
    key=(obj.name,vi,round(u,6),round(v,6),n)
    if key not in mesh['lookup']:
     pos,j,w=verts[vi]
     mesh['lookup'][key]=len(mesh['pos'])
     mesh['pos'].append(pos)
     mesh['norm'].append(n)
     mesh['uv'].append((u,1-v))
     mesh['bones'].append(j)
     mesh['weights'].append(w)
    mesh['idx'].append(mesh['lookup'][key])
 prim=[]
 for mid,part in pieces.items():
  r=gl['materials'][mid]['extras']
  if (r['irisUV'] or r['eyeUV']) and r['mirror']:
   u=float(np.mean([t[0] for t in part['uv']]))
   direction=-1 if math.floor(u)%2 else 1
   if r['irisUV']:r['irisUV'][0]*=.5*direction
   if r['eyeUV']:r['eyeUV'][0]*=direction
  a=dict(POSITION=accessor(part['pos'],'VEC3',bounds=True),NORMAL=accessor(part['norm'],'VEC3'),TEXCOORD_0=accessor(part['uv'],'VEC2'),JOINTS_0=accessor(part['bones'],'VEC4','B' if len(bones)<256 else 'H'),WEIGHTS_0=accessor(part['weights'],'VEC4'))
  prim.append(dict(attributes=a,indices=accessor(part['idx'],dtype='H'),material=mid))
 gl['meshes'].append(dict(name='Body',primitives=prim))
 gl['scenes'][0]['nodes'].append(add(gl['nodes'],dict(name='Skin',mesh=0,skin=0)))
 clips={
 'idle':['00001_battlewait01_loop','ba10_waita01','00000_defaultwait01_loop','fi01_wait01','wait'],
 'run':['00100_run01_loop','fi21_run01','00030_walk01_loop','fi20_walk01','run','walk'],
 'melee':['00400_attack01','ba20_buturi01','00410_attack02','attack','ba21_tokusyu01'],
 'cast':['00450_rangeattack01','ba21_tokusyu01','00410_attack02','00400_attack01','attack','ba20_buturi01'],
 'hit':['00500_damage01','ba30_damages01','damage'],
 'faint':['00520_down01_start','ba41_down01','down','ba30_damages01'],
 'victory':['00550_glad01','kw32_happyb01','00300_roar01','happy','glad','roar','defaultidle01','ba01_landa01'],
 'rest':['00000_defaultwait01_loop','fi01_wait01','wait']
 }
 # Venusaur's celebratory vines and Raichu's victory tail sweep cover
 # neighbouring units. Their original roar clips keep the body in frame.
 if id in (3,301,26):clips['victory'].insert(0,'00300_roar01')
 if id in forms:
  clips['idle']+=['_idle','idle']
  clips['run']+=['flight','_move']
  clips['melee']=['_attack1']+clips['melee']
  clips['cast']=['_attack2']+clips['cast']
  clips['hit']+=['_hit','hurt','stun01_start']
  clips['victory']+=['megaappeal01','_idle3','_idle2','release3']
  clips['rest']+=['_idle2','sleepLoop']
  if id in [1901,2001]:
   # Two alternate rigs use hashed names. Keep the file's active action for display.
   clips['idle']=[arm.animation_data.action.name.split('[')[0].lower()]
 # Two files also contain a wait pose belonging to a different species. A
 # generic "wait" match on those clips produces a zero-length static pose.
 model_number=forms.get(id,id)
 def own_action(a):
  ref=re.match(r'pm(\d{4})_',a.name)
  return not ref or int(ref[1])==model_number
 all_actions=[a for a in bpy.data.actions if a.slots and a.frame_range[1]>2 and own_action(a)]
 all_actions.sort(key=lambda a:(not a.name.startswith(arm.name.split('.')[0]),a.name))
 clip_actions={}
 animdata=arm.animation_data_create()
 animdata.use_nla=False
 for track,patterns in clips.items():
  action=next((a for p in patterns for a in all_actions if p in a.name.lower()),None)
  if not action:
   warnings.append('Missing '+track);continue
  if action.name in clip_actions.values() and track=='rest':continue
  clip_actions[track]=action.name
  animdata.action=action
  animdata.action_slot=action.slots[0]
  lo,hi=action.frame_range
  lo=max(1,int(lo))
  rate=30 if '_00.trmdl' not in arm.name and '.gfbanm' in action.name and 'ba' in action.name and '_00_00' not in arm.name else 60
  if id in forms and not ('.trmdl' in arm.name or re.match(r'pm[0-9]{4}_[0-9]{2}_[0-9]{2}',arm.name)):rate=30
  n=max(8,min(54,round((hi-lo)*24/rate)))
  frames=np.linspace(lo,hi,n+1)
  keys=[]
  for frame in frames:
   scene.frame_set(int(frame),subframe=float(frame-int(frame)))
   poses=arm.pose.bones
   row=[]
   for bone in bones:
    p=poses[bone.name]
    row.append(trs(p.parent.matrix.inverted_safe()@p.matrix if p.parent else p.matrix))
   keys.append(row)
  keys=np.asarray(keys,'f')
  anim=dict(name=track,channels=[],samplers=[])
  times=accessor((frames-lo)/rate,bounds=True)
  start=None
  for bi in range(len(bones)):
   for path,a,e,threshold in [('translation',0,3,.000028/scale),('rotation',3,7,.00006),('scale',7,10,.00006)]:
    vs=keys[:,bi,a:e].copy()
    rest=gl['nodes'][bi][path]
    if path=='rotation':
     for k in range(1,len(vs)):
      if vs[k-1]@vs[k]<0:vs[k]*=-1
     if vs[0]@rest<0:vs*=-1
    if np.max(np.abs(vs-rest))<threshold:continue
    static=np.max(np.abs(vs-vs[0]))<threshold
    if static and start is None:start=accessor([0.0],bounds=True)
    values=vs[:1] if static else vs
    if path!='rotation':values=np.round(values,5 if scale>.1 else 4)
    output=accessor(values,'VEC'+str(e-a))
    sampler=add(anim['samplers'],dict(input=start if static else times,output=output,interpolation='LINEAR'))
    anim['channels'].append(dict(sampler=sampler,target=dict(node=bi,path=path)))
  if anim['channels']:gl['animations'].append(anim)
 gl['buffers'][0]['byteLength']=len(buf)
 gl['extras']=dict(dex=forms.get(id,id),source=file.name,skeleton=arm.name,scale=scale,parts=names,clips=clip_actions,warnings=warnings)
 (folder/'scene.json').write_text(json.dumps(gl,separators=(',',':')))
 (folder/'scene.bin').write_bytes(buf)
 print('EXPORTED',id,arm.name,len(bones),len(prim),len(clip_actions),warnings,flush=True)
for token in sys.argv[sys.argv.index('--')+1:]:
 for id in (sorted(forms) if token=='forms' else [int(token)] if '-' not in token else range(int(token.split('-')[0]),int(token.split('-')[1])+1)):
  try:write_glb(id)
  except Exception: print('FAILED',id,flush=True);traceback.print_exc()

