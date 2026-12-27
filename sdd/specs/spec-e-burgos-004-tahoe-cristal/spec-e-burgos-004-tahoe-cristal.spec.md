# SPEC-e-burgos-004: Tahoe con el lenguaje visual de IA Gestión

> Estado: **in-progress** (2026-12-26). Pedido del dueño: llevar a la librería todos los cambios visuales y de UX que IA Gestión (opticagestion) aplica sobre `macos-tahoe`, en Next.js y en Vite, y publicar los paquetes.

## Resumen Ejecutivo

IA Gestión usa `themeStyle="macos-tahoe"` y encima carga una capa propia («Cristal Líquido») que corrige tipografía, tintas, materiales, fondos, tablas, switches, menú y responsive. Esta spec convierte esa capa en el Tahoe nativo de `@e-burgos/tucu-ui`, sin marcas del consumidor: todo acento sale de `--color-brand`.

## Requisitos Funcionales (RF)

- **RF-1. Tipografía.** Base de 13.5 px / 1.5 sin tracking negativo y escala `--macos-ts-*` del concepto.
- **RF-2. Tintas y estados.** Tintas light y dark legibles, líneas de 0.5 px, estados green / orange / red / teal / purple / neutral, sombras azul-tinta.
- **RF-3. Materiales y fondos.** Tres niveles de vidrio (thin, regular, thick) y sub-superficies; fondo ambiente y sidebar derivados de `--color-brand`; fallback opaco.
- **RF-4. Controles.** Botones, inputs, switch, modales, menús, badges, alertas y skeleton con alturas 32 / 36 / 44, radios 10 / 16 / 20, foco de 3 px y motion corto.
- **RF-5. Shell.** Compactación de toolbar y paddings en mobile, solo isotipo por debajo de 500 px, encabezados de sección en el menú (`IMenuItem.type = 'section'`) y espacio para un botón flotante (`html[data-tucu-fab='visible']`).
- **RF-6. Tablas.** Superficies del DataTable sobre la paleta de Tahoe, tarjeta sin sombra, columna de acciones fija a la derecha y zona táctil ampliada.
- **RF-7. Next.js y Vite.** El mismo resultado con `ThemeProvider` y con `NextThemeProvider`.

## Requisitos No-Funcionales (RNF)

- RNF-1: sin cambios de API incompatibles en 3.x; release minor.
- RNF-2: fuera de `html.macos-tahoe` nada cambia, salvo lo que se habilita con props nuevas.
- RNF-3: `prefers-reduced-motion`, `prefers-reduced-transparency` y `prefers-contrast` siguen respetados.

## Dependencias

- Subproyectos: `libs/tucu-ui`, `libs/tucu-docs`, `tools/mcp-server`.
- Externas: ninguna.

## Criterios de Aceptación

- **CA-001.** Los estilos computados del Tahoe nuevo, sin overrides, coinciden con los de IA Gestión en light y dark para tipografía, tintas, fondo, sidebar, tablas, switch y botones.
- **CA-002.** La app de prueba en Vite y la de Next.js renderizan el shell Tahoe en light, dark y mobile sin desbordes ni errores de consola o hidratación.
- **CA-003.** Tests, typecheck, lint, build y checks de paquete en verde.
- **CA-004.** `@e-burgos/tucu-ui` y `@e-burgos/tucu-ui-mcp` publicados y visibles en npm.

## Plan de ciclos

| Ciclo | Alcance | Release estimado |
|---|---|---|
| cycle-01 | RF-1 a RF-7 | 3.11.0 / MCP 0.17.0 |
