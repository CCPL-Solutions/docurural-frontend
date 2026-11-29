# Data Model: Visibilidad de documentos según el estado del flujo (HU-42)

Tipos del cliente. No hay estado global nuevo: todo es estado local de componentes (signals) o
modelos de `core/models/`.

## `core/models/workflow-status.model.ts` (nuevo)

| Símbolo | Tipo | Contenido |
|---------|------|-----------|
| `WorkflowStatus` | `type` | `'NOT_REQUIRED' \| 'DRAFT' \| 'IN_REVIEW' \| 'APPROVED' \| 'ARCHIVED'` |
| `WORKFLOW_STATUSES` | `readonly WorkflowStatus[]` | Orden canónico: NOT_REQUIRED, DRAFT, IN_REVIEW, APPROVED, ARCHIVED (FR-004) |
| `WORKFLOW_STATUS_LABELS` | `Record<WorkflowStatus, string>` | "Sin aprobación", "Borrador", "En revisión", "Aprobado", "Archivado" (`$localize`, R2) |
| `BadgedWorkflowStatus` | `type` | `Exclude<WorkflowStatus, 'NOT_REQUIRED'>` |
| `WORKFLOW_STATUS_ICONS` | `Record<BadgedWorkflowStatus, string>` | `edit_note`, `hourglass_empty`, `check_circle`, `inventory_2` |
| `isWorkflowStatus(value)` | `(unknown) => value is WorkflowStatus` | Guarda para valores del servidor |
| `hasWorkflowBadge(value)` | `(unknown) => value is BadgedWorkflowStatus` | `true` solo para DRAFT, IN_REVIEW, APPROVED, ARCHIVED |

## Modelos existentes que cambian

| Modelo | Cambio | Origen |
|--------|--------|--------|
| `Document` (`document.model.ts`) | + `workflowStatus: WorkflowStatus` | Cada fila de `GET /api/documents` |
| `DocumentListParams` (`document-list.model.ts`) | + `workflowStatus?: WorkflowStatus` | Query param `workflowStatus` |
| `ActiveFiltersDto` (`document-list.model.ts`) | + `workflowStatus: string \| null` | `activeFilters.workflowStatus` (no se usa para el chip, R8) |
| `FilterOptionsResponse` (`filter-options.model.ts`) | + `workflowStatuses?: string[]` | Opcional: sin él, el filtro no se muestra (FR-007) |
| `DocumentDetailResponse` (`document-detail.model.ts`) | + `workflowStatus: WorkflowStatus` | Ya lo envía `GET /api/documents/{id}` desde HU-33 |

Los valores del servidor se tipan como `WorkflowStatus`, pero la interfaz no confía en ello: la
insignia usa `hasWorkflowBadge` y el filtro, `isWorkflowStatus` (edge case "estado desconocido").

## Estado de la feature `documents`

### `DocumentFilters` (`document-list/document-filters.model.ts`)

| Campo | Tipo | Nuevo | Notas |
|-------|------|:-----:|-------|
| `categoryId` | `number \| null` | | |
| `workflowStatus` | `WorkflowStatus \| null` | ✅ | `null` en `EMPTY_FILTERS`; cuenta en `countActiveFilters` |
| `responsibleArea`, `dateFrom`, `dateTo`, `uploadedBy` | — | | Sin cambios |

`FilterChipKey` (= `keyof DocumentFilters | 'q'`) incluye `workflowStatus` automáticamente.

### `DocumentFiltersPanelComponent`

| Miembro | Tipo | Regla |
|---------|------|-------|
| `workflowStatusOptions` | `computed<WorkflowStatus[]>` | `WORKFLOW_STATUSES` ∩ `options()?.workflowStatuses` (filtrado con `isWorkflowStatus`) |
| `showWorkflowStatus` | `computed<boolean>` | `workflowStatusOptions().length > 0` |
| `gridColumns` | `computed<number>` | `4 + (showWorkflowStatus ? 1 : 0) + (canSeeUploadedBy ? 1 : 0)` → `--filters-cols` |
| `onWorkflowStatusChange(value)` | método | Emite `draftChange` con `workflowStatus: value` |

### `DocumentListComponent`

- `loadDocuments` envía `workflowStatus: filters.workflowStatus ?? undefined`.
- `buildChips` añade el chip "Estado del flujo: [etiqueta]" tras Categoría (R8).

### `DocumentDetailComponent`

| Miembro | Cambio |
|---------|--------|
| `ErrorKind` | + `'forbidden'` |
| `fetchMetadata` / `fetchBlob` | 403 → `metadata.set(null)`, revoca el object URL, `loadingBlob.set(false)`, `errorKind.set('forbidden')`, sin toast (R9) |
| `headerTitle` | `computed`: título del documento, "Acceso denegado" si `forbidden`, o "Cargando documento…" |

Transiciones de la pantalla:

```text
cargando ──200──▶ ficha ──(vista previa 403)──▶ acceso denegado
   │                │
   ├──404──▶ no encontrado
   ├──403──▶ acceso denegado
   └──otro──▶ error de conexión (+ toast, sin cambios)
```

### `DocumentDownloadService`

403 → toast de error "No se pudo descargar el documento" / "No tiene permisos para acceder a este
documento." sin leer el cuerpo; 404 y otros, sin cambios (R10).

## Componentes compartidos

| Componente | Cambio |
|------------|--------|
| `app-workflow-status-badge` (`shared/workflow/`, nuevo) | `status: WorkflowStatus \| null \| undefined`, `size: 'sm' \| 'md'`; no renderiza nada sin insignia (R3/R4) |
| `app-page-header` | + slot opcional `[titleAddon]` junto al título (R5) |
