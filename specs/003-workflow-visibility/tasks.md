---

description: "Tareas de implementación de la HU-42 (visibilidad de documentos según el estado del flujo)"
---

# Tasks: Visibilidad de documentos según el estado del flujo (HU-42)

**Input**: documentos de diseño en `specs/003-workflow-visibility/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/documents-api.md,
quickstart.md

**Tests**: incluidos. La constitución (CAL-07, CAL-08) exige specs junto al archivo y E2E de los
flujos críticos, y el plan los detalla en research R11. Patrón zoneless: _act →
`await fixture.whenStable()` → assert_.

**Organization**: tareas agrupadas por historia de usuario (US1–US5 de spec.md).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivo distinto, sin dependencias pendientes)
- **[Story]**: historia a la que pertenece (US1…US5)
- Rutas relativas a la raíz del repositorio

## Reglas que aplican a todas las tareas

- Textos de interfaz en español, tratando de usted, con `i18n="@@id"` o
  `` $localize`:@@id:Texto` `` y los IDs de la tabla siguiente. Oraciones con punto final; títulos,
  etiquetas, opciones y botones sin él (CAL-01, CAL-02).
- Colores, tamaños, espaciados y radios solo con tokens de `src/styles/_tokens.scss`; media
  queries con `bp.*`; iconos con `icon.size(Npx)` (UI-01, UI-03, UI-09).
- La interfaz NO filtra, oculta ni deduce visibilidad de documentos, ni compara roles para el
  filtro: todo eso lo decide el servidor (FR-011).
- Los mensajes del backend (403, 400) NO se muestran: los textos son del cliente (CAL-02, R9, R10).
- Decisiones de diseño validadas (spec, Clarifications 2026-11-29, y confirmación del usuario del
  plan): título "Acceso denegado", opción "Todos los estados" con icono `rule`, iconos
  `edit_note` / `hourglass_empty` / `check_circle` / `inventory_2`, insignia de la ficha a la
  derecha del título y con salto de línea si no cabe.

### IDs de i18n

| ID | Texto (es) | Texto (en) |
|----|------------|------------|
| `@@workflow.status.notRequired` | Sin aprobación | No approval |
| `@@workflow.status.draft` | Borrador | Draft |
| `@@workflow.status.inReview` | En revisión | In review |
| `@@workflow.status.approved` | Aprobado | Approved |
| `@@workflow.status.archived` | Archivado | Archived |
| `@@document.field.workflowStatus` | Estado del flujo | Workflow status |
| `@@documents.filters.allWorkflowStatuses` | Todos los estados | All statuses |
| `@@documents.detail.forbidden.title` | Acceso denegado | Access denied |
| `@@documents.access.forbidden` | No tiene permisos para acceder a este documento. | You do not have permission to access this document. |
| `@@documents.detail.backToDocuments` | Volver a documentos | Back to documents |

---

## Phase 1: Setup

**Purpose**: comprobar lo que el plan dejó pendiente

- [X] T001 Comprobar en la fuente de Material Icons que carga la app (`src/index.html` / `src/styles.scss`) que existen los glifos `edit_note`, `hourglass_empty`, `check_circle`, `inventory_2`, `rule` y `lock` (research R2/R7/R9); si alguno falta en esa fuente, anotar aquí el sustituto más cercano antes de T004. **Resultado:** la app carga la fuente completa de Google Fonts (`Material+Icons`, `src/index.html`), que incluye los seis glifos; sin sustitutos

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: tipos y modelos que usan todas las historias

**⚠️ CRITICAL**: ninguna historia empieza antes de terminar esta fase

- [X] T002 Crear `src/app/core/models/workflow-status.model.ts` según data-model.md: `export type WorkflowStatus = 'NOT_REQUIRED' | 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED'`; `WORKFLOW_STATUSES: readonly WorkflowStatus[]` en ese orden exacto; `WORKFLOW_STATUS_LABELS: Record<WorkflowStatus, string>` con `$localize` e IDs `@@workflow.status.*` de la tabla; `export type BadgedWorkflowStatus = Exclude<WorkflowStatus, 'NOT_REQUIRED'>`; `WORKFLOW_STATUS_ICONS: Record<BadgedWorkflowStatus, string>` = `{ DRAFT: 'edit_note', IN_REVIEW: 'hourglass_empty', APPROVED: 'check_circle', ARCHIVED: 'inventory_2' }`; `isWorkflowStatus(value: unknown): value is WorkflowStatus` y `hasWorkflowBadge(value: unknown): value is BadgedWorkflowStatus` (true solo para DRAFT, IN_REVIEW, APPROVED, ARCHIVED). Seguir el estilo de `src/app/core/models/sensitivity-level.model.ts`
- [X] T003 [P] Crear `src/app/core/models/workflow-status.model.spec.ts`: orden de `WORKFLOW_STATUSES`; `isWorkflowStatus` acepta los cinco y rechaza `'FOO'`, `null`, `undefined`, `3`, `'draft'`; `hasWorkflowBadge` es `false` para `'NOT_REQUIRED'` y valores desconocidos; hay etiqueta para los cinco estados e icono para los cuatro con insignia
- [X] T004 Añadir los campos a los modelos (data-model.md, "Modelos existentes que cambian"): `workflowStatus: WorkflowStatus` en `Document` (`src/app/core/models/document.model.ts`) y en `DocumentDetailResponse` (`src/app/core/models/document-detail.model.ts`); `workflowStatus?: WorkflowStatus` en `DocumentListParams` y `workflowStatus: string | null` en `ActiveFiltersDto` (`src/app/core/models/document-list.model.ts`); `workflowStatuses?: string[]` en `FilterOptionsResponse` (`src/app/core/models/filter-options.model.ts`, opcional: sin él el filtro no se muestra, FR-007). Corregir los objetos de prueba que dejen de compilar (buscar con `grep -rn "sensitivityLevel:" src/app --include=*.spec.ts`) añadiendo `workflowStatus: 'NOT_REQUIRED'`
- [X] T005 [P] Actualizar el simulador E2E en `e2e/support/fixtures.ts`: `workflowStatus: 'NOT_REQUIRED'` en cada elemento de `DOCUMENTS` (lo hereda el detalle); `workflowStatuses: ['NOT_REQUIRED', 'DRAFT', 'IN_REVIEW', 'APPROVED', 'ARCHIVED']` en `/documents/filter-options`; en `GET /documents`, si llega `workflowStatus`, filtrar `found` por ese valor y devolver `activeFilters: { categoryId: null, categoryName: null, responsibleArea: null, dateFrom: null, dateTo: null, uploadedByName: null, workflowStatus }` (con `activeFilters: null` si no hay filtro, como hoy). Los tests que necesiten otro estado o un 403 en `/documents/{id}`, `/view` y `/download` usan `page.route` dentro del propio test, registrado después del simulador general (en Playwright gana la última ruta registrada), como el test de descarga con 500 de `e2e/documents.spec.ts`; documentarlo en un comentario del simulador

