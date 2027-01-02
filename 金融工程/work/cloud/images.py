from publish import *
import collections
files={};missing=set()
for f in [*site.rglob('*.html'),*(site.parent/'KK课件/slides').glob('*.html'),*(site.parent/'KK课件/课件例题与课堂练习/分章讲义').glob('*.html')]:
 for x in re.findall('src=["\']([^"\']+)["\']',f.read_text('utf-8-sig')):
  if x.startswith(('data:','http','//','blob:')):continue
  p=(f.parent/urllib.parse.unquote(x.split('#')[0])).resolve()
  if p.is_relative_to(site):continue
  if not p.is_relative_to(site.parent) or not p.is_file():missing.add(str(p)[:100]);continue
  files['/'+p.relative_to(site.parent).as_posix()]=p
print(len(files),sum(p.stat().st_size for p in files.values()),collections.Counter(p.suffix for p in files.values()),len(missing),list(missing)[:3])
if '--publish' in sys.argv:
 assert all(p.suffix.lower() in ['.png','.svg','.jpg','.jpeg','.gif','.webp'] for p in files.values())
 publish(files)

