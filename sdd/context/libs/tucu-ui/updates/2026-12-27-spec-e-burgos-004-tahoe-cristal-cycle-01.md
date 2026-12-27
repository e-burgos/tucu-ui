# libs/tucu-ui — spec-e-burgos-004-tahoe-cristal cycle-01 (2026-12-27)

## Estado
- 3.11.0: el tema Tahoe adopta el lenguaje visual de IA Gestión (escala 13.5px, vidrio, tintas, estados, tablas opacas, modales anclados abajo en celular). Todo deriva de `--color-brand`.
- `menuItems` acepta `type: 'section'`; `MenuSection` es público.

## Estructura
- Las reglas viven en `assets/css/macos/tahoe/`. El tema solo declara `--tucu-*-default`, nunca el token público.
- **`-webkit-backdrop-filter` va siempre antes que `backdrop-filter`**: al revés, el minificador descarta la estándar. Lo cubre `tahoe-backdrop-filter-order.test.ts`.
- El desenfoque del overlay vive en `::before`; en el overlay mismo anula el vidrio del diálogo.
- `[data-tucu-fab='visible']` en `<html>` reserva lugar para un botón flotante.

## Dependencias
- Sin cambios.

## Qué sigue
- Sonoma tiene el orden viejo de `backdrop-filter` y pierde el desenfoque en el build.
