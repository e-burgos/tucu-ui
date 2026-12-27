# Fix sobre una spec cerrada (o sobre código existente)

Cuándo: `[HOTFIX]` `[BUGFIX]` `[FIX]` `[IMPROVEMENT]`, o cualquier cambio sobre algo que ya existe.
Reglas: `rules/sdd-gates.md` § FIX GATE y `prompts/hotfix-bypass-gate.prompt.md` (cuestionario y elegibilidad).
Cero código hasta tener el fix registrado.

1. Clasificar con el prompt: tipo, severidad, elegibilidad (con `profile: solo`, sin cuestionario).
2. `sdd_fix_open {spec, title, type, severity, description?, justification?, hours?, author?, cycle?}` ·
   `pnpm sdd:fix <spec|-> "<título>" --type HOTFIX|BUGFIX|FIX|IMPROVEMENT --severity critical|high|medium|low`
   → escribe el fix en `sdd/fixes.json` y su documento (spec abierta o cerrada; `-` = repo-level),
   devuelve el id `FIX-…` y `SDD-BIND`: la sesión queda atada al fix.
3. Escribir la línea `Unidad SDD → FIX-… (tipo) · worktree: <ruta>`.
4. Implementar, verificar y commitear (`cerrar-task.md`, pasos de verificación).
5. Cerrar: `sdd_fix_close {fix, commit?|files?, tokens, model, effort, agent, test?, approx?}` ·
   `pnpm sdd:fix close <FIX-id> --commit <sha> --tokens N --model … --effort … --agent … [--test "<ref>"]`
   → `usage`, `resolved_at`, archivos, estado `implemented` y `sdd:validate` (exit 1 si queda en rojo).
6. Fragmento de contexto del subproyecto y, si hubo lección real, journal: `cerrar-ciclo-o-fix.md`.
7. Un `[BUGFIX]`/`[IMPROVEMENT]` que crea contratos o entidades nuevas no es un fix: abrir ciclo (`abrir-ciclo.md`).
