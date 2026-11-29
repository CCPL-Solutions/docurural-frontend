# Research: Visibilidad de documentos según el estado del flujo (HU-42)

Decisiones técnicas de la fase 0. Las decisiones de producto y de diseño ya están validadas en las
Clarifications de la spec (sesión 2026-11-29); aquí solo se resuelve cómo llevarlas al código.

## R1 — Modelo del estado del flujo en `core/models/`

- **Decision**: nuevo `core/models/workflow-status.model.ts` con el tipo
  `WorkflowStatus = 'NOT_REQUIRED' | 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED'`, la lista
  ordenada `WORKFLOW_STATUSES`, las etiquetas traducidas `WORKFLOW_STATUS_LABELS`, los iconos
  `WORKFLOW_STATUS_ICONS` (solo de los cuatro estados con etiqueta) y la guarda
  `isWorkflowStatus(value: unknown)`.
- **Rationale**: lo usan `DocumentsService` (parámetro), los modelos de listado, opciones y detalle,
  el panel de filtros, los chips y la insignia; es transversal (ARQ-01). Sigue el patrón de
  `sensitivity-level.model.ts`.
- **Alternatives considered**: un `enum` de TypeScript (la constitución pide uniones con `type`,
  CAL-14); etiquetas dentro del componente de la insignia (las necesitan también el filtro y los
  chips).

## R2 — Etiquetas e iconos

- **Decision**: etiquetas `@@workflow.status.{notRequired|draft|inReview|approved|archived}`:
  "Sin aprobación", "Borrador", "En revisión", "Aprobado", "Archivado" (inglés: "No approval",
  "Draft", "In review", "Approved", "Archived"). Iconos de Material Icons: `edit_note` (lápiz),
  `hourglass_empty` (reloj de arena), `check_circle` (check) e `inventory_2` (caja de archivo).
- **Rationale**: textos y metáforas validados en las Clarifications; los iconos existen en la fuente
  de Material Icons que ya carga la app, sin activos nuevos.
- **Alternatives considered**: `rate_review` para En revisión (menos legible a 11 px), `archive`
  (bandeja, no caja).

## R3 — Componente de la insignia

- **Decision**: `app-workflow-status-badge` en `shared/workflow/workflow-status-badge.component.ts`
  (plantilla inline, OnPush), con `status = input.required<WorkflowStatus | null | undefined>()` y
  `size = input<'sm' | 'md'>('md')`. No renderiza nada si el estado es `NOT_REQUIRED`, nulo,
  ausente o desconocido (edge case de la spec). Icono con `aria-hidden` y el nombre del estado
  como texto visible: el lector de pantalla lo lee como texto (FR-002, US1-4).
- **Rationale**: misma forma y tamaños que `app-sensitivity-badge` (FR-003) para que la tabla, la
  tarjeta y la ficha sean coherentes; queda en `shared/` porque la reutilizarán HU-36 y HU-41 y
  porque `shared/sensitivity/` es el precedente para insignias de dominio sin lógica de negocio.
- **Alternatives considered**: reutilizar `app-badge` (sin icono y con variantes que no casan con la
  convención de colores); extender `app-sensitivity-badge` (mezcla dos conceptos).

## R4 — Colores con tokens existentes

- **Decision**: Borrador → `--color-neutral-light` / `--color-neutral-text`; En revisión →
  `--color-warning-light` / `--color-warning-text`; Aprobado → `--color-success-light` /
  `--color-success-text`; Archivado → `--color-info-light` / `--color-info-text`. Sin tokens nuevos.
- **Rationale**: cumple UI-01/UI-02 y la convención gris/amarillo/verde/azul de HU-41. Los pares
  fondo/texto ya se usan en alertas y badges con contraste AA.
- **Riesgo aceptado**: RESTRICTED también usa la paleta *warning*. Solo el ADMIN ve ambos a la vez;
  el icono y el texto los distinguen (el color no es el único medio, FR-002).

## R5 — Ubicación en la ficha

- **Decision**: `app-page-header` gana un slot opcional `<ng-content select="[titleAddon]" />` a la
  derecha del título (en la misma fila, con salto de línea si no cabe). La ficha proyecta ahí la
  insignia en tamaño `md`.
- **Rationale**: la Clarification Q2 fija "la cabecera de la ficha"; el título es un `input()` de
  texto, así que hace falta un punto de proyección. El slot es aditivo: las demás páginas no lo usan
  y no cambian.
- **Alternatives considered**: una fila "Estado del flujo" en la lista de metadatos (no es la
  cabecera); pasar el estado como input del page header (le metería dominio a un componente
  genérico).

## R6 — Filtro: datos y orden

- **Decision**: `DocumentFilters` gana `workflowStatus: WorkflowStatus | null` (y `EMPTY_FILTERS`
  su `null`). `DocumentListParams` gana `workflowStatus?`, que `DocumentsService.list` envía con el
  `appendOptional` existente. `FilterOptionsResponse` gana `workflowStatuses?: string[]`
  (opcional: servidor anterior, FR-007). El panel muestra las opciones filtradas con
  `isWorkflowStatus` y ordenadas por `WORKFLOW_STATUSES` (FR-004), con independencia del orden del
  servidor.
- **Rationale**: `countActiveFilters`, `hasAnyFilter`, `onRemoveChip` y `onClearAll` ya son
  genéricos sobre `DocumentFilters`: el contador, la eliminación individual y "Limpiar filtros"
  (FR-006) salen gratis.
- **Alternatives considered**: selección múltiple (el backend acepta un solo valor).

## R7 — Filtro: maquetación del panel

