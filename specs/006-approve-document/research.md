# Research: Aprobación de documento — visto bueno digital (HU-37)

Fase 0 del plan. No quedaron `NEEDS CLARIFICATION` en el contexto técnico; aquí se fijan las
decisiones de diseño que el plan y las tareas dan por hechas.

## R1. Regla de visibilidad de la acción

- **Decision**: la ficha recibe del servidor `canApprove` (cambio previo del backend, clarificación
  2026-12-03). Nueva función `canApproveDocument(doc: Pick<DocumentDetailResponse, 'workflowStatus'
  | 'canApprove'>)` en `core/auth/permissions.ts`: `doc.workflowStatus === 'IN_REVIEW' &&
  doc.canApprove === true`.
- **Rationale**: el permiso de aprobar no viaja en la sesión (HU-32) y depende de datos que la
  interfaz no tiene (autor, sensibilidad, estado activo). El servidor ya calcula la regla; la
  interfaz solo la obedece (FR-001). Comprobar también el estado es una defensa barata ante un
  servidor incoherente y deja la regla en `permissions.ts` (RUT-03).
- **Alternatives considered**: añadir `canApprove` a la sesión (queda obsoleto al retirar el
  permiso); mostrar el botón a todo ADMIN/EDITOR no autor (incumple el criterio 1); consultar el
  usuario actual (`GET /users/{id}` es solo de ADMIN).

## R2. Diálogo propio de aprobación

- **Decision**: `ApproveDocumentDialogComponent` en
  `features/documents/dialogs/approve-document-dialog/`, con `ApproveDocumentDialogData` (mismo
  objeto mínimo que el de HU-35: `id`, `title`, `fileFormat`, `fileSizeBytes`, `uploadedByName`) y
  `ApproveDocumentDialogResult` en el mismo archivo (ARQ-03). Tamaño `DIALOG_MD` (UI-07). Plantilla
  sobre `_confirmation-dialog.scss` (UI-06):
  - Icono `task_alt` en el círculo primario y título "¿Aprobar el documento?".
  - Mensaje "Al aprobar, el documento quedará bloqueado y no podrá modificarse." (texto de la HU).
  - Tarjeta del documento (R3).
  - Campo "Comentario (opcional)" con contador 0/1000.
  - Botones Cancelar y "Aprobar" (primario, icono `task_alt`).
- **Rationale**: la clarificación pide el mismo esqueleto que enviar a revisión. El diálogo hace la
  petición para gestionar progreso, errores y comentario en un solo sitio.
- **Alternatives considered**: generalizar el diálogo de HU-35 con parámetros (acopla dos acciones
  con textos, límites y errores distintos; HU-38 tendría un tercer modo con comentario obligatorio);
  diálogo genérico de confirmación (prohibido por UI-06).

## R3. Tarjeta del documento compartida

- **Decision**: extraer la tarjeta (`.dialog__doc-card`) del diálogo de HU-35 a
  `DialogDocumentCardComponent` (`app-dialog-document-card`) en
  `features/documents/dialogs/dialog-document-card/`, con `input.required<DialogDocumentSummary>()`
  y plantilla inline. Sus estilos salen del SCSS del diálogo de HU-35. El texto
  `@@documents.submit.dialog.docMeta` pasa a `@@documents.dialog.docMeta` (mismo texto).
- **Rationale**: sin extraerla, cada diálogo del flujo (enviar, aprobar y, en HU-38, devolver)
  copiaría unas 60 líneas de SCSS y la plantilla. Es un refactor local de la misma feature, cubierto
  por las specs del diálogo de HU-35.
- **Alternatives considered**: copiar la tarjeta (triplica estilos); moverla a `shared/` (no es
  reutilizable fuera de documentos y depende de `DocumentFormat`).

## R4. Campo de comentario

- **Decision**: `textarea` suelto con `(input)` y un signal `comment` (FRM-05), `maxlength` y contador
  como la nota de HU-35. Constante `MAX_APPROVE_COMMENT_LENGTH = 1000` en
  `core/models/approve-document.model.ts` (FRM-02). El botón confirmar se deshabilita si el
  comentario recortado supera el máximo. Se envía `comment: trimmed` o `comment: null` (FR-004).
