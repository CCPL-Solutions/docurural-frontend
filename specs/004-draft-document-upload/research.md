# Research: Carga de documento en estado Borrador (HU-33)

No quedaron incógnitas en el Technical Context. Las decisiones visuales se validaron en las
Clarifications de la spec (2026-12-02); aquí se registran las decisiones técnicas que las
concretan.

## R1. De dónde sale "la categoría requiere aprobación"

- **Decision**: usar `Category.requiresApproval` de las categorías que ya cargan los dos diálogos
  con `injectActiveCategories()` (`GET /api/categories`, permitido a ADMIN y EDITOR). Un
  `computed()` `approvalRequired` sobre `selectedCategory()` decide si se muestra el banner.
- **Rationale**: el dato ya llega (HU-31) y el selector ya expone la categoría elegida
  (`selectedCategory`), que también usa la sensibilidad. Sin peticiones nuevas.
- **Alternatives considered**: consultar `GET /api/categories/{id}` al elegir la categoría (petición
  extra sin valor); deducirlo en el servidor tras guardar (el aviso llegaría tarde).

## R2. Componente del banner

- **Decision**: componente presentacional nuevo `app-approval-required-banner` en
  `shared/workflow/` (junto a `app-workflow-status-badge`), sin inputs, plantilla inline. Mismo
  aspecto que `app-sensitivity-inherited-banner` (fondo `--color-primary-light`, borde
  `--color-primary-border`, icono `info`, `--radius-md`) y el mismo tamaño de texto
  (`--text-sm`).
- **Rationale**: se usa en dos diálogos de `documents`; un único componente evita duplicar texto,
  estilos e ID de i18n. El plan proponía `--text-base` por UI-08, pero junto al banner de
  sensibilidad (`--text-sm`) la diferencia se notaba; el usuario decidió el 2026-12-02 igualarlos
  en 14 px. Es una excepción a UI-08 registrada en el plan (Complexity Tracking). Se ubica en
  `shared/workflow/` como los banners de sensibilidad en `shared/sensitivity/`.
- **Accesibilidad**: el texto es contenido normal del formulario (no `role="alert"`): aparece por
  una acción del propio usuario y se lee al recorrer el formulario; el icono lleva
  `aria-hidden="true"`.
- **Alternatives considered**: `<app-alert variant="info">` (es para errores en diálogos y usa
  `role="alert"`, que interrumpiría al lector de pantalla en cada cambio de categoría); reutilizar
  el banner de sensibilidad con otro texto (mezcla dominios).

## R3. Ubicación en los formularios

- **Decision**: en ambos diálogos, inmediatamente después del `<div class="field-row">` de
  Categoría / Área responsable, dentro de `@if (approvalRequired())`, a todo el ancho del
  formulario.
- **Rationale**: Clarification Q1. Al ir fuera de la fila de dos columnas ocupa todo el ancho en
  escritorio y en móvil sin estilos responsive nuevos.

## R4. Confirmación de la carga individual

- **Decision**: en `handleSuccess`, si `res.workflowStatus === 'DRAFT'`, toast con IDs nuevos
  `documents.upload.toast.draftTitle` ("Documento cargado como borrador") y
  `documents.upload.toast.draftDescription` ("“${title}” quedó como borrador. Envíelo a revisión
  cuando esté listo."); en otro caso (incluido `undefined`), los textos actuales.
- **Rationale**: Clarification Q2; el estado lo decide el servidor (FR-006), así que se usa la
  respuesta y no `approvalRequired()` (US2-3). No se muestra `res.message` porque los mensajes del
  backend no se traducen (CAL-02).
- **Alternatives considered**: usar el aviso del formulario para decidir el toast (falla si la
  categoría cambia entre la apertura y el guardado).

## R5. Resultado de la carga múltiple

- **Decision**:
  - `BatchFileItem` gana `workflowStatus: WorkflowStatus | null`, copiado de cada resultado en
    `applyResults` (`?? null`).
  - Fila: en `@case ('success')`, si `file.workflowStatus === 'DRAFT'` se muestra el icono
    `check_circle` y el texto nuevo `documents.batch.status.draft` ("Borrador"); si no,
    "Cargado". Misma clase de color de éxito.
  - `summary` gana `allDraft`: `success > 0` y todos los archivos con éxito tienen
    `workflowStatus === 'DRAFT'`.
  - Si `allDraft`, la tarjeta usa las variantes nuevas `documents.batch.summary.allOkDraft` y
    `documents.batch.summary.partialDraft`, y el toast, `documents.batch.toast.draftDescription`;
    el título del toast ("Carga finalizada") no cambia. En otro caso, los textos actuales.
- **Rationale**: Clarification Q3; el criterio "todos los exitosos" cubre el lote mixto (US3-4)
  sin textos adicionales.
- **Alternatives considered**: decidir por la categoría del formulario (no cubre el lote mixto).

## R6. Plurales

- **Decision**: las variantes de la plantilla usan ICU `plural` sobre `summary().total`
  ("1 de 1 archivo cargado como borrador." / "n de m archivos cargados como borrador.") y conservan
  la ICU de fallidos de la variante parcial actual. En TypeScript (`$localize` no admite ICU), el
  toast elige entre dos IDs (`draftDescription.one` / `draftDescription.other`) según el total,
  con una condición en el código, no en un binding.
- **Rationale**: FR-008 y CAL-02 (recuentos con plural, sin texto en ternarios de bindings).
- **Alternatives considered**: repetir el patrón actual sin plural ("1 de 1 archivos"),
  gramaticalmente incorrecto.

## R7. Modelos

- **Decision**: `UploadDocumentResponse.workflowStatus?: WorkflowStatus` y
  `BatchUploadItemResult.workflowStatus?: WorkflowStatus | null`, opcionales para tolerar un
  servidor anterior a HU-33 (edge case "respuesta sin estado").
- **Rationale**: CAL-14 (interfaces); tipo `WorkflowStatus` ya existente en `core/models/`.

## R8. Pruebas

- **Decision**:
  - Unitarias nuevas: `approval-required-banner.component.spec.ts`;
    `upload-document-dialog.component.spec.ts` (banner según categoría, toast según
    `workflowStatus`, sin cambio en `FormData`); `upload-documents-batch-dialog.component.spec.ts`
    (fila "Borrador", resumen y toast en lote todo-borrador, mixto y sin flujo).
  - E2E (`e2e/documents.spec.ts`): en el diálogo de subida, elegir "Actas"
    (`requiresApproval: true` en los fixtures) muestra el aviso y elegir "Matrículas" lo oculta.
- **Rationale**: CAL-07/08; los diálogos no tenían specs y la lógica nueva es pequeña y aislable
  con `DocumentsService` y `CategoriesService` simulados.
- **Alternatives considered**: E2E de la carga completa (exige simular `POST` multipart en
  `fixtures.ts`; la confirmación ya queda cubierta en los unitarios).
