# FIX-e-burgos-004-001 — Sonoma recupera el desenfoque y Tahoe cede sus tokens de tabla

> Tipo: BUGFIX · Severidad: high · Spec: spec-e-burgos-004-tahoe-cristal · 2026-12-27

## Problema
- **Sonoma sin vidrio:** 28 reglas declaraban `backdrop-filter` antes de `-webkit-backdrop-filter`. El
  minificador las toma por la misma propiedad y se queda con la última, así que en Chromium y Firefox el
  desenfoque desaparecía del build (menús, tablas, modales, drawers). Tahoe se corrigió en 3.11.0; Sonoma no.
- **Modal de Sonoma:** no tenía superficie propia y el desenfoque del overlay anulaba el del modal.
- **Interruptor apagado de Sonoma:** pista blanca sobre fondo blanco.
- **Etiquetas:** `Select` y `Textarea` no compartían el estilo de `Input`; `Select` sumaba `tracking-widest`
  aunque la etiqueta no fuera en mayúsculas.
- **Tokens de tabla de Tahoe:** `--color-table-*` se declaraba en `html.macos-tahoe` y le ganaba al `:root`
  de la app: IA Gestión, que define los suyos, cambiaba sus tablas al actualizar.

## Solución
- Prefijo primero en todo Sonoma y en `tokens/surfaces.css`, con un test que lo exige en ambos temas.
- `modal` y `drawer` de Sonoma con vidrio propio; el desenfoque del overlay pasa a `::before` para no volverse
  la raíz del fondo. Con transparencia reducida, superficie opaca.
- Interruptor apagado con pista y borde visibles; opción activa del menú con el color de marca.
- `--color-table-*` de Tahoe en `:where(html.macos-tahoe)`: ganan al tema base y ceden ante la app.

## Verificación
Suite completa de tucu-ui, typecheck, lint, chequeos de build y capturas de Sonoma en claro y oscuro. En IA
Gestión se comparó cada pantalla contra 3.10: sin diferencias en tablas ni en alturas de campos.

## Archivos
- `ui/tucu-ui/src/assets/css/macos/sonoma/macos-dialogs.css`
- `ui/tucu-ui/src/assets/css/macos/sonoma/macos-inputs.css`
- `ui/tucu-ui/src/assets/css/macos/sonoma/macos-layouts.css`
- `ui/tucu-ui/src/assets/css/macos/sonoma/macos-liquid-glass.css`
- `ui/tucu-ui/src/assets/css/macos/sonoma/macos-menus.css`
- `ui/tucu-ui/src/assets/css/macos/sonoma/macos-misc.css`
- `ui/tucu-ui/src/assets/css/macos/sonoma/macos-sidebar.css`
- `ui/tucu-ui/src/assets/css/macos/sonoma/macos-tables.css`
- `ui/tucu-ui/src/assets/css/macos/sonoma/macos-toolbar.css`
- `ui/tucu-ui/src/assets/css/macos/tahoe/macos-foundations.css`
- `ui/tucu-ui/src/assets/css/macos/tahoe/macos-inputs.css`
- `ui/tucu-ui/src/components/inputs/select.tsx`
- `ui/tucu-ui/src/__tests__/themes/macos-backdrop-filter-order.test.ts`
- `ui/tucu-ui/src/__tests__/themes/tahoe-table-tokens.test.ts`
- `tools/mcp-server/src/resources/changelog.ts`
- `sdd/specs/spec-e-burgos-004-tahoe-cristal/fixes/fix-e-burgos-004-001.md`
