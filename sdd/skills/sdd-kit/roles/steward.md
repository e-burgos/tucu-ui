# Steward — operación

Reglas del rol: skill `sdd-steward` (ruteo, mapa de lectura, herramientas opcionales).

1. Estado: `sdd_status {}`; kits y repos conocidos: `sdd_projects {}`; salud: `playbooks/status-y-salud.md`.
2. El MCP del kit: `pnpm sdd:mcp --status` (`--machine`, `--json`); `--repair` repara; `--install`,
   `--uninstall`, `--enable` y `--disable` solo a pedido del dev.
3. Ids y archivos reservados: `sdd_reserve_list {}` · `pnpm sdd:reserve list`; `sdd_reserve_prune {}` ·
   `pnpm sdd:reserve prune` limpia las de specs cerradas; `sdd_release {list: true}` ·
   `pnpm sdd:release --list` lista archivos tomados.
4. Fixes: abrirlos es del FIX GATE (`playbooks/fix-sobre-spec-cerrada.md`); vos los listás de
   `sdd://<proyecto>/fixes`.
5. Drivers de merge: `sdd_merge_drivers_status {}` · `pnpm sdd:merge-drivers status`; instalarlos,
   `sdd_merge_drivers_install {}` · `pnpm sdd:merge-drivers`. Formato: `sdd_format_check {}` ·
   `pnpm sdd:format --check`; reescribir, `sdd_format {}` · `pnpm sdd:format` (a pedido).
6. Validación: `sdd_validate {}` · `pnpm sdd:validate` en verde antes de reportar éxito.
7. Una feature o un fix no son tuyos: ruteá al orquestador o al FIX GATE.
