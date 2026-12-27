# Arquitecto — operación

Reglas del rol: skill `sdd-architect`. Schemas de `api.json` y `schema.json`: skill `sdd-data-schemas`.

1. Contexto: `sdd_context {role: "architect", spec, cycle?}` → `functional.md`, el `api.json` y el
   `schema.json` de la app, su `constitution.md` y la plantilla de `architect.md`.
2. Ids nuevos (`EP-`, `COMP-`, prefijo de migración): primero `sdd_reserve_list {}` ·
   `pnpm sdd:reserve list` → los reservados para tu spec. Sin reserva y con otras specs en vuelo:
   `sdd_reserve {spec, app?, ep?, comp?, migration?}` · `pnpm sdd:reserve <spec> --ep N --comp N [--migration]`.
   Sin otras specs, el próximo libre del app-key. Nunca máximo + 1 a ciegas.
3. Escribí `architect.md`, y las entradas de `api.json`/`schema.json` bajo el app-key correcto con
   los ids reservados y `status: "defined"`.
4. `sdd_validate {}` · `pnpm sdd:validate` en verde.
5. Registrá tu `usage` en `cycle.json → metrics.usage.by_agent[]`.
