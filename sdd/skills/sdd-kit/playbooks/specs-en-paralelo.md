# Varias specs o sesiones a la vez

Cuándo: dos o más ciclos o fixes abiertos, en worktrees o sesiones distintas.
Reglas: `rules/sdd-gates.md` § Sesiones paralelas. Un ciclo activo por spec; una unidad por sesión.

1. Atá cada sesión a su unidad: `sdd_use {unit, cycle?}` · `pnpm sdd:use …` desde su worktree.
2. Ids sin choque entre specs: `sdd_reserve {spec, ep?: N, comp?: N, migration?: true, app?}` ·
   `pnpm sdd:reserve <spec> [--app apps/x] [--ep N] [--comp N] [--migration]` → rangos consecutivos de
   `EP-`/`COMP-` y el próximo prefijo de migración, libres en `api.json`/`components.json` y en las
   reservas de todos los worktrees. Idempotente: repetirlo devuelve la misma reserva.
3. Ver lo reservado: `sdd_reserve_list {}` · `pnpm sdd:reserve list` → las de este worktree y las abiertas de los otros.
4. Usar los ids reservados al escribir `api.json`/`components.json`; sin reserva, el próximo libre
   del app-key, nunca máximo + 1 a ciegas.
5. Soltar: `sdd_reserve_release {spec, app?}` · `pnpm sdd:reserve release <spec>`; limpiar las de
   specs completadas o canceladas: `sdd_reserve_prune {}` · `pnpm sdd:reserve prune`.
6. Archivo tomado por otra sesión (`SDD reserva: …`): no rodear el rechazo. Listar con
   `sdd_release {list: true}` · `pnpm sdd:release --list`; esperar, seguir con otra task o avisar al dev.
7. Archivo tuyo que ya no vas a tocar y otra sesión lo pidió: `sdd_release {files: [...]}` ·
   `pnpm sdd:release <archivo…>` → libera y avisa a quienes lo pidieron.
8. Registros que chocan al integrar: `integrar-ramas.md`.