- **Rationale**: mismo patrón aprobado en HU-35.

## R5. Resultado, avisos y errores

- **Decision**: el diálogo muestra los toasts y cierra con un resultado que dice qué hacer a la ficha:
  - `{ kind: 'approved', response }` → toast de éxito "Documento aprobado" con descripción
    "“[título]” quedó aprobado.".
  - `{ kind: 'conflict' }` (409) → toast de error "No se pudo aprobar el documento" con descripción
    "El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual."
    y la ficha recarga.
  - `undefined` → cancelado.
  - Errores dentro del diálogo con `<app-alert>` (API-04):
    - 403 (los tres casos del servidor) → "No tiene permisos para aprobar este documento." y acción
      bloqueada.
    - 404 → "El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la
      pantalla." y acción bloqueada.
    - 400, red o 5xx → "No fue posible aprobar el documento. Intente nuevamente."; comentario
      conservado (FR-008).
    - 401 → interceptor (API-02).
  - Mientras la petición está en curso: `loading`, `disableClose = true` y botón con `[loading]`
    (FR-005, SC-003).
- **Rationale**: misma convención que HU-35. Los mensajes del servidor solo existen en español y no
  se muestran (CAL-02); los tres 403 solo difieren en un caso que la interfaz ya evita (el autor no
  ve el botón), así que un texto único basta. La spec (US3.2) se ajustó a esta decisión.
- **Alternatives considered**: `readApiError` para mostrar el texto del servidor (sin traducción al
  inglés).

## R6. Actualización de la ficha

- **Decision**: con `approved`, la ficha actualiza `metadata` con `workflowStatus` de la respuesta y
  `canApprove: false` (la acción desaparece, FR-006), sin volver a pedir el archivo. `submittedAt`
  deja de mostrarse solo, porque el computed existente exige `IN_REVIEW`. Con `conflict`, recarga
  completa con `load$.next(id)` (el documento pudo cambiar de estado o eliminarse).
- **Rationale**: recargar haría parpadear el visor; la respuesta trae el estado. `canApprove` se
  apaga localmente porque la regla del servidor ya no puede ser verdadera fuera de `IN_REVIEW`.
- **Alternatives considered**: `load$.next` siempre (petición y parpadeo innecesarios).

## R7. Acción en la cabecera

- **Decision**: computed `canApprove` en la ficha con `canApproveDocument(meta)`; si es `true`,
  `<app-button variant="primary">` con `<mat-icon>task_alt</mat-icon>` y "Aprobar" después de
  Descargar. `downloadVariant` pasa a `secondary` si `canSubmit() || canApprove()` (nunca coinciden).
- **Rationale**: clarificación 2026-12-03. `task_alt` se distingue del `check_circle` que usan los
  toasts de éxito y se lee como "visto bueno".
- **Alternatives considered**: variante `success` del botón (rompe la regla de un primario por
  cabecera usada en HU-35).

## R8. Modelo y servicio

- **Decision**: `DocumentsService.approve(id, body: ApproveDocumentRequest)` →
  `POST {apiBaseUrl}/documents/{id}/approve`. `ApproveDocumentRequest` y `ApproveDocumentResponse`
  en `core/models/approve-document.model.ts`. `DocumentDetailResponse` gana `canApprove?: boolean`
  (opcional mientras el backend no lo publique).

## R9. Pruebas

- **Unitarias**:
  - `permissions.spec`: `canApproveDocument` por estado y bandera, incluida la bandera ausente.
  - Spec nueva del diálogo: comentario recortado o nulo, límite, progreso, 409 → `conflict`,
    403/404 bloquean, error genérico conserva el comentario.
  - Spec de la tarjeta.
  - `document-detail.component.spec`: botón visible u oculto, variante de Descargar, parche tras
    éxito sin pedir el blob, recarga tras conflicto.
  - `api-services.spec`: URL y cuerpo.
  - Las specs del diálogo de HU-35 siguen en verde tras extraer la tarjeta.
- **E2E** (`e2e/documents.spec.ts`, API simulada): ficha En revisión con `canApprove: true` →
  aprobar con comentario → toast y etiqueta Aprobado sin botón; y el 409 recarga la ficha.
  `visual.spec.ts` no cambia.
