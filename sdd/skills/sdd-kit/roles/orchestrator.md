# Orquestador — operación

Reglas del rol: skill `sdd-orchestrator`. Protocolo de bloques y telemetría: `rules/sdd-execution.md`.

1. Estado: `sdd_status {}` y el recurso `sdd://<proyecto>/global`; no leas los registros enteros.
2. Clasificar el pedido: cambio sobre algo existente = FIX GATE (`playbooks/fix-sobre-spec-cerrada.md`);
   funcionalidad nueva = GATE A (`playbooks/abrir-ciclo.md`).
3. Con otras specs en vuelo, reservá ids antes de repartir el trabajo (`playbooks/specs-en-paralelo.md`).
4. Paquete por agente, antes de despachar: `sdd_pack {spec, cycle, role, unit?}` ·
   `pnpm sdd:pack <spec> cycle-XX <rol> [B-NN|TASK-NNN,…]` → escribe `artifacts/packs/<unidad>.<rol>.md`
   y devuelve su ruta. Con `batches`, unidad `B-NN`; sin ellos, `TASK-NNN[,TASK-NNN]`; functional,
   planner, architect y reviewer, sin unidad. Exit 3 ⇒ despachá como antes. `stats: true` ·
   `--stats` mide cada paquete posible sin escribir nada.
5. El prompt de despacho lleva rol, unidad, ruta del paquete, primera task y tus notas. Un agente por
   bloque; las tasks siguientes al mismo agente (`SendMessage`).
6. Por task, con la línea del agente (task, sha, verify) y su notificación de cierre:
   consumo = `subagent_tokens` acumulado menos el acumulado anterior.
   `sdd_task_done {spec, cycle, task, commit, tokens, model, effort, agent, pack_miss?}` ·
   `pnpm sdd:task <spec> cycle-XX TASK-NNN done --commit <sha> --tokens <diferencia> --model … --effort … --agent …`
   → `done` con `usage`; los pack-miss que reportó el agente van en `pack_miss`.
7. No avances mientras la task no esté `done` con `usage`. Dos fallas o contexto compactado ⇒ agente nuevo.
8. Dos bloques a la vez solo en apps distintas y sin `depends_on` entre ellos.
9. Subagente que también es unidad del ciclo (functional, planner, architect): su notificación va en
   `cycle.json → metrics.usage.by_agent[]`.
10. Consolidación de contexto y destilación de memoria al abrir: son ediciones de archivos más un
    commit dedicado (skill `sdd-orchestrator`); después `sdd_validate {}`.
