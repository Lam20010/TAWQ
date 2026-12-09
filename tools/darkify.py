"""Turn the light 'deck' and 'pro' portal sheets into the dark TAWQ (V4.1 design) palette.
Property-aware: background colours become navy surfaces, text colours become light, borders become hairlines,
accents (blue/yellow) become rescue orange, status tints become translucent tints."""
import re, sys, colorsys
NAVY_BG = {"card": "#0b2533", "soft": "#10303f", "mid": "#153a4d", "deep": "#081c2a", "abyss": "#061622"}
TINT = {"red": (229, 83, 75), "amber": (227, 163, 59), "green": (63, 182, 139), "teal": (63, 170, 179), "orange": (255, 113, 61)}
TEXT = {"ink": "#e6eef0", "mut": "#93a7b1", "red": "#f08a84", "amber": "#f0b357", "green": "#5fd0a5", "link": "#ffa683"}

def parse(c):
    c = c.strip()
    if c.startswith('#'):
        h = c[1:]
        if len(h) in (3, 4): h = ''.join(x * 2 for x in h)
        r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
        return r, g, b, a
    m = re.match(r'rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.%]+))?\s*\)', c)
    if m:
        a = m.group(4)
        a = 1.0 if a is None else (float(a[:-1]) / 100 if a.endswith('%') else float(a))
        return float(m.group(1)), float(m.group(2)), float(m.group(3)), a
    return None

def hue_name(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    deg = h * 360
    if s < 0.18: return 'neutral'
    if deg < 20 or deg >= 335: return 'red'
    if deg < 65: return 'amber'      # orange/yellow
    if deg < 170: return 'green'
    return 'blue'

def lum(r, g, b): return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255

def rgba(t, a): return 'rgba(%d,%d,%d,%.2f)' % (t[0], t[1], t[2], a)

def map_color(c, kind):
    p = parse(c)
    if not p: return c
    r, g, b, a = p
    L, hn = lum(r, g, b), hue_name(r, g, b)
    sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)[2]
    if kind == 'shadow':
        if L < 0.35: return 'rgba(0,0,0,%.2f)' % min(0.6, a * 3 + 0.05)
        if hn == 'amber' and sat > 0.6: return rgba(TINT['orange'], a)
        if hn == 'blue' and L < 0.2: return 'rgba(0,0,0,%.2f)' % min(0.6, a * 0.6 + 0.1)
        return rgba((150, 190, 200), min(0.25, a * 0.3))
    if a < 1 and L > 0.9 and hn == 'neutral':       # white washes (used on the navy sidebar) stay
        return c
    if kind == 'bg':
        if hn == 'neutral':
            if a < 0.6: return rgba((150, 190, 200), a * 0.6) if L > 0.5 else c
            return NAVY_BG['card'] if L > 0.93 else NAVY_BG['soft'] if L > 0.8 else NAVY_BG['mid'] if L > 0.45 else NAVY_BG['deep']
        if hn == 'amber' and sat > 0.55 and L > 0.45: return '#ff713d'        # yellow / orange accents -> rescue orange
        if L > 0.82: return rgba(TINT['teal' if hn == 'blue' else hn], 0.14)   # pale status / selection tints
        if hn == 'blue':
            return NAVY_BG['abyss'] if L < 0.06 else NAVY_BG['deep'] if L < 0.1 else '#ff713d'
        return rgba(TINT[hn], 0.9) if a == 1 else rgba(TINT[hn], a)
    if kind == 'text':
        if hn == 'neutral':
            if L > 0.85: return c                         # white text stays white
            return TEXT['ink'] if L < 0.3 else TEXT['mut']
        if hn == 'blue': return '#ffffff' if L > 0.8 else TEXT['link']
        if hn == 'amber': return '#08151d' if (sat > 0.6 and L > 0.55) else TEXT['amber']
        return TEXT[hn] if L < 0.75 else c
    if kind == 'border':
        if hn == 'neutral' or (hn == 'blue' and L > 0.6): return rgba((150, 190, 200), 0.18 if L > 0.6 else 0.28)
        if hn == 'blue': return 'rgba(150,190,200,0.30)' if L < 0.12 else '#ff713d'
        if hn == 'amber' and sat > 0.55 and L > 0.45: return '#ff713d'
        return rgba(TINT[hn], 0.45)
    return c

VAR_TEXT = {'--navy': '#f5f8f8', '--navy2': '#f5f8f8', '--blue2': '#ffa683', '--abyss': '#f5f8f8', '--steel': '#c6d2d8', '--white': '#ffffff',
            '--paper': '#f5f8f8', '--soft': '#e6eef0', '--deep': '#e6eef0', '--panel': '#e6eef0', '--panel2': '#e6eef0'}
VAR_BORDER = {'--navy': 'rgba(150,190,200,0.30)', '--navy2': 'rgba(150,190,200,0.30)', '--white': 'rgba(150,190,200,0.18)', '--abyss': 'rgba(150,190,200,0.30)', '--steel': 'rgba(150,190,200,0.30)'}
COLOR_RE = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)')
def kind_of(prop):
    prop = prop.strip().lower()
    if prop.startswith('--'): return None
    if 'shadow' in prop: return 'shadow'
    if prop.startswith('background') or prop in ('fill', 'stop-color'): return 'bg'
    if prop.startswith('border') or prop.startswith('outline') or prop in ('stroke', 'text-decoration-color', 'column-rule'): return 'border'
    if prop in ('color', 'caret-color', '-webkit-text-fill-color'): return 'text'
    return None

def transform(css):
    out = []
    for m in re.finditer(r'([^{}]*)\{([^{}]*)\}|([^{}]+)', css):
        if m.group(3) is not None: out.append(m.group(3)); continue
        sel, body = m.group(1), m.group(2)
        if sel.strip().startswith(':root'):           # palette blocks are replaced by tawq-theme.css
            out.append(sel + '{' + body + '}'); continue
        decls = []
        for d in body.split(';'):
            if ':' not in d: decls.append(d); continue
            prop, val = d.split(':', 1)
            k = kind_of(prop)
            if k: val = COLOR_RE.sub(lambda c: map_color(c.group(0), k), val)
            if k in ('text', 'border'):
                table = VAR_TEXT if k == 'text' else VAR_BORDER
                val = re.sub(r'var\((--[a-z0-9]+)\)', lambda v: table.get(v.group(1), v.group(0)), val)
            if prop.strip() == 'accent-color': val = re.sub(r'var\(--[a-z0-9]+\)', '#ff713d', val)
            decls.append(prop + ':' + val)
        out.append(sel + '{' + ';'.join(decls) + '}')
    return ''.join(out)

src, dst = sys.argv[1], sys.argv[2]
css = open(src, encoding='utf-8').read()
# @font-face / @media blocks nest braces; transform inner rules of @media separately
def walk(text):
    res, i = [], 0
    while i < len(text):
        j = text.find('@media', i)
        if j < 0: res.append(transform(text[i:])); break
        res.append(transform(text[i:j]))
        k = text.find('{', j); depth, e = 1, k + 1
        while depth and e < len(text):
            depth += {'{': 1, '}': -1}.get(text[e], 0); e += 1
        res.append(text[j:k + 1] + transform(text[k + 1:e - 1]) + '}')
        i = e
    return ''.join(res)
open(dst, 'w', encoding='utf-8').write('/* GENERATED from ' + src.split('/')[-1] + ' by darkify.py: TAWQ V4.1 dark palette. Edit the source sheet, then re-run. */\n' + walk(css))
print('ok', dst)
