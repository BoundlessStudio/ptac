"""Read-only Blender audit of local .blend files. Run with --disable-autoexec."""
from pathlib import Path
import bpy,json,sys
args=sys.argv[sys.argv.index('--')+1:]
root=Path.cwd()
dir=root/'.work'/'audit'
dir.mkdir(exist_ok=True)
def dump_mtl(m):
 return [(n.name,n.type, n.image.name if n.type=='TEX_IMAGE' and n.image else n.node_tree.name if n.type=='GROUP' else '',[(i.name,i.links[0].from_node.name) for i in n.inputs if i.links]) for n in m.node_tree.nodes] if m and m.node_tree else []
def audit(id):
 file=next(p for s in ['_00',''] if (p:=root/'Gen1'/'Gen1'/('pm%04d%s.blend'%(id,s))).exists())
 bpy.ops.wm.open_mainfile(filepath=str(file),use_scripts=False,load_ui=False)
 d=bpy.data
 j=dict(path=file.name,images=[(i.name,list(i.size),i.filepath, bool(i.packed_file)) for i in d.images if i.type=='IMAGE'],materials={m.name:dump_mtl(m) for m in d.materials if m.users},groups=[g.name for g in d.node_groups],collections=[(c.name,c.hide_viewport,c.hide_render,len(c.objects)) for c in d.collections],fps=bpy.context.scene.render.fps,
 actions=[(a.name,list(a.frame_range),[s.identifier for s in a.slots]) for a in d.actions], objects=[dict(name=o.name,visible=o.visible_get(),hidden=o.hide_render,coll=[c.name for c in o.users_collection],type=o.type,dim=list(o.dimensions),pos=list(o.location),scale=list(o.scale),rotation=list(o.rotation_euler),anim=o.animation_data.action.name if o.animation_data and o.animation_data.action else None,
 bones=[b.name for b in o.data.bones] if o.type=='ARMATURE' else [],mesh=dict(v=len(o.data.vertices),m=[m.name if m else '' for m in o.data.materials],uv=[uv.name for uv in o.data.uv_layers],mod=[(c.type,c.name) for c in o.modifiers]) if o.type=='MESH' else None) for o in d.objects])
 (dir/('%03d.json'%id)).write_text(json.dumps(j,indent=1))
 print('SUMMARY',id,len(j['images']),len(j['actions']),len(j['objects']),len(j['materials']),flush=True)
for k in args:
 try:audit(int(k))
 except Exception as e: print('FAIL',k,e)

