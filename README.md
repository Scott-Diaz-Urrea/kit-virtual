# Kit Virtual

Arma model kits en 3D, como uno real, sin necesitar espacio en casa: corta cada pieza del runner, lima las marcas, sigue el manual paso a paso, encaja las piezas, pégale calcomanías, ponle pose y guárdala en tu vitrina virtual.

**Jugar:** https://scott-diaz-urrea.github.io/kit-virtual/

## Kits incluidos (todos de diseño propio)

| Código | Kit | Piezas |
|---|---|---|
| FL-01 | Girasol en maceta | 33 |
| FL-02 | Tulipanes en florero | 25 |
| FL-03 | Ramo de rosas | 17 |
| FL-04 | Jardinera de margaritas | 24 |
| AR-01 | Bonsái de cerezo | 16 |
| AN-01 | Manta raya (se mueve sola) | 22 |
| AN-02 | Tortuga marina (se mueve sola) | 19 |
| AU-01 | Cupé clásico (puertas que abren, interior) | 52 |
| BI-01 / BI-02 | Reptiflama y Loboescarcha (Bebé I) | 11 / 13 |
| BII-01 / BII-02 | Reptiflama y Loboescarcha (Bebé II) | 25 / 24 |
| BR-1 / BR-2 | Chispín y Fundrak (Línea Brasa) | 16 / 38 |
| VX-13 | Noctara | 41 |
| VX-09 | Véspera | 33 |

No incluye personajes ni kits de marcas reales.

## Cómo funciona

- HTML, CSS y JavaScript con módulos ES, sin compilar. Three.js se carga desde un CDN.
- El avance y la vitrina se guardan solo en el navegador (`localStorage`); no hay cuentas ni servidor.
- También puedes importar un modelo propio en `.glb`: se guarda en el navegador (IndexedDB) y nunca se sube.
- `ia3d/imagen_a_3d.ipynb`: cuaderno para Google Colab que convierte dibujos propios en un modelo 3D (`.glb`).

Para probarlo en tu equipo hace falta un servidor local (los módulos no cargan con `file://`):

```
python -m http.server 8000
```

y abrir http://localhost:8000.
