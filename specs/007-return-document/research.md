# Research: Devolución de documento con observaciones (HU-38)

Fase 0 del plan. No quedaron `NEEDS CLARIFICATION` en el contexto técnico; aquí se fijan las
decisiones de diseño que el plan y las tareas dan por hechas.

## R1. Regla de visibilidad de la acción

- **Decision**: reutilizar el computed `canApprove()` de la ficha, que ya usa
  `canApproveDocument(meta)` (`workflowStatus === 'IN_REVIEW' && canApprove === true`). Los dos
  botones se pintan dentro del mismo `@if (canApprove())`.
- **Rationale**: HU-38 criterio 1 exige las mismas condiciones que "Aprobar", y el backend calcula
  un solo indicador para ambas acciones (`008-can-approve-indicator`). Una sola condición hace
  imposible que una acción aparezca sin la otra (SC-002).
- **Alternatives considered**: una función `canReturnDocument` en `permissions.ts` (duplicaría la
  misma regla con otro nombre); renombrar el computed a `canReview` (cambia las specs de la HU-37 sin
  ganancia).

## R2. Diálogo propio de devolución

- **Decision**: `ReturnDocumentDialogComponent` en
  `features/documents/dialogs/return-document-dialog/`, con `ReturnDocumentDialogData` (`document:
  DialogDocumentSummary`) y `ReturnDocumentDialogResult` en el mismo archivo (ARQ-03). Tamaño
  `DIALOG_MD`. Plantilla sobre `_confirmation-dialog.scss`, como la de aprobar:
  - Icono `undo` en el círculo primario y título "¿Devolver el documento?".
  - Mensaje "El documento volverá a borrador para que su autor lo corrija y lo envíe de nuevo."
  - Tarjeta `app-dialog-document-card` (extraída en la HU-37 para este uso).
  - Campo obligatorio "Observaciones" con contador 0/1000 y pista "Indique qué debe corregir el
    autor (mínimo 10 caracteres)." mientras no hay error.
  - Botones Cancelar y "Devolver" (primario, icono `undo`).
- **Rationale**: misma familia visual que enviar a revisión y aprobar. El icono del diálogo en
  primario mantiene la coherencia con la decisión de no usar la variante `warning` en la cabecera.
- **Alternatives considered**: parametrizar el diálogo de aprobar (comentario opcional vs.
  obligatorio con validación, textos y errores distintos: más ramas que código compartido).

## R3. Etiquetas

- **Decision**: botón de la cabecera "Devolver con observaciones" (`@@documents.return.action`);
  botón de confirmación "Devolver" (`@@documents.return.dialog.confirm`).
- **Rationale**: Clarifications 2026-12-03 (etiqueta completa en la cabecera); en el diálogo el
  contexto ya está dicho y el botón corto cabe en móvil.

## R4. Formulario y validación

- **Decision**: Reactive Form (FRM-01) `fb.nonNullable.group({ comment: ['', [trimmedRequired(),
  trimmedMinLength(MIN_RETURN_COMMENT_LENGTH), Validators.maxLength(MAX_RETURN_COMMENT_LENGTH)]] })`.
  - Nuevo validador `trimmedRequired()` en `shared/forms/validators.ts`: devuelve `{ required: true }`
    si el valor recortado está vacío. `Validators.required` acepta "   " y no sirve.
  - `trimmedMinLength` solo debe fallar con texto no vacío, para no mostrar dos errores; como
    `fieldErrorMessage` muestra el primero según el orden de las claves de los mensajes, basta con
    declarar `required` antes de `minlength`.
  - `RETURN_DOCUMENT_MESSAGES.comment` en `dialogs/return-document.messages.ts` (FRM-03):
    `required` → "Debe indicar el motivo de la devolución.", `minlength` → "Las observaciones deben
    tener al menos 10 caracteres.", `maxlength` → "Las observaciones no pueden superar los 1000
    caracteres." (el atributo `maxlength` lo impide, pero se declara por coherencia).
  - `<app-field-error>` solo muestra errores con el control tocado: aparece al salir del campo
    (blur) y, al confirmar con el formulario inválido, `markAllAsTouched()` y no se envía nada. Al
    abrir no hay errores (US2.6). Se borra solo al corregir (US2.3).
  - El `textarea` lleva `formControlName`, `[attr.maxlength]`, `aria-required="true"`,
    `aria-invalid` y `aria-describedby` hacia el error o la pista (FR-013). El contador se deriva
    del valor con `toSignal(control.valueChanges)`.
  - Se envía `comment: value.trim()`.
