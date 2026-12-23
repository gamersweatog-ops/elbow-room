#!/usr/bin/env python3
"""Bundle the sources into one offline HTML page."""
import base64, json, pathlib, sys
root = pathlib.Path(__file__).resolve().parent; src = root/'src'
order = ['core.js','boards.js','boards2.js','boards3.js'] + sorted(p.name for p in src.glob('g_*.js')) + ['ui.js']
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
css = ("@font-face{font-family:Bagel;src:url(data:font/woff2;base64,%s) format('woff2')}@font-face{font-family:Gabarito;font-weight:400 900;src:url(data:font/woff2;base64,%s) format('woff2')}"
  % (b64(root/'fonts/bagel.woff2'), b64(root/'fonts/gabarito.woff2'))) + (src/'style.css').read_text()
th = root/'thumbs.json'; js = ''
if th.exists():  # one sprite sheet instead of a picture per game
    import io
    from PIL import Image
    T = json.loads(th.read_text()); c = 12; r = -(-len(T)//c); z = 208; S = Image.new('RGB', (c*z, r*z)); P = {}
    for k, (i, u) in enumerate(T.items()):
        S.paste(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).resize((z, z), Image.LANCZOS), (k % c*z, k//c*z)); P[i] = [round(k % c/(c-1)*100, 3), round(k//c/(r-1)*100, 3)]
    f = io.BytesIO(); S.save(f, 'WEBP', quality=66, method=6)
    css += '\n.pic{background-image:url(data:image/webp;base64,%s);background-size:%d%% %d%%}' % (base64.b64encode(f.getvalue()).decode(), c*100, r*100); js = 'window.THUMBS=' + json.dumps(P, separators=(',', ':')) + ';\n'
js += '\n'.join((src/n).read_text() for n in order if (src/n).exists()) + '\nboot();\n'
js = js.replace('</script', '<\\/script')
html = (src/'index.html').read_text().replace('/*CSS*/', css).replace('/*JS*/', js)
out = root/'dist/index.html'; out.parent.mkdir(exist_ok=True); out.write_text(html); (root/'www').mkdir(exist_ok=True); (root/'www/index.html').write_text(html); print(out, len(html)//1024, 'KB')
