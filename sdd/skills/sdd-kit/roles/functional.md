# Funcional — operación

Reglas del rol: skill `sdd-functional`.

1. Contexto: `sdd_context {role: "functional", spec, cycle?}` → brief, spec, índice de contexto del
   subproyecto y la plantilla de `functional.md`. No leas la spec entera ni los registros.
2. Escribí `functional.md` y, si `tasks.json` ya existe, `user_stories_generated: true`.
3. Registrá tu `usage` en `cycle.json → metrics.usage.by_agent[]` al cerrar el documento.
4. `sdd_validate {}` · `pnpm sdd:validate` en verde antes de entregar.
