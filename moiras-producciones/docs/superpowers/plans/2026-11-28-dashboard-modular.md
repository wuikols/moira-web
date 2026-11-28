# Dashboard modular Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** dashboard reordenable y redimensionable con el mouse, sin huecos y con contenido adaptable.

**Spec:** `docs/superpowers/specs/2026-11-28-dashboard-modular-design.md`

## Global Constraints
- Sin migraciones ni datos inventados. Sin framework de tests: `tsc`, `lint`, `build` y navegador.
- Lo guardado debe seguir siendo legible por la grilla actual de producción: se guardan `x`/`y`
  de una grilla de 12 columnas calculados desde el orden y los anchos.
- Las pruebas en el navegador no escriben en la base: se intercepta el PATCH.

## Review Focus
- Layouts guardados antes del cambio conservan orden y tamaños.
- Fuera de edición los enlaces funcionan; en edición un clic no navega.
- Widget oculto y vuelto a mostrar conserva su tamaño.
- Bajo 768 px: una columna sin edición de posición.
- Dos instancias del contador de visitas no lanzan errores.

## Tasks
1. **Grilla:** `DashboardWidgetsGrid.tsx` propia (flex, arrastre, redimensión por pasos, ocultar,
   teclado: flechas mueven, Shift+flechas redimensionan); quitar `react-grid-layout`.
2. **Contenido adaptable:** clases `wg-*` con container queries en `globals.css`; `WidgetCardKPI`
   con enlace, historial y desglose; gráficos de barras propios; listas con scroll.
3. **Contador de visitas:** una sola suscripción compartida en `VisitantesEnVivo.tsx`.
4. **Verificación:** `tsc`, `lint`, `build`, prueba en navegador y revisión de la rama.