**Checkpoint**: compila (`npm run build` o `npx tsc -p tsconfig.app.json --noEmit`) y `npm run test:ci` en verde

---

## Phase 3: User Story 1 - Ver el estado del flujo en el listado y la búsqueda (Priority: P1) 🎯 MVP

**Goal**: cada documento con estado muestra su insignia junto al título (tabla) o como primer elemento de la fila de datos (tarjetas); Sin flujo, nada

**Independent Test**: con documentos en cada estado (API simulada), abrir el listado en tabla y en tarjetas y una búsqueda; cada uno muestra su insignia y los Sin flujo ninguna

### Tests for User Story 1

- [X] T006 [P] [US1] Crear `src/app/shared/workflow/workflow-status-badge.component.spec.ts`: no renderiza nada (`.workflow-badge` ausente) con `'NOT_REQUIRED'`, `null`, `undefined` y `'FOO'`; con cada uno de DRAFT, IN_REVIEW, APPROVED, ARCHIVED muestra la etiqueta de `WORKFLOW_STATUS_LABELS`, el icono de `WORKFLOW_STATUS_ICONS` con `aria-hidden="true"` y la clase `workflow-badge--<ESTADO>`; `size` por defecto `'md'` y clase `workflow-badge--sm` con `size="sm"`

### Implementation for User Story 1

