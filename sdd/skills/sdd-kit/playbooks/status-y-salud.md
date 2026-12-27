# Status y salud del kit

Cuándo: «¿en qué estado está el SDD?», «¿está sano?», diagnóstico antes de trabajar. Solo lectura.

1. `sdd_status {}` → kit, perfil, ciclos y fixes abiertos (todos los worktrees), reservas, avisos.
2. `sdd_projects {}` → repos SDD que el servidor conoce (sesión + registro de la máquina).
3. `sdd_validate {}` · `pnpm sdd:validate` → registros contra sus schemas y reglas cruzadas (exit 1 = errores).
4. `sdd_format_check {}` · `pnpm sdd:format --check` → registros fuera del formato canónico.
5. `sdd_merge_drivers_status {}` · `pnpm sdd:merge-drivers status` → drivers de merge registrados en este clon.
6. `sdd_reserve_list {}` · `pnpm sdd:reserve list` → reservas de ids vivas; `sdd_release {list: true}` ·
   `pnpm sdd:release --list` → archivos reservados por sesiones.
7. El MCP mismo: `pnpm sdd:mcp --status` (`--machine` solo la máquina, `--json` estructurado) →
   interruptor, registro por archivo, instalación y un `initialize` real; `--repair` lo repara;
   `--install`/`--uninstall`/`--enable`/`--disable` cambian la decisión: solo a pedido del dev.
8. Arneses y herramientas opcionales (rtk, mod, tucu-ui, video-maker): skill `sdd-steward`.
9. Reportar como tablero (una línea por punto), sin análisis no pedido; datos que faltan, como faltantes.
