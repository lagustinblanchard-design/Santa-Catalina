#!/usr/bin/env python3
"""Primer corte del video "Qué es Santa Catalina" con material que ya está en public/.
Uso: corte.py <public_dir> <out_dir>
Genera que-es-santa-catalina.mp4 (1920x1080) y que-es-santa-catalina-mobile.mp4 (720x1280)."""
import os, subprocess, sys, tempfile

PUB, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
BLACK = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
MED = '/usr/share/fonts/opentype/inter/Inter-Medium.otf'
FPS = 30
XF = 0.5  # fundido entre tomas

# (tipo, fuente, inicio, duración, título, subtítulo, rótulo de esquina)
SHOTS = [
    ('img', 'timeline/campo.webp', 0, 4.5, 'Esto era un campo\nen Santa Catalina.', '', 'Ilustración'),
    ('vid', 'gallery/dron-video-02.mp4', 26, 5.5, 'Así se hicieron las redes\nde agua y cloaca.', '', 'Vuelo real de dron · 29/07/2026'),
    ('vid', 'gallery/dron-video-04.mp4', 28, 5.5, 'Y así se abrieron las calles.', '', 'Vuelo real de dron · 29/07/2026'),
    ('vid', 'gallery/dron-video-04.mp4', 37, 5.5, 'A 2 minutos de Av. Maipú,', 'junto a barrios ya habitados.', 'Vuelo real de dron · 29/07/2026'),
    ('img', 'gallery/avance-2026-10-28.jpg', 0, 6.0, 'Así quedó: 16 manzanas\ncon sus calles abiertas.', '306 lotes, aprobados por ordenanza N° 7403.', 'Foto real de dron · 28/10/2026'),
    ('list', '', 0, 7.0, 'Los servicios del barrio', '', 'Informe de avance · dic. 2026'),
    ('img', 'timeline/render-parque.webp', 0, 4.5, 'Así lo proyectamos.', 'Las reservas municipales, como parque.', ''),
    ('card', 'logo-paye.png', 0, 4.5, 'Santa Catalina', 'Lotes en cuotas en pesos y dólares · Corrientes Capital', ''),
]


VTITLES = {
    'A 2 minutos de Av. Maipú,': 'A 2 minutos\nde Av. Maipú,',
    'Así quedó: 16 manzanas\ncon sus calles abiertas.': 'Así quedó:\n16 manzanas con\nsus calles abiertas.',
    'Así se hicieron las redes\nde agua y cloaca.': 'Así se hicieron\nlas redes de\nagua y cloaca.',
    'Y así se abrieron las calles.': 'Y así se abrieron\nlas calles.',
    'Así lo proyectamos.': 'Así lo\nproyectamos.',
}
VSUBS = {
    '306 lotes, aprobados por ordenanza N° 7403.': '306 lotes, aprobados\npor ordenanza N° 7403.',
    'Lotes en cuotas en pesos y dólares · Corrientes Capital': 'Lotes en cuotas en pesos y dólares\nCorrientes Capital',
    'Las reservas municipales, como parque.': 'Las reservas municipales,\ncomo parque.',
}


def run(cmd):
    subprocess.run(cmd, check=True)


def esc_path(p):
    return p.replace('\\', '\\\\').replace(':', '\\:').replace("'", "\\'")


def text_filters(tmp, i, title, sub, corner, W, H, vertical):
    """drawtext con textfile (sin problemas de escape). Aparece a 0,4 s con fundido."""
    f = []
    alpha = "if(lt(t,0.4),0,if(lt(t,0.9),(t-0.4)/0.5,1))"
    big = int(H * (0.040 if vertical else 0.062))
    small = int(H * (0.024 if vertical else 0.034))
    margin = int(W * 0.07)
    if vertical:
        title = VTITLES.get(title, title)
        sub = VSUBS.get(sub, sub)
    tpath = os.path.join(tmp, f't{i}.txt')
    open(tpath, 'w').write(title)
    nlines = title.count('\n') + 1
    sub_lines = sub.count('\n') + 1 if sub else 0
    base_y = H - int(H * 0.12) - sub_lines * int(small * 1.5)
    ty = base_y - nlines * int(big * 1.15)
    f.append(
        f"drawtext=fontfile={BLACK}:textfile={esc_path(tpath)}:fontcolor=white:fontsize={big}:"
        f"line_spacing={int(big*0.12)}:x={margin}:y={ty}:alpha='{alpha}':"
        f"shadowcolor=black@0.55:shadowx=0:shadowy=2")
    if sub:
        spath = os.path.join(tmp, f's{i}.txt')
        open(spath, 'w').write(sub)
        f.append(
            f"drawtext=fontfile={MED}:textfile={esc_path(spath)}:fontcolor=0xF2ECE0:fontsize={small}:"
            f"line_spacing={int(small*0.3)}:x={margin}:y={base_y + int(small*0.6)}:alpha='{alpha}':"
            f"shadowcolor=black@0.55:shadowx=0:shadowy=2")
    if corner:
        cpath = os.path.join(tmp, f'c{i}.txt')
        open(cpath, 'w').write(corner.upper())
        cs = int(H * (0.016 if vertical else 0.020))
        f.append(
            f"drawtext=fontfile={BLACK}:textfile={esc_path(cpath)}:fontcolor=0xF2ECE0:fontsize={cs}:"
            f"x=w-tw-{margin}:y={int(H*0.06)}:box=1:boxcolor=0x2E2A26@0.7:boxborderw={int(cs*0.7)}")
    return f


