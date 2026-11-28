# Dashboard modular estilo panel rápido de One UI

**Intención:** un dashboard moderno que cada usuario acomoda con el mouse, sin huecos, y cuyo
contenido se adapta al tamaño de cada widget. Referencia aprobada:
`public/maqueta-dashboard.html` (temporal, sin versionar).

## Comportamiento
- Botón **Editar / Listo**. Fuera de edición las tarjetas son enlaces normales.
- En edición: mano (grab/grabbing), se arrastra desde cualquier parte, la tarjeta se levanta,
  los demás se reacomodan; esquina para redimensionar en pasos; ocultar y volver a mostrar.
- Grilla de 12 columnas como One UI: cada widget mide exactamente lo elegido (mínimo 2×1) y los
  pequeños rellenan espacios libres. Puede quedar algún hueco (decisión del usuario, que
  reemplaza las filas estiradas).
- Bajo 768 px: una columna, sin arrastrar ni redimensionar.
- Bloques muy redondeados, colores del tema actual, claro y oscuro.
- Contenido según el tamaño del widget (no de la pantalla): cifra sola; al crecer, historial y
  desglose; los gráficos muestran total y valores si caben y ocultan etiquetas si no; las
  listas muestran más datos.

## No objetivos
- Sin datos inventados: historial, comparación y desglose solo donde la base los tenga.
- Sin migraciones. No cambian permisos ni la pantalla Widgets por rol.
- No se fusionan contadores en un widget "Pendientes" (la maqueta lo hacía): cada widget
  actual se mantiene, con su permiso.

## Guardado
Por usuario, en las columnas actuales: `orden` = posición, `ancho` = columnas (de 12),
`alto` = filas de 90 px como hoy. Si solo hay `pos_x`/`pos_y` guardados, definen el orden inicial.

## Enfoques
1. **CSS grid propia con `grid-auto-flow: dense` (elegido):** tamaños exactos y container queries.
2. Filas flexibles sin huecos: descartado, estiraba los widgets pequeños al alto del más grande.
3. `react-grid-layout`: posición libre, más huecos.

## Incluye
Corregir el error de `VisitantesEnVivo` ("cannot add `presence` callbacks ... after `subscribe()`").
Se trabaja en la rama actual, junto al retiro de WhatsApp.
