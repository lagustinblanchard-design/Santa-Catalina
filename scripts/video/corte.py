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
    ('vid', 'gallery/dron-video-02.mp4', 26, 5.5, 'Hoy se abren las redes\nde agua y cloaca.', '', 'Vuelo real de dron'),
    ('vid', 'gallery/dron-video-04.mp4', 28, 5.5, 'Y se abren las calles.', '', 'Vuelo real de dron'),
    ('vid', 'gallery/dron-video-04.mp4', 37, 5.5, 'A 2 minutos de Av. Maipú,', 'junto a barrios ya habitados.', 'Vuelo real de dron'),
    ('img', 'timeline/hoy.webp', 0, 5.5, '306 lotes en 16 manzanas.', 'Aprobadas por ordenanza N° 7403.', 'Foto real de dron · 29/07/2026'),
    ('img', 'timeline/render-parque.webp', 0, 4.5, 'Así lo proyectamos.', 'Las reservas municipales, como parque.', ''),
    ('card', '', 0, 4.0, 'Santa Catalina', 'Lotes en cuotas en pesos y dólares\nCorrientes Capital', ''),
]


VTITLES = {
    'A 2 minutos de Av. Maipú,': 'A 2 minutos\nde Av. Maipú,',
    '306 lotes en 16 manzanas.': '306 lotes\nen 16 manzanas.',
    'Hoy se abren las redes\nde agua y cloaca.': 'Hoy se abren\nlas redes de\nagua y cloaca.',
    'Así lo proyectamos.': 'Así lo\nproyectamos.',
}
VSUBS = {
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


def card_filters(tmp, i, title, sub, W, H, vertical):
    big = int(H * (0.055 if vertical else 0.09))
    small = int(H * (0.024 if vertical else 0.036))
    tpath = os.path.join(tmp, f't{i}.txt'); open(tpath, 'w').write(title)
    spath = os.path.join(tmp, f's{i}.txt'); open(spath, 'w').write(sub)
    alpha = "if(lt(t,0.3),0,if(lt(t,0.8),(t-0.3)/0.5,1))"
    return [
        f"drawtext=fontfile={BLACK}:textfile={esc_path(tpath)}:fontcolor=white:fontsize={big}:"
        f"x=(w-tw)/2:y=h/2-{int(big*1.1)}:alpha='{alpha}'",
        f"drawbox=x=(iw-{int(W*0.08)})/2:y=ih/2+{int(small*0.2)}:w={int(W*0.08)}:h={max(4,int(H*0.005))}:color=0xAA1120:t=fill",
        f"drawtext=fontfile={MED}:textfile={esc_path(spath)}:fontcolor=0xF2ECE0:fontsize={small}:"
        f"line_spacing={int(small*0.4)}:x=(w-tw)/2:y=h/2+{int(small*1.4)}:alpha='{alpha}'",
    ]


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
        if kind == 'card':
            vf = ','.join(card_filters(tmp, i, title, sub, W, H, vertical))
            run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'color=c=0x2E2A26:s={W}x{H}:r={FPS}:d={dur}',
                 '-vf', vf + ',format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', out])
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
    fc.append(f"[{last}]fade=t=out:st={acc-0.6:.3f}:d=0.6[vout]")
    rate = '1700k' if not vertical else '750k'
    run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(fc), '-map', '[vout]',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', rate, '-bufsize', '3400k', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
         '-movflags', '+faststart', os.path.join(OUT, outname)])
    print(outname, f'{acc:.2f}s')


build(1920, 1080, False, 'que-es-santa-catalina.mp4')
build(720, 1280, True, 'que-es-santa-catalina-mobile.mp4')
