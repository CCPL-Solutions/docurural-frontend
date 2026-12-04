# Data Model: Restricciones de edición y eliminación según el estado del flujo (HU-40)

Fase 1. Solo tipos y reglas del frontend; no hay persistencia propia.

## Matriz de acciones (FR-001, FR-002)

`HU-13` = ADMIN, o EDITOR autor (`canEditDocument`).

| Estado | Editar metadatos | Motivo | Eliminar (listado) | Aviso en la ficha |
|--------|------------------|--------|--------------------|-------------------|
| `NOT_REQUIRED` | HU-13 | No | ADMIN | Ninguno |
| `DRAFT` | HU-13 | No | ADMIN | Ninguno |
| `IN_REVIEW` | Nadie | — | Nadie | "Bloqueado." + en revisión |
| `APPROVED` | Solo ADMIN | Obligatorio | Nadie | ADMIN: "Documento aprobado." + puede corregir con motivo. Resto: "Bloqueado." + aprobado |
| `ARCHIVED` | Nadie | — | Nadie | "Bloqueado." + archivado |
| desconocido / ausente | como `NOT_REQUIRED` | No | como `NOT_REQUIRED` | Ninguno |

READER: nunca edita ni elimina; ve el aviso igual que un EDITOR.

## Tipos

### `core/models/update-document.model.ts` (modificado)

```ts
export const MIN_CHANGE_REASON_LENGTH = 10;
export const MAX_CHANGE_REASON_LENGTH = 500;

export interface UpdateDocumentMetadataRequest {
  // …campos actuales
  /** Solo si el documento está Aprobado (HU-40); recortado. */
  changeReason?: string;
}
```

`UpdateDocumentMetadataResponse` no cambia.

### `core/models/workflow-status.model.ts` (modificado)

- `isEditLockedStatus(value: unknown): boolean` → `IN_REVIEW | APPROVED | ARCHIVED`.
- `requiresChangeReason(value: unknown): boolean` → `APPROVED`.

### `core/auth/permissions.ts` (modificado)

- `canEditDocumentMetadata(role, currentUserId, uploadedById, workflowStatus): boolean` (nuevo).
- `canDeleteDocument(role, workflowStatus): boolean` (cambia la firma).
- `canEditDocument` y `canSubmitForReview` sin cambios.

### Resultados de diálogos (modificados)

```ts
// edit-document-metadata-dialog.component.ts
export type EditDocumentMetadataDialogResult =
  | { kind: 'updated'; document: UpdateDocumentMetadataResponse }
  | { kind: 'conflict' }
  | undefined;

// delete-document-dialog.component.ts
export type DeleteDocumentDialogResult =
  | { kind: 'deleted'; documentId: number; message: string }
  | { kind: 'conflict' };
```

### `shared/components/alert/alert.component.ts` (modificado)

- Input opcional `icon = input<string | null>(null)`; si es `null`, el icono de la variante.
- Input `body = input(false)`; con `true`, clase `alert--body` y texto `--text-base` (UI-08).

### Aviso de la ficha (derivado, no se guarda)

```ts
interface LockNotice { title: string; message: string }
// computed lockNotice(): LockNotice | null  ← metadata().workflowStatus + isAdmin(user.role)
```

## Formulario de edición

| Control | Valor inicial | Validadores | Habilitado |
|---------|---------------|-------------|------------|
| `changeReason` | `''` | `trimmedRequired()`, `trimmedMinLength(MIN_CHANGE_REASON_LENGTH)`, `Validators.maxLength(MAX_CHANGE_REASON_LENGTH)` | Solo si `requiresChangeReason(data.document.workflowStatus)` |

Mensajes (`DOCUMENT_FORM_MESSAGES.changeReason`, en orden de prioridad):

| Error | Texto |
|-------|-------|
| `required` | Debe indicar el motivo del cambio. |
| `minlength` | El motivo del cambio debe tener al menos 10 caracteres. |
| `maxlength` | El motivo del cambio no puede superar los 500 caracteres. |

## Estados del diálogo de edición ante errores

| Respuesta | Diálogo | Padre |
|-----------|---------|-------|
| 200 | Toast de éxito, cierra `updated` | Ficha: `load$`; listado: `loadDocuments()` |
| 409 | Toast de conflicto, cierra `conflict` | Recarga igual |
| 400 con `fieldErrors.changeReason`, motivo pedido | `applyFieldErrors` (bajo el campo), sigue abierto | — |
| 400 con `fieldErrors.changeReason`, motivo no pedido | Como 409 (toast, cierra `conflict`) | Recarga |
| Otros 400 | Como hoy (`applyFieldErrors` o `<app-alert>`) | — |
| 403 / 404 / red | Como hoy | — |

## Estados del diálogo de eliminación

| Respuesta | Diálogo | Listado |
|-----------|---------|---------|
| 200 | Cierra `deleted` | Toast de éxito y `reloadAfterRemoval()` (como hoy) |
| 409 | Toast de conflicto, cierra `conflict` | `loadDocuments()` |
| 403 / 404 / otros | Como hoy | — |
