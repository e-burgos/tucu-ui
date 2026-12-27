# spec-e-burgos-004-tahoe-cristal — cycle-01 · plan (lite)

> Módulo: tahoe-cristal | Subproyectos: libs/tucu-ui, libs/tucu-docs, tools/mcp-server | Fecha: 2026-12-26
> Objetivo: que `macos-tahoe` salga de la librería tal como se ve en IA Gestión, en Next.js y en Vite.

## Historias
- US-001 — Como consumidor quiero el Tahoe de IA Gestión sin copiar CSS. CA: CA-001.
- US-002 — Como consumidor de Next.js o Vite quiero el mismo resultado. CA: CA-002.
- US-003 — Como desarrollador quiero secciones en el menú y las reglas documentadas. CA: docs y MCP al día.

## Tasks (detalle en tasks.json)
- TASK-001 — Tokens: tipografía, tintas, estados, materiales, sombras y fondos desde `--color-brand`.
- TASK-002 — Componentes: botones, inputs, switch, modales, menús, tarjetas, feedback y tablas.
- TASK-003 — Shell: responsive, secciones de menú, botón flotante; tests.
- TASK-004 — Verificación en Vite y Next.js contra IA Gestión.
- TASK-005 — Docs, MCP, cierre y release.

## Decisiones técnicas
- Los valores se cambian en los archivos de `assets/css/macos/tahoe`, no en una capa encima.
- Ningún nombre del consumidor (`--cl-*`, `data-line`) entra a la librería: acento, tinte, anillo y brillo son `color-mix` de `--color-brand`.
- Los `--tucu-*-default` se redefinen bajo `html.macos-tahoe`; un override del consumidor sobre `--tucu-*` sigue ganando.
- Los tests del theme leen el CSS fuente: jsdom no calcula cascada ni `color-mix`. La cascada se verifica en el navegador.