def make_card(tmp, i, logo, title, sub, dur, W, H, vertical, out):
    """Placa final: fondo hueso, logo de Desarrollos Payé y una línea de texto."""
    if vertical:
        sub = VSUBS.get(sub, sub)
    lw = int(W * (0.62 if vertical else 0.30))
    small = int(H * (0.020 if vertical else 0.030))
    tag = int(H * (0.030 if vertical else 0.046))
    tpath = os.path.join(tmp, f't{i}.txt'); open(tpath, 'w').write(title)
    spath = os.path.join(tmp, f's{i}.txt'); open(spath, 'w').write(sub)
    alpha = "if(lt(t,0.3),0,if(lt(t,0.9),(t-0.3)/0.6,1))"
    logo_h = int(lw * 400 / 712)
    logo_y = int(H / 2 - logo_h * 0.75)
    text_y = logo_y + logo_h + int(H * 0.03)
    fc = (f"[1:v]scale={lw}:-1,format=rgba,fade=t=in:st=0.2:d=0.6:alpha=1[lg];"
          f"[0:v][lg]overlay=x=(W-w)/2:y={logo_y}[b];"
          f"[b]drawtext=fontfile={BLACK}:textfile={esc_path(tpath)}:fontcolor=0x2E2A26:fontsize={tag}:"
          f"x=(w-tw)/2:y={text_y}:alpha='{alpha}',"
          f"drawtext=fontfile={MED}:textfile={esc_path(spath)}:fontcolor=0x5A524A:fontsize={small}:"
          f"line_spacing={int(small*0.4)}:x=(w-tw)/2:y={text_y + int(tag*1.5)}:alpha='{alpha}',format=yuv420p[v]")
    run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'color=c=0xF2ECE0:s={W}x{H}:r={FPS}:d={dur}',
         '-loop', '1', '-i', os.path.join(PUB, logo), '-filter_complex', fc, '-map', '[v]', '-t', str(dur),
         '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', out])


# Servicios según lib/proyectos/santa-catalina/contenido.ts (informe de avance de dic. 2026)
GREEN, AMBER = '0x16a34a', '0xB7791F'
SERVICES = [
    ('Apertura de calles', 'Terminada', GREEN),
    ('Red cloacal', 'Terminada', GREEN),
    ('Cordón cuneta', 'Terminado', GREEN),
    ('Agua corriente', '98% hecha', AMBER),
    ('Ripio', '98% hecho', AMBER),
    ('Luz eléctrica', 'En obra', AMBER),
]


