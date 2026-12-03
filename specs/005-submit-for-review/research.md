# Research: Envío de documento a revisión (HU-35)

Fase 0 del plan. No quedaron `NEEDS CLARIFICATION` en el contexto técnico; aquí se fijan las
decisiones de diseño que el plan y las tareas dan por hechas.

## R1. Regla de visibilidad de la acción

- **Decision**: nueva función `canSubmitForReview(role, currentUserId, uploadedById, workflowStatus)`
  en `core/auth/permissions.ts`: `workflowStatus === 'DRAFT' && canEditDocument(...)`.
- **Rationale**: la regla del servidor (ADMIN, o EDITOR autor) coincide exactamente con la de
  edición de HU-13, que ya compara ids (RUT-02, RUT-03). Un READER nunca pasa `canEditDocument`.
  Una sola función la usan la ficha, la fila de escritorio y la tarjeta móvil.
- **Alternatives considered**: reutilizar `canEditDocument` y comprobar el estado en cada plantilla
  (duplica la regla en tres sitios); pedir al servidor un indicador `canSubmit` por documento (no
  existe en el contrato del backend).

## R2. Un único diálogo compartido por la ficha y el listado

- **Decision**: `SubmitForReviewDialogComponent` en
  `features/documents/dialogs/submit-for-review-dialog/`, con `SubmitForReviewDialogData` y
  `SubmitForReviewDialogResult` declarados en el mismo archivo (ARQ-03). Tamaño `DIALOG_MD`, el de
  eliminar documento (UI-07). Plantilla sobre `_confirmation-dialog.scss` (UI-06), con el esqueleto
  del diálogo de eliminar (clarificación 2026-12-03).
- **Rationale**: ficha y listado pertenecen a la misma feature; `dialogs/` es la carpeta compartida
  dentro de `documents`. El diálogo hace la petición, como el de eliminar, para gestionar en un solo
  sitio el progreso, los errores y la nota.
- **Datos**: la ficha tiene `DocumentDetailResponse` y el listado `Document`; el diálogo recibe un
  objeto mínimo propio (`id`, `title`, `fileFormat`, `fileSizeBytes`, `uploadedByName`) que cada
  vista construye. Evita que el diálogo conozca los dos modelos.
- **Alternatives considered**: el host hace la petición y el diálogo solo confirma (pierde el
  progreso y el error dentro del diálogo y obliga a reabrirlo para reintentar); un diálogo genérico
  de confirmación (prohibido por UI-06).

## R3. Campo de nota

- **Decision**: `textarea` suelto enlazado con `(input)` y un signal `note` (FRM-05), con `maxlength`
  y contador `{{ len }}/{{ max }}` como el campo Descripción del formulario de edición. Constante
  `MAX_SUBMIT_NOTE_LENGTH = 500` en `core/models/submit-document.model.ts` (FRM-02). El botón
  confirmar se deshabilita si la nota recortada supera el máximo (defensa si `maxlength` no aplica).
  Se envía `note: trimmed` o `note: null` si queda vacía (FR-003).
- **Rationale**: un único campo opcional no justifica un Reactive Form; FRM-05 lo prescribe así.
- **Alternatives considered**: `FormControl` con `Validators.maxLength` (más código sin ganancia;
  `<app-field-error>` no aporta con un único límite que `maxlength` ya impide).

## R4. Resultado del diálogo y avisos

- **Decision**: el diálogo muestra los toasts y cierra con un resultado que solo dice qué hacer a la
  vista:
  - `{ kind: 'submitted', response }` → toast de éxito "Documento enviado a revisión" con
    descripción "“[título]” quedó en revisión.".
  - `{ kind: 'conflict' }` (HTTP 409) → toast de error "No se pudo enviar a revisión" con
    descripción "El documento ya no está en borrador. La pantalla se actualizó con su estado
    actual." y la vista recarga.
  - `undefined` → cancelado, sin cambios.
- **Rationale**: misma convención que el diálogo de carga (toasts dentro del diálogo, HU-33); evita
  repetir los textos en la ficha y el listado. La clarificación pide recargar automáticamente ante
  el conflicto; por eso el texto del aviso dice que la pantalla ya se actualizó en lugar de pedir
  "Actualice la pantalla" (frase de la HU pensada para una interfaz sin recarga). Se ajusta FR-008.
- **Textos propios**: los textos son de la interfaz (CAL-02 no traduce mensajes del backend, y el
  backend solo los tiene en español); el `message` del servidor no se muestra.
- **Alternatives considered**: mostrar el mensaje del servidor con `httpError` (sin traducción al
  inglés); toasts en cada host (duplicación).

