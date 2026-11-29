"""Pose sheet: three figures scaled to the same body height, with the measured
crown, chin, hand, hem and sole lines. Y values were read by eye off 900-px-tall
grid images (out/grid_*.png), so each is +-10 px (about +-1.2% of height)."""
from PIL import Image, ImageDraw
FIG = {  # crop, crown, chin, hands, hem, sole (y in the 900-tall grid image)
 '01_watteau_pierrot': dict(crown=88, chin=172, hands=515, hem=540, sole=885, label='Watteau: standing apart'),
 '06_nadar_laughing':  dict(crown=85, chin=185, hands=290, hem=600, sole=865, label='Nadar: laughing (on stage)'),
 '03_nadar_pain':      dict(crown=45, chin=150, hands=345, hem=580, sole=893, label='Nadar: in pain (off stage)'),
}
TARGET = 600; PAD = 40
panels = []
for k, f in FIG.items():
    im = Image.open(f'crops/{k}.png').convert('RGB')
    s0 = 900 / im.height; im = im.resize((int(im.width * s0), 900))
    s = TARGET / (f['sole'] - f['crown'])
    top = f['crown']
    im = im.resize((int(im.width * s), int(900 * s)))
    off = int(top * s) - PAD
    im = im.crop((0, off, im.width, off + TARGET + 2 * PAD))
    d = ImageDraw.Draw(im)
    for key, col in [('crown', (255, 220, 0)), ('chin', (255, 220, 0)), ('hands', (0, 200, 255)), ('hem', (255, 80, 80)), ('sole', (255, 220, 0))]:
        y = int((f[key] - top) * s) + PAD
        d.line([(0, y), (im.width, y)], fill=col, width=2)
        pct = 100 * (f[key] - f['crown']) / (f['sole'] - f['crown'])
        d.text((4, y - 12), f'{key} {pct:.0f}%', fill=col)
    heads = (f['sole'] - f['crown']) / (f['chin'] - f['crown'])
    d.rectangle([0, im.height - 22, im.width, im.height], fill=(0, 0, 0))
    d.text((4, im.height - 18), f"{f['label']}  {heads:.1f} heads", fill=(255, 255, 255))
    panels.append(im)
W = sum(p.width for p in panels) + 10 * (len(panels) - 1)
sheet = Image.new('RGB', (W, TARGET + 2 * PAD), (30, 30, 30)); x = 0
for p in panels: sheet.paste(p, (x, 0)); x += p.width + 10
sheet.save('out/pose_sheet.png')