def make_list(tmp, i, title, corner, dur, W, H, vertical, out):
    """Placa de servicios: cada fila aparece de a una, con su estado en color."""
    def a(t0):
        return f"if(lt(t,{t0}),0,if(lt(t,{t0+0.4}),(t-{t0})/0.4,1))"
    if vertical:
        tf, rf, cf = 46, 34, 20
        x0, x1 = 60, W - 60
        ty, ry, step = 230, 400, 118
    else:
        tf, rf, cf = 70, 46, 24
        x0, x1 = 520, W - 520
        ty, ry, step = 130, 300, 100
    f = []
    def txt(name, s, font, size, color, x, y, alpha):
        pth = os.path.join(tmp, f'l{i}_{name}.txt'); open(pth, 'w').write(s)
        f.append(f"drawtext=fontfile={font}:textfile={esc_path(pth)}:fontcolor={color}:fontsize={size}:"
                 f"expansion=none:x={x}:y={y}:alpha='{alpha}'")
    txt('t', title, BLACK, tf, '0x2E2A26', x0, ty, a(0.2))
    txt('c', corner.upper(), BLACK, cf, '0x8A8178', x0, ty + int(tf * 1.35), a(0.2))
    for k, (label, status, col) in enumerate(SERVICES):
        t0 = 0.7 + k * 0.45
        y = ry + k * step
        f.append(f"drawbox=x={x0}:y={y + int(rf*1.55)}:w={x1-x0}:h=2:color=0xD8D2C7:t=fill:enable='gte(t,{t0})'")
        txt(f'a{k}', label, MED, rf, '0x2E2A26', x0, y, a(t0))
        txt(f'b{k}', status, BLACK, rf, col, f"{x1}-tw", y, a(t0))
    vf = ','.join(f) + ',format=yuv420p'
    run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'color=c=0xF2ECE0:s={W}x{H}:r={FPS}:d={dur}',
         '-vf', vf, '-t', str(dur), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', out])


def build(W, H, vertical, outname):
    tmp = tempfile.mkdtemp(prefix='corte-')
    parts = []
    for i, (kind, src, ss, dur, title, sub, corner) in enumerate(SHOTS):
        out = os.path.join(tmp, f'p{i}.mp4')
        grade = "eq=saturation=1.05"
        dark = "drawbox=x=0:y=ih*0.45:w=iw:h=ih*0.55:color=black@0.0:t=fill"
        # Degradado inferior para que el texto se lea
        shade = (f"geq=r='r(X,Y)*(1-0.6*max(0,(Y/H-0.45)/0.55))':"
                 f"g='g(X,Y)*(1-0.6*max(0,(Y/H-0.45)/0.55))':"
                 f"b='b(X,Y)*(1-0.6*max(0,(Y/H-0.45)/0.55))'")
        if kind == 'list':
            make_list(tmp, i, title, corner, dur, W, H, vertical, out)
        elif kind == 'card':
            make_card(tmp, i, src, title, sub, dur, W, H, vertical, out)
        elif kind == 'img':
            frames = int(dur * FPS)
            # Ken Burns lento: zoom 1.0 -> 1.08, centro
            if vertical:
                pre = "scale=-2:2560,crop=1440:2560"  # recorte vertical del centro
            else:
                pre = "scale=3840:-2"
            zp = (f"{pre},zoompan=z='1+0.08*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
                  f"d={frames}:s={W}x{H}:fps={FPS}")
            vf = ','.join([zp, grade, shade] + text_filters(tmp, i, title, sub, corner, W, H, vertical)) + ',format=yuv420p'
            run(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-i', os.path.join(PUB, src), '-t', str(dur),
                 '-vf', vf, '-r', str(FPS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', out])
        else:
            if vertical:
                pre = f"crop=ih*9/16:ih,scale={W}:{H}"
            else:
                pre = f"scale={W}:{H}"
            vf = ','.join([pre, f"fps={FPS}", grade, shade] + text_filters(tmp, i, title, sub, corner, W, H, vertical)) + ',format=yuv420p'
            run(['ffmpeg', '-v', 'error', '-y', '-ss', str(ss), '-t', str(dur), '-i', os.path.join(PUB, src),
                 '-an', '-vf', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', out])
        parts.append((out, dur))

    # Unir con fundidos cruzados
    inputs, fc, offset, last = [], [], 0.0, '0:v'
    for i, (p, d) in enumerate(parts):
        inputs += ['-i', p]
    acc = parts[0][1]
    for i in range(1, len(parts)):
        offset = acc - XF
        lbl = f'x{i}'
        fc.append(f"[{last}][{i}:v]xfade=transition=fade:duration={XF}:offset={offset:.3f}[{lbl}]")
        last = lbl
        acc = offset + parts[i][1]
    fc.append(f"[{last}]fade=t=out:st={acc-0.4:.3f}:d=0.4:color=0xF2ECE0[vout]")
    rate = '1700k' if not vertical else '750k'
    run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(fc), '-map', '[vout]',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', rate, '-bufsize', '3400k', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
         '-movflags', '+faststart', os.path.join(OUT, outname)])
    print(outname, f'{acc:.2f}s')


build(1920, 1080, False, 'que-es-santa-catalina.mp4')
build(720, 1280, True, 'que-es-santa-catalina-mobile.mp4')
