# Implementador frontend — operación

Reglas del rol: skill `sdd-implementor-front`. Protocolo: `rules/sdd-execution.md` § Protocolo del implementador.

1. GATE B en la sesión que implementa: `sdd_gate {spec, cycle: "cycle-XX"}` · `pnpm sdd:gate <spec> cycle-XX`
   → `APPROVED` ata la sesión al ciclo (`SDD-BIND`). `BLOCKED` ⇒ detenerse y avisar. Para un fix:
   `sdd_use {unit: "FIX-…"}` · `pnpm sdd:use FIX-…`.
2. Contexto: el paquete del orquestador; sin él, `sdd_context {role: "implementor-front", spec, cycle?, unit: "B-NN"}`.
   Lo leído fuera del paquete se declara en tu respuesta.
3. Por task: `sdd_verify {app, mode: "quick", files, unit: "TASK-NNN", max_workers?: 2}` ·
   `pnpm sdd:verify <app> quick --files a,b --unit TASK-NNN [--maxWorkers 2]`; exit 3 = sin entrada en
   `sdd/verify.json` ⇒ comandos del subproyecto, y decilo. Commit y una línea: task, sha, verify.
4. Última task: `sdd_verify {app, mode: "full", unit: "B-NN"}` · `pnpm sdd:verify <app> full --unit B-NN`.
5. Sin orquestador que continúe subagentes: cerrás vos cada task con `sdd_task_done` ·
   `pnpm sdd:task <spec> cycle-XX TASK-NNN done --commit <sha> --tokens N --model … --effort … --agent implementor-front --approx`
   (`playbooks/cerrar-task.md`). Nunca edites `tasks.json` a mano.
6. `SDD reserva: …` en una edición: otra sesión tiene el archivo; no lo rodees con shell. Soltá los
   tuyos con `sdd_release {files}` · `pnpm sdd:release <archivo>` (`playbooks/specs-en-paralelo.md`).