- **Decision**: el campo va segundo, tras Categoría (Clarification Q3), como `mat-select` igual al de
  categoría (con opción "Todos los estados" y prefijo de icono `rule`). Se muestra solo si hay
  opciones. El número de columnas del grid de escritorio pasa a calcularse: 4 + estado + subido por
  (4, 5 o 6), con la variable CSS `--filters-cols` enlazada desde un `computed()` y
  `grid-template-columns: repeat(var(--filters-cols), 1fr)`; `bp.md` y `bp.sm` siguen forzando 2 y
  1 columnas. La hoja inferior móvil reutiliza el mismo panel, así que hereda el campo y el orden.
- **Rationale**: evita multiplicar modificadores de clase (`--with-uploader`, `--with-status`, …) y
  conserva exactamente el grid actual cuando el campo no aparece (SC-004).
- **Riesgo**: 6 campos a 1280 px con menú lateral quedan estrechos (el ADMIN). Se valida con la
  captura E2E de escritorio; si no cabe, a partir de 6 campos se pasa a dos filas de 3 (decisión de
  implementación, sin cambiar el orden).
- **Resultado de la implementación**: a 1280 px, 6 campos desbordan el panel y con 5 (EDITOR y
  READER) los desplegables cortan su texto ("Todas las…"). Desde 5 campos el grid pasa a dos filas
  de 3, con `repeat(var(--filters-cols), minmax(0, 1fr))`; con 4 (servidor sin estados) sigue en
  una fila. En la tabla del listado, con dos insignias el título se quedaba sin ancho: las
  insignias se agrupan (`.cell-title__badges`) y la fila del título pasa a dos líneas solo si hay
  insignia de estado (`:has(.workflow-badge)`), así las filas Sin flujo no cambian (SC-004).

## R8 — Chip de filtro activo

- **Decision**: `buildChips` añade, tras Categoría, `{ key: 'workflowStatus', label: "Estado del
  flujo", value: WORKFLOW_STATUS_LABELS[estado] }`. La etiqueta sale del cliente, no de
  `activeFilters.workflowStatus` (que solo trae el código).
- **Rationale**: FR-006 y FR-010 (texto traducido). El orden de chips sigue el del panel.

## R9 — Acceso denegado en la ficha

- **Decision**: `ErrorKind` gana `'forbidden'`. En `fetchMetadata` y en `fetchBlob`, un
  `HttpStatusCode.Forbidden` hace `metadata.set(null)`, revoca el object URL si existe,
  `errorKind.set('forbidden')` y **no** muestra toast. La plantilla añade, justo después de
  `not-found`, un `app-empty-state` con icono `lock`, título "Acceso denegado", descripción
  "No tiene permisos para acceder a este documento." y botón "Volver a documentos"
  (`<app-button link="/documents">`). El título del page header pasa a "Acceso denegado" en vez de
  "Cargando documento…".
- **Rationale**: Clarifications Q1 y Q4. Al vaciar `metadata`, desaparecen los datos ya cargados y
  los botones Editar y Descargar (dependen de `metadata()`). Los textos son del cliente: el mensaje
  del servidor solo está en español (FR-010). Sin toast porque la pantalla ya lo dice (API-04 pide
  toast + estado vacío para errores de carga; un 403 no es un error de carga sino un estado de
  negocio, igual que el 404 actual, que tampoco lanza toast).
- **Alternatives considered**: leer el mensaje del servidor con `toApiError` (no traducido).

## R10 — Descarga rechazada

- **Decision**: `DocumentDownloadService` trata `HttpStatusCode.Forbidden` con
  `notifications.error(DOWNLOAD_ERROR_TITLE, "No tiene permisos para acceder a este documento.")`,
  sin leer el cuerpo; el resto de casos sigue igual. Sirve para la ficha, el listado y el dashboard.
- **Rationale**: Clarification Q4 y API-05 (única vía de descarga). El cuerpo es un `Blob` en
  español; el texto del cliente es el traducido.
- **Texto compartido**: el mensaje usa un único ID, `@@documents.access.forbidden`, en el servicio
  (`$localize`) y en la plantilla de la ficha (`i18n-description`), con el mismo texto; Angular
  admite reutilizar un ID con texto idéntico y la extracción genera una sola unidad.
- **Alternatives considered**: una constante compartida (no hay un sitio natural común a
  `core/services` y a una plantilla; el ID único ya evita la duplicación de traducciones).

## R11 — Tests

- **Decision**:
  - Unitarios nuevos: `workflow-status.model.spec.ts` (guarda, orden, etiquetas),
    `workflow-status-badge.component.spec.ts` (estados con y sin insignia, texto e icono, tamaños),
    `document-filters-panel.component.spec.ts` (campo oculto sin opciones, orden, segundo puesto,
    columnas, emisión de `draftChange`).
  - Unitarios ampliados: `api-services.spec.ts` (parámetro `workflowStatus`),
    `document-download.service.spec.ts` (403), `document-filters.model.spec.ts` (contador con el
    estado). Nuevo `document-detail.component.spec.ts` acotado a los estados `forbidden` (metadatos
    y vista previa) y a la insignia de la cabecera.
  - E2E (`e2e/documents.spec.ts`): filtrar por "En revisión" (comprueba el parámetro enviado, el chip
    y quitarlo), acceso directo con 403 y descarga con 403. El simulador de `fixtures.ts` gana
    `workflowStatus: 'NOT_REQUIRED'` en todos los documentos, `workflowStatuses` en
    `filter-options` y respeta `workflowStatus` en el listado.
  - Capturas: con todos los documentos Sin flujo no cambian (SC-004); si alguna cambia, se revisa
    antes de regenerar.
- **Rationale**: CAL-07/08 y la cobertura en trinquete de `vitest-base.config.ts`.
