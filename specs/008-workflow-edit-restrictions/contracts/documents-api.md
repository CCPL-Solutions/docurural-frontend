# Contrato consumido: edición y eliminación con restricciones por estado (HU-40)

Fuente: `docurural-backend/specs/009-workflow-edit-restrictions/contracts/documents-api.md`. Solo
se describe lo que el frontend usa o cambia. Rutas relativas a `environment.apiBaseUrl`.

## `PUT /documents/{id}` (modificado)

Cuerpo actual (`UpdateDocumentMetadataRequest`) más:

| Campo | Cuándo lo envía el frontend | Reglas del servidor |
|-------|-----------------------------|---------------------|
| `changeReason` | Solo si el documento estaba `APPROVED` al abrir el diálogo, recortado | ≤ 500 en cualquier estado; en `APPROVED`, obligatorio y ≥ 10 sin espacios externos; se ignora en `DRAFT` y `NOT_REQUIRED` |

Orden de evaluación del servidor: rol → validación del cuerpo → documento activo → categoría
activa → regla HU-13 (403) → estado (409) → motivo (400) → sensibilidad.

| Código | Cuándo | Cuerpo | Tratamiento en el frontend |
|--------|--------|--------|----------------------------|
| 200 | Éxito (con o sin cambios) | Sin cambios respecto de HU-13 | Como hoy |
| 400 | `changeReason` > 500 | `fieldErrors.changeReason`: "El motivo del cambio no puede exceder 500 caracteres" | `applyFieldErrors` (R5) |
| 400 | `APPROVED`, motivo ausente o en blanco | `fieldErrors.changeReason`: "Debe indicar el motivo del cambio" (**cambio del backend**, T001) | Si se pidió motivo: bajo el campo. Si no: conflicto (R5) |
| 400 | `APPROVED`, motivo < 10 | `fieldErrors.changeReason`: "El motivo del cambio debe tener al menos 10 caracteres" (**cambio del backend**, T001) | Bajo el campo (R5) |
| 409 | `IN_REVIEW` / `ARCHIVED` (cualquier rol) o `APPROVED` sin ser ADMIN | `message`: "El documento está [en revisión / aprobado / archivado] y no puede modificarse" | Toast propio de conflicto, cierre y recarga (R5) |
| 403 | EDITOR no autor (antes que el estado) | Existente | Como hoy |
| 404 | No existe o eliminado | Existente | Como hoy |

## `DELETE /documents/{id}` (modificado)

| Código | Cuándo | Tratamiento en el frontend |
|--------|--------|----------------------------|
| 200 | `DRAFT` o `NOT_REQUIRED` | Como hoy |
| 409 | `IN_REVIEW`, `APPROVED` o `ARCHIVED`: "Solo se pueden eliminar documentos en borrador o sin flujo de aprobación" | Toast propio de conflicto, cierre y recarga del listado (R6) |
| 403 / 404 | Existentes | Como hoy |

## Datos de lectura usados (sin cambios)

- `GET /documents/{id}`: `workflowStatus`, `uploadedBy.id` (ficha y diálogo de edición).
- `GET /documents` y búsqueda: `workflowStatus`, `uploadedById` (listado).

Los mensajes del servidor solo vienen en español; el frontend usa textos propios traducibles para
el aviso, la validación y los conflictos, y muestra el del servidor solo como respaldo.
