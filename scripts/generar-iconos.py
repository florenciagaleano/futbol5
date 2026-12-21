#!/usr/bin/env python3
"""Genera los íconos de Android, el ícono web y las imágenes de la ficha de Play de Fulpago.

Parte SOLO de los originales que pasó Flor (F5-04), sin dibujar nada nuevo:
  assets/marca/fulpago-con-fondo.webp    logo con nombre sobre la cancha (1024×1024)
  assets/marca/fulpago-transparente.png  pelota + pechera sobre fondo transparente (1024×1024)

Uso (necesita Pillow: `pip install pillow`):
  python scripts/generar-iconos.py [carpeta-para-la-ficha]

Escribe:
  assets/android/res/...   mipmaps (ícono adaptable, redondo y clásico), color de fondo y splash.
                           El workflow Android los copia sobre el proyecto que genera `npx cap add android`.
  src/app/icon.png         ícono de la web (512).
  <carpeta-para-la-ficha>  (opcional) ícono de Play 512, con y sin nombre, gráfico de funciones 1024×500
                           y la marca (círculo verde) para los anuncios cruzados de las otras apps.
"""
import os
import sys

from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CON_FONDO = os.path.join(RAIZ, 'assets', 'marca', 'fulpago-con-fondo.webp')
TRANSPARENTE = os.path.join(RAIZ, 'assets', 'marca', 'fulpago-transparente.png')
RES = os.path.join(RAIZ, 'assets', 'android', 'res')

FONDO = (13, 81, 40)  # el verde del logo original (#0D5128)
FONDO_HEX = '#0D5128'
CAJA_SIMBOLO = (240, 132, 798, 680)  # pelota + pechera dentro del original transparente
CAJA_NOMBRE = (124, 694, 908, 898)  # "Fulpago" dentro del original con fondo

DENSIDADES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
SPLASH = {
    'drawable': (480, 320),
    'drawable-land-mdpi': (480, 320), 'drawable-land-hdpi': (800, 480), 'drawable-land-xhdpi': (1280, 720),
    'drawable-land-xxhdpi': (1600, 960), 'drawable-land-xxxhdpi': (1920, 1280),
    'drawable-port-mdpi': (320, 480), 'drawable-port-hdpi': (480, 800), 'drawable-port-xhdpi': (720, 1280),
    'drawable-port-xxhdpi': (960, 1600), 'drawable-port-xxxhdpi': (1280, 1920),
}


def es_linea_de_cancha(r, g, b):
    """Las líneas de la cancha son verde claro; el símbolo es blanco, naranja y verde oscuro."""
    return g > 100 and g - r > 60


def simbolo():
    """Pelota + pechera con fondo transparente, sin las líneas de la cancha, recortado justo."""
    img = Image.open(TRANSPARENTE).convert('RGBA').crop(CAJA_SIMBOLO)
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if a and es_linea_de_cancha(r, g, b):
                px[x, y] = (0, 0, 0, 0)
    return img.crop(img.getbbox())


def nombre():
    """La palabra "Fulpago" del original, con las líneas de cancha tapadas con el verde de fondo."""
    img = Image.open(CON_FONDO).convert('RGBA').crop(CAJA_NOMBRE)
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, _ = px[x, y]
            if es_linea_de_cancha(r, g, b):
                px[x, y] = FONDO + (255,)
    return img


def centrado(fondo, figura, lado_max, dy=0):
    f = figura.copy()
    f.thumbnail((lado_max, lado_max), Image.LANCZOS)
    lienzo = fondo.copy()
    lienzo.alpha_composite(f, ((lienzo.width - f.width) // 2, (lienzo.height - f.height) // 2 + dy))
    return lienzo


def liso(w, h, color=FONDO):
    return Image.new('RGBA', (w, h), color + (255,))


def circulo(img):
    mascara = Image.new('L', img.size, 0)
    ImageDraw.Draw(mascara).ellipse((0, 0, img.width - 1, img.height - 1), fill=255)
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mascara)
    return out


def largo(ruta):
    """En Windows, las rutas de más de 260 caracteres necesitan el prefijo de ruta extendida."""
    prefijo = '\\\\?\\'
    ruta = os.path.abspath(ruta)
    return prefijo + ruta if os.name == 'nt' and not ruta.startswith(prefijo) else ruta


def guardar(img, *ruta, rgb=False):
    destino = largo(os.path.join(*ruta))
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    (img.convert('RGB') if rgb else img).save(destino, optimize=True)


def android(s):
    for nombre_d, k in DENSIDADES.items():
        carpeta = os.path.join(RES, f'mipmap-{nombre_d}')
        lado = round(48 * k)
        # Ícono adaptable: la capa de adelante mide 108dp y lo visible es el círculo central de 66dp.
        frente = round(108 * k)
        guardar(centrado(Image.new('RGBA', (frente, frente), (0, 0, 0, 0)), s, round(frente * 0.47)), carpeta, 'ic_launcher_foreground.png')
        clasico = centrado(liso(lado, lado), s, round(lado * 0.78))
        guardar(clasico, carpeta, 'ic_launcher.png')
        guardar(circulo(centrado(liso(lado, lado), s, round(lado * 0.68))), carpeta, 'ic_launcher_round.png')
    for carpeta, (w, h) in SPLASH.items():
        guardar(centrado(liso(w, h), s, round(min(w, h) * 0.42)), RES, carpeta, 'splash.png', rgb=True)
    valores = largo(os.path.join(RES, 'values', 'ic_launcher_background.xml'))
    os.makedirs(os.path.dirname(valores), exist_ok=True)
    with open(valores, 'w', encoding='utf-8', newline='\n') as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
                f'    <color name="ic_launcher_background">{FONDO_HEX}</color>\n</resources>\n')


def ficha(s, n, carpeta):
    guardar(centrado(liso(512, 512), s, 380), carpeta, 'fulpago-play-icon-512.png', rgb=True)
    guardar(Image.open(CON_FONDO).convert('RGB').resize((512, 512), Image.LANCZOS), carpeta, 'fulpago-play-icon-512-con-nombre.png')
    grafico = liso(1024, 500)
    sim = s.copy()
    sim.thumbnail((330, 330), Image.LANCZOS)
    grafico.alpha_composite(sim, (90, (500 - sim.height) // 2))
    nom = n.copy()
    nom.thumbnail((520, 200), Image.LANCZOS)
    grafico.alpha_composite(nom, (460, (500 - nom.height) // 2))
    guardar(grafico, carpeta, 'fulpago-grafico-1024x500.png', rgb=True)
    # Para los anuncios cruzados: la pelota es blanca, así que va sobre un círculo verde
    # (las tarjetas de "Nuestras apps" son claras).
    guardar(circulo(centrado(liso(512, 512), s, 320)), carpeta, 'fulpago-marca.png')


def main():
    s = simbolo()
    android(s)
    guardar(centrado(liso(512, 512), s, 380), RAIZ, 'src', 'app', 'icon.png', rgb=True)
    if len(sys.argv) > 1:
        ficha(s, nombre(), sys.argv[1])
    print('Íconos generados.')


if __name__ == '__main__':
    main()
