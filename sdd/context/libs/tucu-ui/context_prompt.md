# Context Prompt — libs/tucu-ui

> Entry point para agentes que trabajen sobre `libs/tucu-ui` (ruta real `ui/tucu-ui`).
> Leer junto con `constitution.md` de este directorio **+ `updates/*.md` en orden de nombre**.
> Última actualización: consolidación de spec-e-burgos-002 cycle-05, 003 cycle-01, 004 cycle-01 y FIX-002-001 y 004-001. Fecha: 2026-12-27

- **Tipo:** react library publicada como `@e-burgos/tucu-ui` 3.11.1
- **Estado:** publicada en 3.11.1; soporta Vite (entry `.`) y Next.js 16 App Router (entry `./next`). Specs 001 (Next), 002 (absorción de consumidores) y 004 (Tahoe) completadas; 003 (pulido) con cycle-01 cerrado.
- **Módulos clave:** `src/components/*` (95+ componentes), `src/themes/` (ThemeProvider, presets, `ThemeScope`, navegación), `src/next/`, `src/datatable/`, `src/hooks/`, `src/libs/cn.ts`, `src/docs-kit/`.
- **Comandos (siempre vía Nx):**
  - `pnpm nx run tucu-ui:build` — build Vite lib mode a `dist/ui/tucu-ui`
  - `pnpm nx run tucu-ui:typecheck`
  - `pnpm nx run tucu-ui:lint`
  - `pnpm nx run tucu-ui:test` — vitest + jsdom
  - `pnpm tucu-ui:test-local` — prueba la lib sin publicar en `apps/test-lib`
  - `pnpm tucu-ui:publish:dry` — ensayo de release (el release real lo dispara el tag `tucu-ui-v*`)
- **Consumidores:** `apps/demo`, `apps/test-lib`, `ui/tucu-docs`, terceros por npm. Todo cambio de API pública afecta también al MCP y a la doc.

## Qué sigue

- spec-e-burgos-003 cycle-02: auth sin tarjeta forzada e i18n; páginas de error sobre `ErrorPageShell`/`SystemStatePage`.
- spec-e-burgos-003 cycle-03: pinch-zoom del Lightbox; `index-core.css` ≤ 300 KB (~383 KB en 3.10.0).
- Adopción de las novedades en los consumidores, cada uno en su sesión.