- [X] T007 [US1] Crear `src/app/shared/workflow/workflow-status-badge.component.ts` (selector `app-workflow-status-badge`, OnPush, plantilla inline, `imports: [MatIconModule]`): `status = input.required<WorkflowStatus | null | undefined>()`, `size = input<'sm' | 'md'>('md')`; `@if` con `hasWorkflowBadge(status())` → `<span class="workflow-badge" [class]="...">` con `<mat-icon class="workflow-badge__icon" aria-hidden="true">` y el texto de la etiqueta (research R3). `styleUrl` al SCSS de T008
- [X] T008 [P] [US1] Crear `src/app/shared/workflow/workflow-status-badge.component.scss` copiando la forma y los tamaños `--md`/`--sm` de `src/app/shared/sensitivity/sensitivity-badge.component.scss` (`:host { display: inline-flex }`, píldora `--radius-pill`, `--text-xs`, `font-weight: 600`, iconos 12/11 px con `icon.size`) y los colores de research R4: `--DRAFT` `--color-neutral-light`/`--color-neutral-text`; `--IN_REVIEW` `--color-warning-light`/`--color-warning-text`; `--APPROVED` `--color-success-light`/`--color-success-text`; `--ARCHIVED` `--color-info-light`/`--color-info-text`
- [X] T009 [US1] En `src/app/features/documents/document-list/document-list.component.html`, tabla: añadir `<app-workflow-status-badge size="sm" [status]="doc.workflowStatus" />` dentro de `.cell-title__name-row`, entre el enlace del título y `<app-sensitivity-badge>`; tarjetas: añadirla como primer hijo de `.doc-card__meta`, antes de `<app-sensitivity-badge>` (FR-001/FR-002). Importar `WorkflowStatusBadgeComponent` en `document-list.component.ts`. Si la fila del título no deja hueco entre insignias, ajustar el `gap` con tokens en `document-list.component.scss`. **Resultado:** con dos insignias el título se quedaba sin ancho; las insignias van en `.cell-title__badges` y la fila pasa a dos líneas solo con insignia de estado (`:has(.workflow-badge)`), sin cambiar las filas Sin flujo
- [X] T010 [P] [US1] E2E en `e2e/documents.spec.ts`: "muestra la etiqueta de estado del flujo" — sobrescribir `/documents` para que un documento llegue en `IN_REVIEW` y otro en `NOT_REQUIRED`; comprobar que la fila del primero muestra "En revisión" y la del segundo no muestra ninguna etiqueta de estado

**Checkpoint**: US1 funcional y comprobable sola

---

## Phase 4: User Story 2 - Filtrar por "Estado del flujo" (Priority: P1)

**Goal**: campo "Estado del flujo" (segundo, tras Categoría) en el panel y la hoja móvil, parámetro `workflowStatus`, chip, contador y limpieza

**Independent Test**: filtrar por "En revisión" + una categoría (API simulada) y comprobar el parámetro, los resultados y el chip; quitar el chip conserva la categoría; sin `workflowStatuses` en las opciones, el campo no aparece

### Tests for User Story 2

- [X] T011 [P] [US2] Ampliar `src/app/core/services/api-services.spec.ts`: `DocumentsService.list` envía `workflowStatus=IN_REVIEW` cuando el parámetro está presente y no lo envía cuando es `undefined`
- [X] T012 [P] [US2] Ampliar `src/app/features/documents/document-list/document-filters.model.spec.ts`: `EMPTY_FILTERS.workflowStatus` es `null`; `countActiveFilters` y `hasAnyFilter` cuentan `workflowStatus: 'DRAFT'`
- [X] T013 [P] [US2] Crear `src/app/features/documents/document-list/components/document-filters-panel/document-filters-panel.component.spec.ts`: sin `workflowStatuses` (ausente o `[]`) no hay campo "Estado del flujo"; con `['ARCHIVED', 'NOT_REQUIRED', 'FOO', 'APPROVED']` las opciones son "Todos los estados", "Sin aprobación", "Aprobado", "Archivado" en ese orden (se descarta `FOO`); el campo es el segundo `.field` del grid; elegir "En revisión" emite `draftChange` con `workflowStatus: 'IN_REVIEW'` y "Todos los estados" con `null`; la variable `--filters-cols` vale 4, 5 o 6 según haya campo de estado y `canSeeUploadedBy`
- [X] T014 [P] [US2] E2E en `e2e/documents.spec.ts`: "filtra por estado del flujo" — abrir el panel, elegir "En revisión" en "Estado del flujo", aplicar; comprobar que la petición a `/documents` lleva `workflowStatus=IN_REVIEW`, que aparece el chip "Estado del flujo" con "En revisión" y que al quitar el chip la siguiente petición ya no lleva el parámetro

### Implementation for User Story 2

