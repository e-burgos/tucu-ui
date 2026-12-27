# SDD — Spec-Driven Development

> Sistema portable de desarrollo guiado por especificaciones. La documentación completa
> vive en [`documentation/`](documentation/), en dos idiomas — elegí el tuyo.
>
> Portable Spec-Driven Development system. The full documentation lives in
> [`documentation/`](documentation/), in two languages — pick yours.

| Documento | Español | English |
| --- | --- | --- |
| **Instalar y actualizar** el framework — empezá acá / start here | [INSTALL.md](documentation/es/INSTALL.md) | [INSTALL.md](documentation/en/INSTALL.md) |
| **Cómo usar SDD** — guía paso a paso / step-by-step guide | [HOW-TO-USE-SDD.md](documentation/es/HOW-TO-USE-SDD.md) | [HOW-TO-USE-SDD.md](documentation/en/HOW-TO-USE-SDD.md) |
| **Referencia completa** — estructura, gates, agentes / full reference | [README.md](documentation/es/README.md) | [README.md](documentation/en/README.md) |

## Acceso rápido / Quick access

```bash
pnpm sdd:docs        # visor interactivo con los tres documentos en la vista Ayuda
pnpm sdd:validate    # valida todos los registros contra sus schemas
pnpm sdd:gate <spec> [cycle-XX]   # SPEC GATE como comando: A (abrir ciclo) / B (implementar)
pnpm sdd:verify <app> quick|full  # verificación por subproyecto (sdd/verify.json); --init la siembra
pnpm sdd:task <spec> cycle-XX TASK-NNN start|done …   # abre/cierra una task con su usage
pnpm sdd:pack <spec> cycle-XX <rol> [B-NN]            # paquete de contexto del rol (sdd/packs.json)
pnpm sdd:fix <spec|-> "título" --type … --severity …  # abre un fix (fixes.json + documento + SDD-BIND); `close` lo cierra con su usage
pnpm sdd:reserve <spec> --ep N --comp N --migration   # reserva ids EP-/COMP- y un prefijo de migración (sdd/reservations.json)
pnpm sdd:merge-drivers                                # registra en .git/config los merge drivers de los registros
pnpm sdd:mcp [--status|--install|--uninstall]         # registra/verifica el servidor MCP `sdd` (tools tipadas de estos comandos; sdd/commands.json); --install lo deja disponible en toda la máquina
```

- La única fuente del nombre y descripción del proyecto es [`global.json`](global.json) —
  ningún otro archivo de `sdd/` los hardcodea. / The single source of the project name and
  description is `global.json` — no other file in `sdd/` hardcodes them.
- El MCP `sdd` también puede vivir en la máquina: `pnpm sdd:mcp --install` (o `harness mcp install`) copia
  el servidor a `~/.sdd-harness/` y lo registra a nivel usuario en Claude Code, Gemini CLI/Antigravity,
  VS Code y Codex CLI, solo en los que estén presentes; `--status` lo chequea y `--uninstall` lo deshace. /
  The `sdd` MCP can also live on the machine: `pnpm sdd:mcp --install` (or `harness mcp install`) copies the
  server to `~/.sdd-harness/` and registers it at user level in Claude Code, Gemini CLI/Antigravity, VS Code
  and Codex CLI, only in those present; `--status` checks it and `--uninstall` undoes it.
- Ejemplos completos generados por la CLI / full generated examples:
  <https://github.com/e-burgos/sdd-harness-examples>
