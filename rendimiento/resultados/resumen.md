# Resumen de rendimiento — hora pico de la bandeja

- Muestras de la bandeja: 501 en 210 s (2.39 búsquedas/s con rampa; objetivo 2,5/s sostenido).
- Mezcla obtenida: 71 % por placa (objetivo 70 %).
- Requisito: p95 ≤ 800 ms sostenido. **Obtenido en el tramo sostenido (180 s con 25 usuarios): p95 = 1129 ms → NO CUMPLE.**

| Búsqueda | Muestras | Errores | Promedio | p50 | p90 | p95 | p99 | Máx. |
|---|---|---|---|---|---|---|---|---|
| Bandeja por placa | 354 | 0 (0.0 %) | 211 | 14 | 681 | 730 | 1402 | 1874 |
| Bandeja por poliza colectiva | 147 | 0 (0.0 %) | 917 | 763 | 1201 | 1478 | 1906 | 2276 |
| TOTAL bandeja | 501 | 0 (0.0 %) | 418 | 363 | 1077 | 1123 | 1557 | 2276 |
| TOTAL tramo sostenido (sin los primeros 30 s) | 450 | 0 (0.0 %) | 436 | 365 | 1082 | 1129 | 1800 | 2276 |

Tiempos en milisegundos. Reporte completo: `resultados/reporte-html/index.html`.
