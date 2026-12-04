# Quickstart: validar la HU-40 en el frontend

## Requisitos

- `docurural-backend` en la rama `feature/hu-40` (spec `009-workflow-edit-restrictions`) en
  `localhost:8080`, con al menos una categoría con "Requiere aprobación" activa.
- Usuarios: un ADMIN aprobador (A), un EDITOR autor (E1), un EDITOR aprobador (E2), un EDITOR sin
  permiso (E3) y un READER (R).
- Documentos de E1 en cada estado: Sin flujo, Borrador, En revisión, Aprobado y Archivado (el
  archivado, por base de datos hasta HU-39).

```bash
npm ci
npm start           # http://localhost:4200
```

## Comprobaciones automáticas

```bash
npm run lint
npm run check:styles
npm run test:ci          # permissions, workflow-status, alert, diálogos de edición y eliminación, ficha, listado
npm run build
npm run format:check
npm run extract-i18n     # sin avisos; messages.en.xlf con los IDs nuevos
npm run e2e:ci           # casos HU-40 de e2e/documents.spec.ts
```

## Escenarios manuales

Referencia de reglas: [data-model.md](./data-model.md) (matriz de acciones).

1. **Acciones por estado (US1)**: para cada documento, abrir la ficha y el listado (escritorio y
   móvil) como A, E1, E3 y R. Comprobar que "Editar metadatos" y "Eliminar" coinciden con la
   matriz.
2. **Aviso (US2)**: en la ficha de En revisión, Aprobado y Archivado, comprobar el aviso con
   candado y su texto; en Aprobado, comparar A (texto adaptado) con E1. Sin flujo y Borrador: sin
   aviso. Repetir en un ancho de móvil.
3. **Aviso tras una transición (US2-7)**: como E1, enviar un Borrador a revisión desde la ficha; el
   aviso "en revisión" aparece sin recargar. Como E2, aprobarlo: el aviso cambia a "aprobado".
4. **Motivo (US3)**: como A, editar el título del Aprobado. Probar vacío, solo espacios, 9 y 10
   caracteres; comprobar mensajes, contador, límite de 500 y que el documento sigue "Aprobado".
   Guardar sin cambiar nada con un motivo válido: aviso de "sin cambios".
5. **Sin motivo en Borrador/Sin flujo (US3-9)**: abrir la edición; no hay advertencia ni campo.
6. **Conflicto al editar (US4-1)**: como A, abrir la edición de un Borrador; en otra sesión, E1 lo
   envía a revisión; guardar en la primera: toast de cambio de estado, cierre y recarga con el
   aviso "en revisión".
7. **Aprobado con la ventana abierta (US4-3)**: como A, abrir la edición de un En revisión desde el
   listado antes de que E2 lo apruebe (forzando la ventana abierta con datos antiguos, o simulándolo
   en E2E); guardar: se trata como cambio de estado y, al reabrir, aparece el campo de motivo.
8. **Conflicto al eliminar (US4-2)**: como A, abrir "Eliminar" de un Borrador; E1 lo envía a
   revisión; confirmar: toast, cierre y el listado muestra "En revisión" sin "Eliminar".
9. **Regresión Sin flujo (FR-018)**: editar y eliminar un documento Sin flujo como siempre.

## Resultado esperado

Todas las comprobaciones en verde y los nueve escenarios con el comportamiento descrito en
[spec.md](./spec.md).
