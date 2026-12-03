# Data Model: Carga de documento en estado Borrador (HU-33)

Solo cambian tipos del cliente. El estado del flujo lo fija el backend; el cliente no lo envía.

## Modelos de `core/models/`

### `UploadDocumentResponse` (`upload-document.model.ts`)

| Campo | Tipo | Cambio | Notas |
|-------|------|--------|-------|
| `workflowStatus` | `WorkflowStatus` (opcional) | NUEVO | `DRAFT` o `NOT_REQUIRED` en la carga. Ausente con un servidor anterior a HU-33 → se trata como Sin flujo. |
| `message` | `string` | sin cambio | Mensaje del backend en español; la interfaz no lo muestra. |

### `BatchUploadItemResult` (`upload-document.model.ts`)

| Campo | Tipo | Cambio | Notas |
|-------|------|--------|-------|
| `workflowStatus` | `WorkflowStatus \| null` (opcional) | NUEVO | Estado del documento creado; `null` en los archivos fallidos. |

### `Category` (`category.model.ts`)

Sin cambios: `requiresApproval: boolean` ya existe (HU-31).

### `WorkflowStatus` (`workflow-status.model.ts`)

Sin cambios (HU-42).

## Estado local de los diálogos

### Diálogo de carga individual (`UploadDocumentDialogComponent`)

| Signal | Tipo | Derivación |
|--------|------|------------|
| `approvalRequired` | `computed<boolean>` | `selectedCategory()?.requiresApproval === true` |

### Diálogo de carga múltiple (`UploadDocumentsBatchDialogComponent`)

| Elemento | Tipo | Cambio |
|----------|------|--------|
| `approvalRequired` | `computed<boolean>` | NUEVO; igual que en la carga individual. |
| `BatchFileItem.workflowStatus` | `WorkflowStatus \| null` | NUEVO; `null` al añadir el archivo y en los fallidos; se copia del resultado en `applyResults`. |
| `summary().allDraft` | `boolean` | NUEVO; `success > 0` y todo archivo con `status === 'success'` tiene `workflowStatus === 'DRAFT'`. |

## Reglas de presentación

| Situación | Banner | Confirmación |
|-----------|--------|--------------|
| Sin categoría o categoría sin aprobación | Oculto | Textos actuales |
| Categoría con aprobación | Visible bajo Categoría / Área | Según la respuesta |
| Carga individual con `workflowStatus = DRAFT` | — | "Documento cargado como borrador" + "“[título]” quedó como borrador. Envíelo a revisión cuando esté listo." |
| Carga individual con otro estado o sin él | — | "Documento cargado" + "“[título]” se subió correctamente." |
| Lote: archivo con éxito y `DRAFT` | — | Fila "Borrador" |
| Lote con `allDraft` | — | Resumen y toast "… cargados como borrador" |
| Lote sin `allDraft` (sin flujo o mixto) | — | Resumen y toast actuales; cada fila con su estado |