- [X] T015 [US2] En `src/app/core/services/documents.service.ts`, `list`: `httpParams = this.appendOptional(httpParams, 'workflowStatus', params.workflowStatus);` tras `categoryId`
- [X] T016 [US2] En `src/app/features/documents/document-list/document-filters.model.ts`: añadir `workflowStatus: WorkflowStatus | null` a `DocumentFilters` (tras `categoryId`) y `workflowStatus: null` a `EMPTY_FILTERS`
- [X] T017 [US2] En `src/app/features/documents/document-list/components/document-filters-panel/document-filters-panel.component.ts`: `workflowStatusOptions = computed(() => WORKFLOW_STATUSES.filter((s) => (this.options()?.workflowStatuses ?? []).includes(s)))`; `showWorkflowStatus = computed(() => this.workflowStatusOptions().length > 0)`; `gridColumns = computed(() => 4 + (this.showWorkflowStatus() ? 1 : 0) + (this.canSeeUploadedBy() ? 1 : 0))`; `workflowStatusLabels = WORKFLOW_STATUS_LABELS`; `onWorkflowStatusChange(value: WorkflowStatus | null)` que emite `draftChange` con `{ ...this.draft(), workflowStatus: value }` (data-model.md)
- [X] T018 [US2] En `document-filters-panel.component.html`: insertar tras el bloque "Categoría" un `@if (showWorkflowStatus())` con el mismo marcado que Categoría: etiqueta `<span class="field__label" id="filter-workflow-status-label" i18n="@@document.field.workflowStatus">Estado del flujo</span>`, `mat-select` con `aria-labelledby="filter-workflow-status-label"`, `matPrefix` icono `rule`, `[value]="draft().workflowStatus"`, `[disabled]="loadingOptions()"`, placeholder y primera opción `[value]="null"` "Todos los estados" (`@@documents.filters.allWorkflowStatuses`), y un `@for (status of workflowStatusOptions(); track status)` con `{{ workflowStatusLabels[status] }}`. Sustituir `[class.filters-panel__grid--with-uploader]` por `[style.--filters-cols]="gridColumns()"`
- [X] T019 [US2] En `document-filters-panel.component.scss`: `.filters-panel__grid { grid-template-columns: repeat(var(--filters-cols, 4), 1fr); }` y eliminar el modificador `--with-uploader` (también en `bp.md` y `bp.sm`, que siguen forzando `1fr 1fr` y `1fr`). Si con 6 columnas la captura de escritorio del ADMIN desborda a 1280 px, aplicar el respaldo de research R7 (dos filas de 3) sin cambiar el orden. **Resultado:** se aplicó desde 5 campos (con 5 los desplegables cortaban su texto) y con `minmax(0, 1fr)`; capturas manuales de ADMIN y EDITOR a 1280 px revisadas (research R7)
- [X] T020 [US2] En `src/app/features/documents/document-list/document-list.component.ts`: en `loadDocuments`, pasar `workflowStatus: filters.workflowStatus ?? undefined`; en `buildChips`, tras el chip de categoría, `if (filters.workflowStatus !== null) chips.push({ key: 'workflowStatus', label: $localize\`:@@document.field.workflowStatus:Estado del flujo\`, value: WORKFLOW_STATUS_LABELS[filters.workflowStatus] })` (research R8). Comprobar que `onRemoveChip`, `onClearAll`, `appliedFilterCount` y la hoja inferior (`DocumentFiltersBottomSheetComponent`, que reutiliza el panel) no necesitan cambios. El 400 por estado inválido (edge case) lo cubre el manejo de errores actual del listado, sin cambios

**Checkpoint**: US1 y US2 funcionan cada una por separado

---

## Phase 5: User Story 3 - Acceso directo a un documento no visible (Priority: P1)

**Goal**: 403 en la ficha o en la vista previa → pantalla de acceso denegado sin datos; 403 en la descarga → toast de permisos

**Independent Test**: con la API simulada respondiendo 403 a `/documents/{id}`, abrir la ficha y ver la pantalla de acceso denegado sin toast de conexión; con 403 en `/download`, descargar y ver el toast de permisos

### Tests for User Story 3

