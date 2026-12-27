---
name: sdd-kit
description: Cómo operar el kit SDD instalado en este repo (carpeta sdd/) con el MCP `sdd` o con `pnpm sdd:*`. Invocar ante cualquier pedido sobre specs, ciclos, tasks, fixes, gates, registros SDD, ids reservados, verificación, ramas del kit o el kit en sí, y al arrancar una sesión en un repo con sdd/. Trae playbooks por situación y por rol, con el mínimo contexto.
---

# Skill: sdd-kit

El repo usa **Spec-Driven Development**: el kit vive en `sdd/` y sus comandos son scripts
`pnpm sdd:*`. El servidor MCP `sdd` expone esos mismos scripts como tools `sdd_*`: mismo
resultado, sin armar la línea de comandos.

## MCP o pnpm

1. Si tenés las tools `sdd_*`, usalas. Si no, el mismo comando con `pnpm sdd:*` desde la raíz del repo.
2. Cada paso de los playbooks trae las dos formas: `tool {args} · pnpm … → qué devuelve`.
3. Toda tool acepta `project` (nombre de `sdd_projects`) cuando el servidor conoce varios repos;
   sin él usa el de la sesión.
4. ¿El MCP no responde? `pnpm sdd:mcp --status` dice por qué; `--install` lo instala (decide el dev).
5. Un rechazo (`SDD reserva: …`, `SPEC GATE: …`, `BLOCKED`) no se rodea con shell: seguí lo que dice.

## Primero

`sdd_status` → versión del kit, perfil, ciclos y fixes abiertos de cada worktree, reservas y avisos.
Sin MCP: leé `sdd/specs/index.json`, los `cycle.json` `in-progress` y `sdd/fixes.json`.
Después escribí las líneas de las reglas cero y uno y atá la sesión (`playbooks/arrancar-sesion.md`).

## Playbooks por situación (leé solo el que toca)

| Situación | Archivo |
| --------- | ------- |
| Arrancar o retomar la sesión, atarla a una unidad | `playbooks/arrancar-sesion.md` |
| Abrir un ciclo de una spec | `playbooks/abrir-ciclo.md` |
| Varias specs o sesiones a la vez (ids, archivos, worktrees) | `playbooks/specs-en-paralelo.md` |
| Cambio sobre código existente o sobre una spec cerrada | `playbooks/fix-sobre-spec-cerrada.md` |
| Implementar y cerrar una task | `playbooks/cerrar-task.md` |
| Integrar ramas y resolver conflictos de registros | `playbooks/integrar-ramas.md` |
| Cerrar un ciclo o un fix | `playbooks/cerrar-ciclo-o-fix.md` |
| Estado y salud del kit | `playbooks/status-y-salud.md` |

## Playbooks por rol (qué pide cada agente al MCP para su contexto)

`roles/orchestrator.md` · `roles/functional.md` · `roles/planner.md` · `roles/architect.md` ·
`roles/implementor-back.md` · `roles/implementor-front.md` · `roles/reviewer.md` · `roles/steward.md`

Con paquete de contexto, el rol lo pide con `sdd_context {role, spec, cycle?, unit?}` en vez de leer
constitutions y registros enteros; el rol agrega solo lo que le falte y lo declara.

## Recursos MCP (lectura barata)

`sdd://<proyecto>/global` · `specs` · `fixes` · `reservations` y
`sdd://<proyecto>/specs/<spec>/cycles/<cycle>` (cycle.json, tasks.json y los documentos del flow).

## Reglas transversales (las reglas del kit están en `sdd/dual-harness/rules/`: se nombran, no se copian)

- Una sesión trabaja **una** unidad (ciclo, fix o spec en preparación); nunca toques la de otra.
- Sin ciclo `in-progress` (GATE B `APPROVED`) o fix abierto no hay código: `rules/sdd-gates.md`.
- Los `*.json` de `sdd/` se escriben contra su schema y se validan; `tasks.json` de un ciclo no se
  edita a mano: `rules/sdd-execution.md`.
- Cerrar una unidad exige `usage`: `rules/sdd-model-budget.md`. Contexto y memoria: `rules/sdd-context.md`.
- Mínimo contexto: el paquete del rol primero, lecturas por sección después.
