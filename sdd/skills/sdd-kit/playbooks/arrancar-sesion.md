# Arrancar o retomar la sesión

Cuándo: primer mensaje de trabajo, o al cambiar de unidad. Una sesión, una unidad.

1. `sdd_status` · leer `sdd/specs/index.json` + `fixes.json` → versión del kit, perfil (`team`|`solo`),
   ciclos y fixes abiertos por worktree, reservas y avisos de salud.
2. Escribir la línea de la regla cero (`Regla cero → tier · modelo · esfuerzo`) antes de cualquier acción.
3. Elegir la unidad: la que pidió el dev, o la única abierta. Varias abiertas y ninguna pedida: preguntar.
4. `sdd_use {unit: <spec-id|slug|FIX-id>, cycle?: "cycle-XX"}` · `pnpm sdd:use <spec> [cycle-XX]` o
   `pnpm sdd:use <FIX-id>` → marca `SDD-BIND`. Correrlo **desde el worktree donde vive la unidad**
   (con el MCP: `project` = ese worktree). Exit 1 = la unidad no está abierta.
5. Escribir la línea de la regla uno: `Unidad SDD → <spec-id · cycle-XX · flow | spec-id (preparando) | FIX-id (tipo)> · worktree: <ruta>`.
6. Mod de Claude Code con franja `sin unidad` o con otra unidad: la atadura falló; repetí el paso 4.
7. Pedido sobre algo existente (corregir, mejorar, tocar código ya hecho): es un fix, no una spec
   (`fix-sobre-spec-cerrada.md`). Funcionalidad nueva: `abrir-ciclo.md`.

Retomar tras compactar el contexto: pasos 1, 4 y 5; el resto del estado está en los registros.
