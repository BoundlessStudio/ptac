"""Inspect the names of the variants and actions without executing embedded scripts."""
import bpy,re,json
from pathlib import Path
out={}
for p in Path('Gen1').rglob('*.blend'):
 m=re.fullmatch(r'pm(\d{4})((?:_\d\d)+)',p.stem)
 if not m or m[2]=='_00':continue
 key=int(m[1]+m[2].replace('_',''))
 with bpy.data.libraries.load(str(p.resolve()),link=False) as (src,dst):
  out[key]=dict(action=src.actions,arm=src.armatures,textures=src.images)
Path('.work/identified.json').write_text(json.dumps(out))
