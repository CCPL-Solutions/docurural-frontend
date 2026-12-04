# Research: Restricciones de edición y eliminación según el estado del flujo (HU-40)

Fase 0 del plan. No quedaron incógnitas técnicas abiertas: el contrato del backend está
implementado (`docurural-backend/specs/009-workflow-edit-restrictions`) y las decisiones visuales se
validaron en las Clarifications de la spec. Aquí se registran las decisiones de diseño.

## R1. Dónde viven las reglas de visibilidad de las acciones

- **Decisión**: dos funciones en `core/auth/permissions.ts`:
  - `canEditDocumentMetadata(role, currentUserId, uploadedById, workflowStatus)`:
    `canEditDocument(...)` **y** (`NOT_REQUIRED` | `DRAFT`, o `APPROVED` con `isAdmin(role)`).
  - `canDeleteDocument(role, workflowStatus)`: `isAdmin(role)` **y** (`NOT_REQUIRED` | `DRAFT`).
    Cambia la firma de la función existente (tres usos y su spec).
  `canEditDocument` se conserva sin cambios: es la regla de HU-13 que reutiliza
  `canSubmitForReview` y que verifica RUT-03.
- **Razón**: RUT-02 exige un único punto para los permisos; FR-003 de la spec lo pide. La regla
  replica el orden del backend (HU-13 primero, estado después).
- **Alternativas**: añadir el estado a `canEditDocument` (rompe `canSubmitForReview`, que ya filtra
  `DRAFT` por su cuenta, y mezcla dos reglas); decidir en cada componente (viola RUT-02).

## R2. Predicados de estado sin rol

- **Decisión**: en `core/models/workflow-status.model.ts`:
  - `isEditLockedStatus(status)`: `IN_REVIEW`, `APPROVED` o `ARCHIVED` (los que muestran el aviso).
  - `requiresChangeReason(status)`: solo `APPROVED`.
  Un valor desconocido o ausente devuelve `false` en ambos (se comporta como Sin flujo, edge case
  de la spec).
- **Razón**: son propiedades del estado, no del rol; las usan la ficha (aviso) y el diálogo de
  edición (campo de motivo), y se prueban junto al modelo.

## R3. Aviso "Bloqueado" en la ficha

- **Decisión**: `<app-alert variant="info" icon="lock" [title]>` sobre `.doc-detail` (dentro de la
  vista principal, antes de la sección visor + panel), con `title` "Bloqueado." y el motivo como
  contenido. Para ADMIN en `APPROVED`, título "Documento aprobado." y el texto adaptado. Los textos
  salen de un `computed` `lockNotice()` en la ficha que devuelve `{ title, message } | null` a
  partir de `isEditLockedStatus` e `isAdmin` (vía `permissions.ts`).
- `app-alert` gana un input opcional `icon` (por defecto, el de la variante) para mostrar el
  candado, y un input `body` (por defecto `false`) que sube el texto a `--text-base`: las alertas
  usan `--text-md` (14 px), por debajo del mínimo de cuerpo (UI-08), y el aviso es texto de página.
  Ambos son aditivos en `shared/components/alert/`, con su spec; las alertas existentes no cambian.
- **Razón**: reutiliza el componente de avisos existente (tokens, contraste y `role="alert"`
  anunciable, FR-016) en lugar de crear uno nuevo; el texto es visible siempre (FR-005). Al derivar
  de `metadata()`, el aviso se actualiza solo tras enviar, aprobar o devolver (US2-7).
- **Alternativas**: componente nuevo `app-workflow-lock-notice` (duplica el estilo de `app-alert`
  para un único uso); chip en la cabecera (descartado en Clarifications).

## R4. Campo "Motivo del cambio" en el diálogo de edición

- **Decisión**: el diálogo calcula `requiresReason = requiresChangeReason(data.document.workflowStatus)`
  una vez, al abrirse. Si es `true`:
  - añade al formulario el control `changeReason` (`fb.nonNullable`, valor `''`) con
    `trimmedRequired()`, `trimmedMinLength(MIN_CHANGE_REASON_LENGTH)` y
    `Validators.maxLength(MAX_CHANGE_REASON_LENGTH)`;
  - muestra `<app-alert variant="warning">` al principio y el `<textarea>` al final de
    `.dialog-fields`, con contador y `maxlength`;
  - envía `changeReason: raw.changeReason.trim()` en el cuerpo.
  Si es `false`, el control se declara igualmente pero **deshabilitado**: el tipo del formulario
  es estático, `form.invalid` lo ignora y el cuerpo no lleva `changeReason`. `unlockForm()` lo
  vuelve a habilitar solo si `requiresReason` (como hace hoy con la sensibilidad bloqueada).
