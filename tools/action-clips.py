"""Sample field reactions from the owner-supplied base rigs without running file scripts.
blender -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 -P tools/action-clips.py -- 1-151
Then run node tools/action-pack.mjs. This sidecar pipeline never writes a .blend or changes the meshes.
"""
import argparse, json, re, sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Matrix

parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, default=Path('Gen1'))
parser.add_argument('ids', nargs='+')
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
catalog = json.loads(Path('assets/manifest.json').read_text(encoding='utf8'))
library = {p.name:p for p in args.source.resolve().rglob('*.blend')}
out = Path('.work/actions')
out.mkdir(exist_ok=True, parents=True)

# Only actions on the base skeleton are eligible. First digit variants of
# the motion number are different stances on that same armature (flight, swim).
patterns = {
 'walk': ('0030_walk01_loop','fi20_walk01'),
 'land': ('0155_land02','ba01_landa01','ba01_land01'),
 'eat': ('0291_eat01_loop','kw50_eatb01'),
 'doze': ('0281_sleep01_loop','kw20_drowseb01'),
 'nap': ('0271_rest01_loop',),
 'daze': ('0511_stun01_loop',),
 'notice': ('0560_notice01',),
 'snarl': ('0300_roar01','ba02_roar01'),
 'shake': ('0563_hate01','kw30_hate01'),
 'refresh': ('0320_refresh01',),
 'look': ('0010_defaultidle01','ba10_waitb01'),
 'curious': ('0011_defaultidle02',),
 'windup': ('0461_rangeattack02_loop',),
 'strike': ('0410_attack02',),
 'release': ('0450_rangeattack01','0462_rangeattack02_end'),
 'flinch': ('0501_damage02',),
 'spring': ('0150_jumpup01_start',),
 'nibble': ('0294_eat02_loop',),
 'rise': ('0522_down01_end',),
 'launch': ('fi31_wait_run01',),
 'brake': ('fi31_run_wait01',),
}
def local(m):
 a,q,s=m.decompose()
 return [*a,q.x,q.y,q.z,q.w,*s]
def extract(n):
 assert 1<=n<=151
 rec=catalog[str(n)]
 assert rec['dex']==n
 path=library[rec['source']]
 bpy.ops.wm.open_mainfile(filepath=str(path),use_scripts=False,load_ui=False)
 arm=bpy.data.objects[rec['skeleton']]
 bones=list(arm.data.bones)
 assert len(bones)==rec['rig']
 pose=arm.pose.bones
 scene=bpy.context.scene
 prefix='pm%04d_00_' % n
 def suffix(name):
  if not name.lower().startswith(prefix):return ''
  return name[len(prefix):].lower().removeprefix('00_').split('.')[0]
 stance=suffix(rec['clips']['idle'])[:1]
 pool=[a for a in bpy.data.actions if suffix(a.name) and a.slots and a.frame_range[1]>2]
 pool.sort(key=lambda a:(suffix(a.name)[0]!=stance,a.name))
 def match(a,pat):
  tag=suffix(a.name)
  return tag==pat or (tag[:1] in ['0','1','2','3'] and tag[1:]==pat)
 anim=arm.animation_data_create()
 anim.use_nla=False
 doc={'id':n,'rig':rec['skeleton'],'names':[re.sub('[^A-Za-z0-9_]','_',b.name) for b in bones],
      'scale':arm.scale[0],'clips':{}}
 choices_for_rig=patterns.copy()
 # Only dual-stance rigs need another cycle. On single-stance swimmers
 # and flyers the default walk/run already contain the correct gait.
 tags={suffix(a.name) for a in pool}
 if '00030_walk01_loop' in tags:
  for mode,slow,fast in [('2','glide','flight'),('1','paddle','swim')]:
   if mode+'0030_walk01_loop' in tags:
    choices_for_rig[slow]=(mode+'0030_walk01_loop',)
    choices_for_rig[fast]=(mode+'0100_run01_loop',)
 # The normal release on some rigs is the only distinct projectile.
 # Keep the original charged finish as a second choice on these rigs.
 if rec['clips']['cast']==rec['clips']['melee']:
  choices_for_rig['blast']=('0462_rangeattack02_end',)
 for label,choices in choices_for_rig.items():
  action=next((a for pat in choices for a in pool if match(a,pat) and a.name not in rec['clips'].values()),None)
  if action is None:continue
  anim.action=None
  # No implicit channels can inherit the previous clip's terminal pose.
  for p in pose:p.matrix_basis=Matrix.Identity(4)
  anim.action=action
  anim.action_slot=action.slots[0]
  lo,hi=action.frame_range
  lo=max(1,lo)
  rate=30 if suffix(action.name)[:2] in ('ba','kw','fi') else 60
  duration=(hi-lo)/rate
  samples=max(8,min(60,round(duration*(24 if label in ('walk','release','strike','flinch','land','flight','glide','swim','paddle') else 18))))
  frames=np.linspace(lo,hi,samples+1)
  keys=[]
  for time in frames:
   scene.frame_set(int(time),subframe=float(time-int(time)))
   row=[]
   for bone in bones:
    p=pose[bone.name]
    row.append(local(p.parent.matrix.inverted_safe()@p.matrix if p.parent else p.matrix))
   keys.append(row)
  stream=np.asarray(keys,'<f4')
  assert np.isfinite(stream).all()
  doc['clips'][label]={'name':action.name,'frames':len(keys),'duration':duration}
  (out/(str(n)+'-'+label+'.bin')).write_bytes(stream.tobytes())
 (out/(str(n)+'.json')).write_text(json.dumps(doc),encoding='utf8')
 print('SAMPLED',n,rec['skeleton'],len(doc['clips']),list(doc['clips']),flush=True)

for section in args.ids:
 start,_,end=section.partition('-')
 for n in range(int(start),int(end or start)+1):
  extract(n)