## R5. Errores dentro del diálogo

- **Decision**: igual que el diálogo de eliminar, con `<app-alert>` en el diálogo (API-04) y textos
  propios por código:
  - 403 → "No tiene permisos para enviar este documento." y se bloquea la acción.
  - 404 → "El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla."
    y se bloquea la acción.
  - 400 u otro (red, 5xx) → "No fue posible enviar el documento a revisión. Intente nuevamente."; la
    acción sigue disponible y la nota se conserva (FR-009).
  - 401: lo gestiona el interceptor (API-02); el diálogo solo restablece el estado.
  - Mientras la petición está en curso: `loading`, `disableClose = true` y botón con `[loading]`
    (FR-004, SC-003).
- **Rationale**: patrón ya aprobado en la misma feature; los dos 403 del backend (sin acceso o no es
  el autor) se presentan igual al usuario.
- **Alternatives considered**: cerrar y recargar también ante 403/404 (el usuario perdería el
  contexto del error sin leerlo).

## R6. Actualización de la ficha

- **Decision**: con `submitted`, la ficha actualiza el signal `metadata` con `workflowStatus` y
  `submittedAt` de la respuesta (FR-010), sin volver a pedir el archivo. Con `conflict`, recarga
  completa con `load$.next(id)` (cubre que el documento haya pasado a estar oculto o eliminado).
- **Rationale**: recargar los metadatos haría parpadear el visor (se vuelve a pedir el blob); la
  respuesta del envío ya trae todo lo que cambia.
- **Alternatives considered**: `load$.next` siempre (petición y parpadeo innecesarios).

## R7. Acción en la cabecera de la ficha

- **Decision**: computed `canSubmit`; si es `true`, botón `<app-button variant="primary">` con
  `<mat-icon>send</mat-icon>` y texto "Enviar a revisión" después de Descargar, que pasa a
  `variant="secondary"` (`[variant]` enlazado a un computed). Nuevo dato en el panel de metadatos
  "Enviado a revisión" con `submittedAt | date: dateTimeFormat`, después de "Fecha de carga", solo si
  `workflowStatus === 'IN_REVIEW' && submittedAt` (FR-006).
- **Rationale**: clarificación 2026-12-03; el panel de metadatos ya presenta las fechas así.

## R8. Acción en el listado

- **Decision**:
  - Escritorio: `DocumentRowActionsComponent` gana el output `sendToReview` (CMP-03 prohíbe
    `submit`) y un `<app-icon-button>` con icono `send`, tooltip "Enviar a revisión" y `ariaLabel`
    "Enviar a revisión: [título]", después de Descargar.
  - Móvil: un `<app-icon-button>` igual en `.doc-card__actions`, después de Descargar (la
    clarificación pide icono en la tarjeta, no una opción del menú "Más opciones").
  - `DocumentListComponent.onSendToReview(doc)` abre el diálogo; tras `submitted` o `conflict`,
    recarga conservando página, búsqueda y filtros (FR-007). Si hay un filtro de estado distinto de
    En revisión (p. ej. Borrador), el documento sale del resultado: se aplica la misma corrección de
    página que tras eliminar (`reloadAfterDelete`, renombrado a `reloadAfterRemoval`).
- **Rationale**: reutiliza el flujo de recarga cancelable existente (EST-03).

## R9. Modelo y servicio

- **Decision**: `DocumentsService.submitForReview(id, body: SubmitDocumentRequest)` →
  `POST {apiBaseUrl}/documents/{id}/submit` (ARQ-06, API-07). Modelos `SubmitDocumentRequest` y
  `SubmitDocumentResponse` en `core/models/submit-document.model.ts` (como `update-document.model.ts`,
  porque los usa el servicio de `core`). `DocumentDetailResponse` gana `submittedAt?: string | null`
  (opcional por servidores anteriores, edge case de la spec).

## R10. Pruebas

- **Unitarias**: `permissions.spec` (`canSubmitForReview` por rol, autor, estado); spec nueva del
  diálogo (nota recortada/nula, límite, progreso, 409 → resultado `conflict`, 403/404 bloquean,
  error genérico conserva la nota); `document-row-actions.component.spec` (visibilidad y output);
  `document-detail.component.spec` (botón y variante de Descargar, dato "Enviado a revisión", parche
  tras éxito, recarga tras conflicto); `api-services.spec` (URL y cuerpo).
- **E2E** (`e2e/documents.spec.ts`, API simulada): borrador propio → enviar con nota desde el listado
  → toast y etiqueta En revisión; y el 409 recarga. Los fixtures de capturas siguen Sin flujo, así
  que `visual.spec.ts` no cambia.