- Constantes `MIN_CHANGE_REASON_LENGTH = 10` y `MAX_CHANGE_REASON_LENGTH = 500` en
  `core/models/update-document.model.ts` (FRM-02), junto al campo opcional
  `changeReason?: string` de `UpdateDocumentMetadataRequest`.
- Mensajes en `DOCUMENT_FORM_MESSAGES.changeReason` (`required`, `minlength`, `maxlength`),
  en `dialogs/document-form.messages.ts` (FRM-03).
- **Razón**: reproduce la validación de HU-38 (mensajes al salir del campo o al guardar, nada antes
  de interactuar, recorte antes de medir: FRM-04). Un control deshabilitado no valida y el
  formulario conserva un tipo único; el cuerpo añade `changeReason` solo si `requiresReason`.
- **Alternativas**: segundo diálogo de confirmación con el motivo (descartado en Clarifications).

## R5. Rechazos de la edición

- **409** (estado cambió): el diálogo muestra el toast "El documento cambió de estado y ya no
  puede modificarse. La pantalla se actualizó con su estado actual." y cierra con
  `{ kind: 'conflict' }`. La ficha recarga con `load$`; el listado, con `loadDocuments()`.
  `EditDocumentMetadataDialogResult` pasa a `{ kind: 'updated'; … } | { kind: 'conflict' } |
  undefined`.
- **Cambio acordado en el backend (2026-12-03)**: los tres rechazos del motivo (ausente o en
  blanco, menos de 10, más de 500) llegan como 400 con `fieldErrors.changeReason`. Hoy los dos
  primeros llegan como `BusinessRuleException` sin `fieldErrors` (research R10 del backend); el
  ajuste es una tarea previa de este plan en `docurural-backend` (tasks T001–T002).
- **400 con `fieldErrors.changeReason` y motivo pedido**: `applyFieldErrors` lo deja bajo el campo
  (API-03, FR-010).
- **400 con `fieldErrors.changeReason` y motivo NO pedido** (FR-013: el documento pasó a Aprobado
  con la ventana abierta): no hay control habilitado donde mostrarlo; se trata como el 409 (toast y
  `conflict`), y al reabrir la edición aparece el campo.
- **Otros 400** (con o sin `fieldErrors`): como hoy.
- 403, 404 y red: sin cambios (FR-014).
- **Razón**: con el campo en `fieldErrors`, el cliente distingue el caso sin comparar el texto del
  mensaje (solo español) ni consultar de nuevo el documento.
- **Alternativas**: dejar el backend como estaba y reconsultar el documento para distinguir el 400
  (consulta extra y más ramas); comparar el texto del mensaje (frágil).

## R6. Rechazo de la eliminación

- **Decisión**: en `DeleteDocumentDialogComponent`, el 409 muestra el toast "Solo se pueden
  eliminar documentos en borrador o sin flujo de aprobación. El listado se actualizó con su estado
  actual." y cierra con un resultado de conflicto. `DeleteDocumentDialogResult` pasa a una unión
  con `kind`: `{ kind: 'deleted'; documentId; message } | { kind: 'conflict' }`. El listado
  recarga con `loadDocuments()` (el documento sigue existiendo, no se retrocede de página).
- **Razón**: mismo patrón que los conflictos de HU-35/37/38 (toast desde el diálogo, recarga en el
  padre). El resultado con `kind` alinea el diálogo con los demás (CAL-14).

## R7. Listado: filas de escritorio y tarjetas móviles

- **Decisión**: `DocumentRowActionsComponent` usa `canEditDocumentMetadata` y
  `canDeleteDocument(role, status)` por fila. En la tarjeta móvil, el menú "Más opciones" se
  muestra si `canEdit(doc) || canDelete(doc)`, y cada opción con su propia condición;
  `canDelete` del listado pasa de `computed` global a método por documento.
- **Razón**: hoy "Eliminar" de la tarjeta está anidado dentro de `canEdit`; con las reglas nuevas
  sigue siendo cierto que un ADMIN que puede eliminar puede editar, pero hacer explícitas ambas
  condiciones evita un acoplamiento oculto.

## R8. La ficha no ofrece eliminar

- **Decisión**: no se añade "Eliminar" a la ficha (supuesto de la spec). Solo cambia la condición
  de "Editar metadatos" (`canEdit` → `canEditDocumentMetadata`).

## R9. Textos

- IDs nuevos bajo `@@documents.lock.*` (aviso de la ficha), `@@documents.edit.approvedWarning`,
  `@@documents.form.changeReason.*`, `@@documents.edit.toast.conflict*` y
  `@@documents.delete.toast.conflict*`. Oraciones con punto; etiqueta "Motivo del cambio" sin él
  (CAL-01). `npm run extract-i18n` y `messages.en.xlf` actualizados.