- **Rationale**: Clarifications 2026-12-03 (botón habilitado, error al salir o confirmar) y reglas
  FRM-01…04. A diferencia del comentario opcional de aprobar (campo suelto, FRM-05), aquí hay
  validación con mensajes: corresponde un formulario.
- **Alternatives considered**: campo suelto con signal y mensajes calculados a mano (prohibido por
  FRM-03: métodos `xxxError()`); deshabilitar el botón hasta que sea válido (descartado en
  Clarifications).

## R5. Resultado, avisos y errores

- **Decision**: el diálogo muestra los toasts y cierra con un resultado:
  - `{ kind: 'returned', response }` → toast de éxito "Documento devuelto al autor con sus
    observaciones" con descripción "“[título]” volvió a borrador.".
  - `{ kind: 'conflict' }` (409) → toast de error "No se pudo devolver el documento" con descripción
    "El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual."
    y la ficha recarga.
  - `undefined` → cancelado.
  - Dentro del diálogo:
    - 400 con `fieldErrors` → `applyFieldErrors(form, err)` (API-03): el texto del servidor bajo el
      campo; la ventana sigue abierta con el texto (FR-009).
    - 403 (rol, acceso, permiso o autoría) → `<app-alert>` "No tiene permisos para devolver este
      documento." y confirmación bloqueada.
    - 404 → "El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la
      pantalla." y confirmación bloqueada.
    - 400 sin `fieldErrors`, red o 5xx → "No fue posible devolver el documento. Intente
      nuevamente."; observaciones conservadas (FR-010).
    - 401 → interceptor (API-02).
  - En curso: `loading`, `disableClose = true`, control deshabilitado y botón con `[loading]`
    (FR-006, SC-003).
- **Rationale**: misma convención que HU-35 y HU-37. Los mensajes del servidor solo existen en
  español; para los `fieldErrors` manda API-03, y en la práctica no llegan porque el cliente aplica
  las mismas reglas antes.
- **Alternatives considered**: mapear los textos del 400 a los mensajes propios (duplica
  `applyFieldErrors` y rompe API-03).

## R6. Actualización de la ficha

- **Decision**: con `returned`, la ficha actualiza `metadata` con `workflowStatus` de la respuesta
  (`DRAFT`) y `canApprove: false`, sin volver a pedir el archivo. `submittedAt` deja de mostrarse
  solo (el computed exige `IN_REVIEW`). `canSubmit()` se recalcula con la regla vigente: un ADMIN
  verá "Enviar a revisión" (edge case de la spec). Con `conflict`, recarga completa con
  `load$.next(id)`.
- **Rationale**: igual que la HU-37 (R6 de su research): evita el parpadeo del visor.

## R7. Acción en la cabecera

- **Decision**: dentro de `@if (canApprove())`, antes del botón "Aprobar",
  `<app-button variant="secondary">` con `<mat-icon>undo</mat-icon>` y "Devolver con observaciones".
  `downloadVariant` no cambia (ya es `secondary` con `canApprove()`).
- **Rationale**: Clarifications 2026-12-03. En móvil la cabecera ya hace wrap de las acciones
  (`.header-actions`); se comprueba en el E2E de captura manual.

## R8. Modelo y servicio

- **Decision**: `DocumentsService.returnDocument(id, body: ReturnDocumentRequest)` →
  `POST {apiBaseUrl}/documents/{id}/return`. `return` es palabra reservada, de ahí el nombre.
  `ReturnDocumentRequest`, `ReturnDocumentResponse`, `MIN_RETURN_COMMENT_LENGTH` y
  `MAX_RETURN_COMMENT_LENGTH` en `core/models/return-document.model.ts`.

## R9. Pruebas

- **Unitarias**:
  - `validators.spec`: `trimmedRequired` con vacío, espacios y texto.
  - Spec nueva del diálogo: sin errores al abrir; error de obligatorio y de mínimo al salir y al
    confirmar sin petición; 10 y 1000 caracteres válidos; cuerpo recortado; progreso; 409 →
    `conflict`; 403/404 bloquean; 400 con `fieldErrors` bajo el campo; error genérico conserva el
    texto.
  - `document-detail.component.spec`: botón visible con `canApprove` y en orden antes de "Aprobar",
    oculto en los demás casos; parche a Borrador sin pedir el blob; recarga tras conflicto.
  - `api-services.spec`: URL y cuerpo.
- **E2E** (`e2e/documents.spec.ts`, API simulada): ficha En revisión con `canApprove: true` →
  devolver (primero con observaciones cortas, que muestran el error) → toast y etiqueta Borrador sin
  las acciones; y el 409 recarga la ficha. `visual.spec.ts` no cambia.