- [X] T021 [P] [US3] Ampliar `src/app/core/services/document-download.service.spec.ts`: con 403 (cuerpo `Blob` JSON con un mensaje del servidor), `notifications.error` recibe el título "No se pudo descargar el documento" y "No tiene permisos para acceder a este documento." (no el mensaje del servidor); 404 y error de red conservan su comportamiento
- [X] T022 [P] [US3] Crear `src/app/features/documents/document-detail/document-detail.component.spec.ts` (con `provideRouter`, `ActivatedRoute` con `id`, `DocumentsService` y `NotificationService` simulados, `AuthService` con un usuario): 403 en `getById` → se ve el estado con icono `lock`, "Acceso denegado", el mensaje de permisos y el botón "Volver a documentos" con enlace a `/documents`; no se llama a `notifications.httpError`/`error`; el título del page header es "Acceso denegado"; 403 en `getViewBlob` tras cargar metadatos (documento con `fileFormat: 'PNG'`, para que se pida la vista previa) → desaparecen los metadatos y los botones Editar y Descargar y aparece la misma pantalla; 404 → sigue "Documento no encontrado"
- [X] T023 [P] [US3] E2E en `e2e/documents.spec.ts`: "muestra acceso denegado al abrir un documento sin permiso" — sobrescribir `/documents/3` con 403 y cuerpo `{ message: 'No tiene permisos para acceder a este documento' }`, ir a `/documents/3` y comprobar el texto de permisos, el botón "Volver a documentos" y la ausencia de "Verifique su conexión"; y "avisa si la descarga se rechaza por permisos" — 403 en `/documents/1/download` y toast con el texto de permisos

### Implementation for User Story 3

- [X] T024 [US3] En `src/app/core/services/document-download.service.ts`, `error`: si `err.status === HttpStatusCode.Forbidden`, `this.notifications.error(DOWNLOAD_ERROR_TITLE, $localize\`:@@documents.access.forbidden:No tiene permisos para acceder a este documento.\`)` y `return`, sin leer el cuerpo; el resto sigue igual (research R10)
- [X] T025 [US3] En `src/app/features/documents/document-detail/document-detail.component.ts`: `ErrorKind` + `'forbidden'`; método privado `showForbidden()` que hace `revokeObjectUrl()`, `metadata.set(null)`, `loadingBlob.set(false)` y `errorKind.set('forbidden')`; en `fetchMetadata` y `fetchBlob`, antes del caso 404, `if (err.status === HttpStatusCode.Forbidden) { this.loadingMetadata.set(false); this.showForbidden(); return EMPTY; }` (sin toast); `headerTitle = computed(...)`: `metadata()?.title`, si no `errorKind() === 'forbidden'` → `$localize\`:@@documents.detail.forbidden.title:Acceso denegado\``, si no `loadingTitle` (data-model.md)
- [X] T026 [US3] En `src/app/features/documents/document-detail/document-detail.component.html`: `[title]="headerTitle()"` en `app-page-header`; tras el bloque `not-found`, `} @else if (errorKind() === 'forbidden') {` con `<app-empty-state variant="empty" icon="lock" title="Acceso denegado" i18n-title="@@documents.detail.forbidden.title" description="No tiene permisos para acceder a este documento." i18n-description="@@documents.access.forbidden">` y en `actions` `<app-button variant="secondary" link="/documents"><span i18n="@@documents.detail.backToDocuments">Volver a documentos</span></app-button>` (FR-008)

**Checkpoint**: US3 funciona sola; US1 y US2 siguen pasando

---

## Phase 6: User Story 4 - Estado del documento en su ficha (Priority: P2)

**Goal**: insignia en la cabecera de la ficha, a la derecha del título

**Independent Test**: abrir la ficha de un documento Aprobado (insignia "Aprobado") y de uno Sin flujo (sin insignia)

### Tests for User Story 4

- [X] T027 [P] [US4] Ampliar `src/app/features/documents/document-detail/document-detail.component.spec.ts` (creado en T022): con `workflowStatus: 'APPROVED'` la cabecera contiene `app-workflow-status-badge` con "Aprobado"; con `'NOT_REQUIRED'` no hay insignia de estado; no aparecen secciones "Visto bueno" ni "Historial del flujo"
- [X] T028 [P] [US4] Crear `src/app/shared/components/page-header/page-header.component.spec.ts`: el contenido con atributo `titleAddon` se proyecta junto al `h1`; sin él, el marcado de la cabecera no cambia

### Implementation for User Story 4

- [X] T029 [US4] En `src/app/shared/components/page-header/page-header.component.ts`: envolver el `h1` en `<div class="page-header__title-row">` con el `h1` y `<ng-content select="[titleAddon]" />` (research R5); en `page-header.component.scss`, `.page-header__title-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }` sin alterar márgenes ni tamaño del título actual
- [X] T030 [US4] En `src/app/features/documents/document-detail/document-detail.component.html`: dentro de `app-page-header`, `<app-workflow-status-badge titleAddon [status]="metadata()?.workflowStatus" />` (tamaño `md`); importar `WorkflowStatusBadgeComponent` en `document-detail.component.ts`

