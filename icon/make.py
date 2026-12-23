import pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
d=pathlib.Path(__file__).parent
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1024,'height':1024}); pg.set_content('<style>*{margin:0}</style>'+(d/'icon.svg').read_text()); pg.screenshot(path=str(d/'icon-1024.png')); b.close()
im=Image.open(d/'icon-1024.png').convert('RGB'); im.save(d/'icon-1024.png')
for n,s in [('AppIcon60x60@2x',120),('AppIcon60x60@3x',180),('AppIcon76x76@2x~ipad',152),('AppIcon83.5x83.5@2x~ipad',167)]: im.resize((s,s),Image.LANCZOS).save(d/f'{n}.png')
