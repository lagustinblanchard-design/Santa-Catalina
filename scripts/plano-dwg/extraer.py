"""
Extrae los lotes de un plano de agrimensor en DWG/DXF a la geometría que usa la web
(lib/proyectos/<slug>/geometria.json).

Cómo funciona:
  1. DWG -> DXF con ODA File Converter (gratis; ezdxf no lee DWG directo).
  2. Toma las LINE dentro del recuadro de la capa de parcelas y arma los polígonos que
     forman (shapely.polygonize). Las esquinas que en el dibujo no cierran por pocos
     centímetros se cierran extendiendo cada línea `--tolerancia` metros.
  3. Cada número de lote (MTEXT "1", "29", "VIII"...) se asigna al polígono que lo contiene.
  4. Si se pasa `--tabla`, compara la superficie de cada polígono contra la tabla de
     superficies del plano y marca las diferencias de más de 0,5 m².

Salida: coordenadas en metros, origen en la esquina superior izquierda del loteo y eje Y
hacia abajo (la misma convención que el SVG de Santa Catalina, que es la que espera
lib/geo/calibration.ts).

Requisitos: pip install ezdxf shapely  +  ODA File Converter instalado.

Uso:
  python scripts/plano-dwg/extraer.py plano.dwg salida.json
  python scripts/plano-dwg/extraer.py plano.dwg salida.json --tabla superficies.json
      superficies.json = {"1": 414.92, "VIII": 411.13, ...}  (copiada de la tabla del plano)
"""
import argparse
import glob
import json
import re
import sys
import tempfile
from pathlib import Path

import ezdxf
from ezdxf import bbox
from ezdxf.addons import odafc
from shapely.geometry import LineString, Point
from shapely.ops import polygonize, unary_union

ETIQUETA = re.compile(r"\d+|[IVXL]+")


def abrir(ruta: Path):
    if ruta.suffix.lower() == ".dxf":
        return ezdxf.readfile(ruta)
    # ezdxf busca ODA en una ruta fija; la versión instalada suele llevar el número en la carpeta.
    exes = sorted(glob.glob(r"C:\Program Files\ODA\ODAFileConverter*\ODAFileConverter.exe"))
    if exes:
        ezdxf.options.set("odafc-addon", "win_exec_path", exes[-1])
    if not odafc.is_installed():
        sys.exit("Falta ODA File Converter: https://www.opendesign.com/guestfiles/oda_file_converter")
    with tempfile.TemporaryDirectory() as tmp:
        dxf = Path(tmp) / "plano.dxf"
        odafc.convert(str(ruta), str(dxf), version="R2018", replace=True)
        return ezdxf.readfile(dxf)


def extender(linea: LineString, d: float) -> LineString:
    (ax, ay), (bx, by) = linea.coords[0], linea.coords[-1]
    largo = linea.length
    ux, uy = (bx - ax) / largo, (by - ay) / largo
    return LineString([(ax - ux * d, ay - uy * d), (bx + ux * d, by + uy * d)])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("plano", type=Path, help="DWG o DXF del agrimensor")
    ap.add_argument("salida", type=Path, help="JSON de salida")
    ap.add_argument("--capa", default="Parcelas", help="capa que delimita la zona de lotes (default: Parcelas)")
    ap.add_argument("--tolerancia", type=float, default=0.05, help="m para cerrar esquinas abiertas (default: 0.05)")
    ap.add_argument("--tabla", type=Path, help="JSON {etiqueta: superficie m²} para verificar")
    args = ap.parse_args()

    doc = abrir(args.plano)
    msp = doc.modelspace()
    zona = bbox.extents(msp.query(f'*[layer=="{args.capa}"]'))
    if not zona.has_data:
        sys.exit(f"La capa '{args.capa}' no tiene entidades. Capas: {[l.dxf.name for l in doc.layers]}")
    x0, y0 = zona.extmin.x - 1, zona.extmin.y - 1
    x1, y1 = zona.extmax.x + 1, zona.extmax.y + 1
    dentro = lambda p: x0 <= p.x <= x1 and y0 <= p.y <= y1

    lineas = [
        LineString([(e.dxf.start.x, e.dxf.start.y), (e.dxf.end.x, e.dxf.end.y)])
        for e in msp.query("LINE")
        if dentro(e.dxf.start) and dentro(e.dxf.end) and e.dxf.start.distance(e.dxf.end) > 0
    ]
    poligonos = [p for p in polygonize(unary_union([extender(l, args.tolerancia) for l in lineas])) if p.area > 1]
    etiquetas = [
        (e.plain_text().strip(), Point(e.dxf.insert.x, e.dxf.insert.y))
        for e in msp.query("MTEXT")
        if ETIQUETA.fullmatch(e.plain_text().strip()) and dentro(e.dxf.insert)
    ]

    tabla = json.loads(args.tabla.read_text(encoding="utf-8")) if args.tabla else {}
    lotes, problemas = {}, []
    for etq, pt in etiquetas:
        hits = [p for p in poligonos if p.contains(pt)]
        if len(hits) != 1:
            problemas.append(f"{etq}: {len(hits)} polígonos contienen la etiqueta")
            continue
        pol = hits[0].simplify(0.01)
        # metros, origen arriba a la izquierda, Y hacia abajo
        lotes[etq] = [[round(x - zona.extmin.x, 3), round(zona.extmax.y - y, 3)] for x, y in list(pol.exterior.coords)[:-1]]
        if etq in tabla and abs(pol.area - tabla[etq]) > 0.5:
            problemas.append(f"{etq}: plano {pol.area:.2f} m² vs tabla {tabla[etq]:.2f} m² ({pol.area - tabla[etq]:+.2f})")
        print(f"{etq:>6}  {pol.area:8.2f} m²" + (f"  tabla {tabla[etq]:8.2f}" if etq in tabla else ""))

    sin_etiqueta = len(poligonos) - len(lotes)
    if sin_etiqueta > 0:
        problemas.append(f"{sin_etiqueta} polígonos sin número de lote (calles, reservas o líneas sueltas)")

    args.salida.write_text(json.dumps({
        "fuente": args.plano.name,
        "unidades": "m",
        "origen": "esquina superior izquierda del loteo, eje Y hacia abajo",
        "lotes": lotes,
    }, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"\n{len(lotes)} lotes -> {args.salida}")
    if problemas:
        print("\nREVISAR:\n  " + "\n  ".join(problemas))


if __name__ == "__main__":
    main()
