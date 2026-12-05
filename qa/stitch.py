"""Склейка экранов из qa/out/seg в одну ленту на страницу (для визуального ревью)."""
import glob, os, collections
from PIL import Image
groups = collections.defaultdict(list)
for f in sorted(glob.glob('qa/out/seg/*.jpg')):
    groups[os.path.basename(f).rsplit('-', 1)[0]].append(f)
for k, fs in groups.items():
    ims = [Image.open(f) for f in fs]
    W = 720 if ims[0].width > 700 else 360
    ims = [i.resize((W, int(i.height * W / i.width))) for i in ims]
    out = Image.new('RGB', (W, sum(i.height for i in ims)), 'white'); y = 0
    for i in ims: out.paste(i, (0, y)); y += i.height
    out.save(f'qa/out/{k}.jpg', quality=72)
print(len(groups), 'страниц')