**Checkpoint**: US1–US4 funcionan

---

## Phase 7: User Story 5 - Sin documentos en flujo, la interfaz no cambia (Priority: P1)

**Goal**: regresión cero con todo Sin flujo

**Independent Test**: suite E2E y capturas con los fixtures en `NOT_REQUIRED`

- [X] T031 [US5] Ejecutar `npm run e2e` (Windows): las capturas existentes NO deben cambiar (panel cerrado y todos los documentos `NOT_REQUIRED`). Si alguna cambia, revisar la diferencia; solo regenerar con `npm run e2e -- --update-snapshots` si el cambio es intencionado (por ejemplo, una captura con el panel abierto que ahora tiene el campo nuevo) y anotar aquí cuáles. **Resultado:** las 12 capturas (escritorio y móvil) pasan sin cambios; no se regeneró ninguna
- [X] T032 [US5] Comprobar que `src/app/features/dashboard/` no requiere cambios (ningún componente usa `Document` ni `workflowStatus`) y que `npm run test:ci` sigue con los umbrales de `vitest-base.config.ts` sin bajarlos

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T033 Ejecutar `npm run extract-i18n` y añadir a `src/locale/messages.en.xlf` las traducciones de la tabla de IDs (columna "en"); comprobar que el build en inglés no avisa de textos sin traducir
- [X] T034 [P] Añadir la entrada de la HU-42 a `CHANGELOG.md` (en español, en la sección sin publicar, con el formato de las entradas de HU-31 y HU-32): insignia de estado del flujo en listado, búsqueda y ficha; filtro "Estado del flujo"; pantalla de acceso denegado y aviso de descarga sin permiso
- [X] T035 Ejecutar `npm run lint`, `npm run check:styles`, `npm run format:check`, `npm run test:ci`, `npm run build` y `npm run e2e:ci`; corregir lo que falle
- [X] T036 Validación manual según `specs/003-workflow-visibility/quickstart.md` (escenarios 1–11) contra el backend `feature/hu-42`, incluido `npm run start:en`. **Resultado:** validado por el usuario el 2026-11-29, sin incidencias

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias
- **Foundational (Phase 2)**: tras Setup; bloquea todas las historias (T002 antes de T004; T003 y T005 en paralelo tras T002)
- **US1 (Phase 3)**: tras Foundational
- **US2 (Phase 4)**: tras Foundational; independiente de US1 (solo comparten `document-list.component.*`: T009 y T020 tocan archivos distintos, `.html` y `.ts`)
- **US3 (Phase 5)**: tras Foundational; independiente de US1 y US2
- **US4 (Phase 6)**: necesita el componente de insignia de US1 (T007/T008) y el spec de la ficha de US3 (T022)
- **US5 (Phase 7)**: tras todas las historias que se vayan a entregar
- **Polish (Phase 8)**: al final

### Within Each User Story

- Los tests se escriben primero y deben fallar antes de implementar
- Modelo → servicio → componente → plantilla

### Parallel Opportunities

- T003 y T005 (Foundational)
- T006, T008, T010 dentro de US1
- T011, T012, T013, T014 dentro de US2
- T021, T022, T023 dentro de US3
- T027, T028 dentro de US4
- US1, US2 y US3 completas entre sí, por personas distintas, tras la fase 2

---

## Parallel Example: User Story 2

```bash
# Tests de US2 a la vez (archivos distintos):
Task: "T011 Ampliar api-services.spec.ts con el parámetro workflowStatus"
Task: "T012 Ampliar document-filters.model.spec.ts con workflowStatus"
Task: "T013 Crear document-filters-panel.component.spec.ts"
Task: "T014 E2E de filtro por estado en e2e/documents.spec.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Fases 1 y 2
2. Fase 3 (US1): la insignia en el listado
3. **Parar y validar**: con todo Sin flujo no cambia nada; con estados simulados se ven las insignias

### Incremental Delivery

1. US1 → insignias
2. US2 → filtro (lo que necesita el aprobador hasta la bandeja de HU-36)
3. US3 → acceso denegado
4. US4 → insignia en la ficha
5. US5 + Polish → regresión, i18n, CHANGELOG y validación manual

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- No hacer commit ni push sin que el usuario lo pida
- No bajar umbrales de cobertura ni subir presupuestos de `angular.json`
