"""Read only. Run blender --background --factory-startup --disable-autoexec --python tools/check-library.py"""
import bpy, hashlib, json, math
from pathlib import Path
from collections import defaultdict

work = Path.cwd() / '.work' / 'review'
work.mkdir(parents=True, exist_ok=True)
models = json.loads(Path('assets/manifest.json').read_text('utf-8-sig'))
by_file = defaultdict(dict)
for key, desc in models.items():
    by_file[desc['source']][key] = desc

report, issues, notes = {}, [], []
def inspect(path):
    bpy.ops.wm.open_mainfile(filepath=str(path.resolve()), use_scripts=False, load_ui=False)
    db = bpy.data
    objects = db.objects
    rigs = {o.name: len(o.data.bones) for o in objects if o.type == 'ARMATURE'}
    images = {i.name for i in db.images if i.type == 'IMAGE' and i.packed_file}
    actions = {a.name for a in db.actions}
    for key, meta in by_file[path.name].items():
        rig = meta['skeleton']
        if rig not in rigs or not rigs[rig]:
            issues.append([key, 'missing armature', rig])
            continue
        for name in meta['parts']:
            mesh = objects.get(name)
            if mesh is None or mesh.type != 'MESH' or not mesh.data.polygons:
                issues.append([key, 'missing geometry', name])
                continue
            if not mesh.data.uv_layers:
                notes.append([key, 'no UV layer', name])
            if not mesh.vertex_groups or not all(math.isfinite(v) for v in mesh.dimensions):
                issues.append([key, 'geometry', name])
            for m in mesh.data.materials:
                if not m or not m.node_tree:
                    notes.append([key, 'no node tree', name])
                    continue
                for node in m.node_tree.nodes:
                    if node.type == 'TEX_IMAGE' and node.image and node.image.name not in images:
                        notes.append([key, 'unpacked texture', m.name, node.image.name])
        for k, v in meta['clips'].items():
            if v not in actions:
                issues.append([key, 'missing source action', k, v])
            elif not all(math.isfinite(f) for f in db.actions[v].frame_range):
                issues.append([key, 'invalid frame range', k])
    info = {'keys': list(by_file[path.name]), 'armatures': rigs, 'actions': len(actions), 'packed': len(images)}
    if path.stem in ('pm0125_31', 'pm0145_31'):
        h = hashlib.sha256()
        for o in sorted(objects, key=lambda o:o.name):
            if o.type == 'MESH':
                h.update(str([tuple(v.co) for v in o.data.vertices]).encode())
                h.update(str([tuple(p.vertices) for p in o.data.polygons]).encode())
                h.update(str([tuple(u.uv) for u in o.data.uv_layers.active.data]).encode())
        info['geometry'] = h.hexdigest()
    return info

for path in sorted(Path('Gen1').rglob('*.blend')):
    try:
        report[path.name] = inspect(path)
    except Exception as ex:
        issues.append([path.name, str(ex)])
    if len(report) % 20 == 0:
        print('REVIEWED', len(report), 'FILES', len(issues), 'ISSUES', len(notes), 'NOTES', flush=True)
for name in by_file:
    if name not in report and by_file[name]:
        issues.append([name, 'missing file'])
if report.get('pm0125_31.blend',{}).get('geometry') != report.get('pm0145_31.blend',{}).get('geometry'):
    issues.append(['pm0125_31', 'check duplicate manually'])
(work / 'blender-audit.json').write_text(json.dumps(dict(files=report, issues=issues, notes=notes),indent=1))
print('FINISHED', len(report), len(models), len(issues), len(notes))
assert not issues, issues[:10]

