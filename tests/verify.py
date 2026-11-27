from pathlib import Path
import hashlib, json, subprocess, zipfile, shutil, sys
root = Path(__file__).resolve().parents[1]
entries = json.loads((root / 'archive/index.json').read_text(encoding='utf-8'))
errors = []
counts = {'archives': 0, 'original_files': 0, 'javascript': 0, 'json': 0}
for row in entries:
    archive = root / row['archive']
    dest = root / 'versions' / row['snapshot']
    if hashlib.sha256(archive.read_bytes()).hexdigest() != row['sha256']:
        errors.append(f'{archive.name}: SHA-256 mismatch')
    with zipfile.ZipFile(archive) as z:
        if z.testzip(): errors.append(f'{archive.name}: ZIP CRC failure')
        files = [i for i in z.infolist() if not i.is_dir()]
        expected = set()
        for info in files:
            rel = Path(*Path(info.filename).parts[1:]); expected.add(rel.as_posix())
            target = dest / rel
            if not target.is_file() or target.read_bytes() != z.read(info):
                errors.append(f'{dest.name}/{rel}: original bytes differ')
            counts['original_files'] += 1
        actual = {p.relative_to(dest).as_posix() for p in dest.rglob('*') if p.is_file()}
        if actual != expected: errors.append(f'{dest.name}: file inventory mismatch')
        counts['archives'] += 1
    for p in dest.rglob('*.js'):
        if not shutil.which('node'):
            errors.append('Node.js missing: cannot check JavaScript'); break
        r = subprocess.run(['node', '--check', str(p)], capture_output=True, text=True)
        if r.returncode: errors.append(f'{p.relative_to(root)}: {r.stderr}')
        counts['javascript'] += 1
    for p in dest.rglob('*.json'):
        try: json.loads(p.read_text(encoding='utf-8-sig'))
        except ValueError as e: errors.append(f'{p.relative_to(root)}: {e}')
        counts['json'] += 1
for p in (root / 'companions').glob('*.json'):
    try: json.loads(p.read_text(encoding='utf-8-sig'))
    except ValueError as e: errors.append(f'{p.relative_to(root)}: {e}')
    counts['json'] += 1
print(json.dumps({'counts':counts,'errors':errors,'status':'FAIL' if errors else 'PASS'}, indent=2, ensure_ascii=False))
sys.exit(bool(errors))
