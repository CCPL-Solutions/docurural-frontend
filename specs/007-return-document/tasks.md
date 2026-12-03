---

description: "Tareas de implementación de la HU-38 (devolución de documento con observaciones)"
---

# Tasks: Devolución de documento con observaciones (HU-38)

**Input**: documentos de diseño en `specs/007-return-document/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/documents-api.md,
quickstart.md

**Tests**: incluidos. La constitución (CAL-07, CAL-08) exige specs junto al archivo y E2E de los
flujos críticos, y el plan los detalla en research R9. Patrón zoneless: _act →
`await fixture.whenStable()` → assert_.

**Organization**: tareas agrupadas por historia de usuario (US1–US4 de spec.md).

**Dependencias externas**: ninguna. `POST /documents/{id}/return` y `canApprove` en
`GET /documents/{id}` ya están implementados en el backend.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivo distinto, sin dependencias pendientes)
- **[Story]**: historia a la que pertenece (US1…US4)
- Rutas relativas a la raíz del repositorio

## Reglas que aplican a todas las tareas

- Textos de interfaz en español, tratando de usted, con `i18n="@@id"` o
  `` $localize`:@@id:Texto` `` y los IDs de la tabla siguiente. Oraciones con punto final; títulos,
  etiquetas, botones y tooltips sin él (CAL-01, CAL-02). Nada de texto en ternarios de bindings.
- Colores, tamaños, espaciados y radios solo con tokens de `src/styles/_tokens.scss`; iconos con
  `icon.size(Npx)`; media queries con `bp.*` (UI-01, UI-03, UI-09). Mensaje y campo con
  `--text-base` (UI-08).
- El `message` del backend NO se muestra. Los errores por código HTTP usan textos propios, salvo los
  `fieldErrors` del 400, que se aplican con `applyFieldErrors` (API-03, research R5).
- Quién ve la acción se decide SOLO con el computed `canApprove()` existente de la ficha
  (`canApproveDocument` de `src/app/core/auth/permissions.ts`), que obedece a `canApprove` del
  servidor (research R1). Nunca se deduce del rol ni de la sesión.
- Errores HTTP por `err.status`; prohibido `err.error` (API-01). El 401 no se trata (API-02).
- Suscripciones con `takeUntilDestroyed(this.destroyRef)` (EST-02).
- La acción NO se añade al listado (FR-002). Los documentos que no están En revisión, y los Sin
  flujo, no cambian en nada visible (FR-015). Editar y Eliminar NO se ocultan (HU-40). La ficha NO
  muestra las observaciones ni el historial (FR-012, HU-41).
- Icono de la acción y del diálogo: `undo` (research R2, R7).

### IDs de i18n

| ID | Texto (es) | Texto (en) |
|----|------------|------------|
| `@@documents.return.action` | Devolver con observaciones | Return with comments |
| `@@documents.return.dialog.title` | ¿Devolver el documento? | Return the document? |
| `@@documents.return.dialog.message` | El documento volverá a borrador para que su autor lo corrija y lo envíe de nuevo. | The document will go back to draft so its author can correct it and submit it again. |
| `@@documents.return.dialog.commentLabel` | Observaciones | Comments |
| `@@documents.return.dialog.commentHint` | Indique qué debe corregir el autor (mínimo 10 caracteres). | Describe what the author must correct (at least 10 characters). |
| `@@documents.return.dialog.confirm` | Devolver | Return |
| `@@documents.return.form.comment.required` | Debe indicar el motivo de la devolución. | You must state the reason for returning the document. |
| `@@documents.return.form.comment.minLength` | Las observaciones deben tener al menos ${MIN} caracteres. | Comments must be at least {min} characters long. |
| `@@documents.return.form.comment.maxLength` | Las observaciones no pueden superar los ${MAX} caracteres. | Comments cannot exceed {max} characters. |
| `@@documents.return.toast.successTitle` | Documento devuelto al autor con sus observaciones | Document returned to the author with your comments |
| `@@documents.return.toast.successDescription` | “${title}” volvió a borrador. | “{title}” is back in draft. |
| `@@documents.return.toast.conflictTitle` | No se pudo devolver el documento | Could not return the document |
| `@@documents.return.toast.conflictDescription` | El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual. | The document was already processed by another user. The screen was updated with its current status. |
| `@@documents.return.error.forbidden` | No tiene permisos para devolver este documento. | You do not have permission to return this document. |
| `@@documents.return.error.notFound` | El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla. | The document no longer exists or was deleted. Close this dialog and refresh the screen. |
| `@@documents.return.error.generic` | No fue posible devolver el documento. Intente nuevamente. | The document could not be returned. Please try again. |

Se reutilizan sin cambios `@@common.cancel` (Cancelar) y `@@documents.dialog.docMeta` (dentro de
`app-dialog-document-card`).

---

## Phase 1: Setup

**Purpose**: partir de una base en verde

- [ ] T001 Ejecutar `npm run lint`, `npm run test:ci` y `npm run build` en la rama `feature/hu-38` y anotar cualquier fallo previo antes de tocar código (no corregir fallos ajenos a la HU sin consultarlo)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: tipos, servicio, validador y mensajes que usan todas las historias

- [ ] T002 [P] Crear `src/app/core/models/return-document.model.ts` con `export const MIN_RETURN_COMMENT_LENGTH = 10;` y `export const MAX_RETURN_COMMENT_LENGTH = 1000;` ("Límites de las observaciones; mismos valores que el backend (FRM-02, HU-38)"), `interface ReturnDocumentRequest { comment: string }` ("Observaciones recortadas; obligatorias") e `interface ReturnDocumentResponse { id: number; workflowStatus: WorkflowStatus; cycleNumber: number; returnedBy: number; returnedAt: string; comment: string; message: string }` (`workflowStatus` siempre `'DRAFT'`; `returnedAt` fecha-hora ISO sin zona; `message` no se muestra; esta HU solo usa `workflowStatus`, el resto queda tipado para HU-41), importando `WorkflowStatus` de `./workflow-status.model`, con comentarios en español
- [ ] T003 Añadir a `src/app/core/services/documents.service.ts` el método `returnDocument(id: number, body: ReturnDocumentRequest): Observable<ReturnDocumentResponse>` que hace `this.http.post<ReturnDocumentResponse>(`${environment.apiBaseUrl}/documents/${id}/return`, body)`, con un comentario que explique el nombre (`return` es palabra reservada) (depende de T002)
- [ ] T004 [P] Añadir a `src/app/core/services/api-services.spec.ts` un caso para `returnDocument`: método POST, URL `${environment.apiBaseUrl}/documents/48/return` y cuerpo `{ comment: 'Falta la firma del rector.' }` tal cual (depende de T003)
- [ ] T005 [P] Añadir a `src/app/shared/forms/validators.ts` `export function trimmedRequired(): ValidatorFn` que devuelve `{ required: true }` si `((control.value as string | null) ?? '').trim()` está vacío y `null` en otro caso, con JSDoc en español: "Obligatorio sobre el valor recortado: `Validators.required` acepta un texto de solo espacios. Devuelve el mismo error (`required`), así que los mensajes no cambian (FRM-04)."
- [ ] T006 [P] Añadir a `src/app/shared/forms/validators.spec.ts` casos de `trimmedRequired`: `''`, `'   '` y `null` → `{ required: true }`; `'a'` y `'  a  '` → `null` (depende de T005)
- [ ] T007 [P] Crear `src/app/features/documents/dialogs/return-document.messages.ts` con `export const RETURN_DOCUMENT_MESSAGES = { comment: { required: $localize`:@@documents.return.form.comment.required:Debe indicar el motivo de la devolución.`, minlength: $localize`:@@documents.return.form.comment.minLength:Las observaciones deben tener al menos ${MIN_RETURN_COMMENT_LENGTH}:min: caracteres.`, maxlength: $localize`:@@documents.return.form.comment.maxLength:Las observaciones no pueden superar los ${MAX_RETURN_COMMENT_LENGTH}:max: caracteres.` } } satisfies Record<string, FieldErrorMessages>;` — `required` DEBE ir antes de `minlength` (el orden es la prioridad en `fieldErrorMessage`); JSDoc en español citando FRM-03 y HU-38 (depende de T002)

**Checkpoint**: modelo, servicio, validador y mensajes listos

---

## Phase 3: User Story 1 - El aprobador devuelve el documento desde la ficha (Priority: P1) 🎯 MVP

**Goal**: el aprobador abre la ficha de un documento En revisión, devuelve con observaciones válidas
y ve el estado "Borrador" sin recargar.

**Independent Test**: ficha con `workflowStatus: 'IN_REVIEW'` y `canApprove: true` → "Devolver con
observaciones" → escribir observaciones → "Devolver" → toast "Documento devuelto al autor con sus
observaciones", etiqueta Borrador, sin "Aprobar" ni "Devolver con observaciones", sin pedir de nuevo
el archivo.

### Tests for User Story 1

- [ ] T008 [P] [US1] Crear `src/app/features/documents/dialogs/return-document-dialog/return-document-dialog.component.spec.ts` con `DocumentsService` y `NotificationService` simulados: muestra título, mensaje, `app-dialog-document-card`, etiqueta "Observaciones", pista y contador `0/1000`; con observaciones `'  Falta la firma del rector.  '` confirmar llama `returnDocument(48, { comment: 'Falta la firma del rector.' })`; durante la petición el botón tiene `loading`, Cancelar y el `textarea` están deshabilitados y `disableClose` es `true`; un 200 muestra `notifications.success` con `@@documents.return.toast.successTitle` / `successDescription` y cierra con `{ kind: 'returned', response }`; Cancelar cierra con `undefined` sin llamar al servicio
- [ ] T009 [P] [US1] Ampliar `src/app/features/documents/document-detail/document-detail.component.spec.ts`: con `IN_REVIEW` y `canApprove: true` la cabecera muestra "Devolver con observaciones" (secundario, icono `undo`) justo antes de "Aprobar", y Descargar es `secondary`; al pulsarlo abre `ReturnDocumentDialogComponent` con `DIALOG_MD` y `data.document` (`id`, `title`, `fileFormat`, `fileSizeBytes`, `uploadedByName`); con resultado `returned` (`workflowStatus: 'DRAFT'`) la etiqueta pasa a Borrador, desaparecen "Aprobar", "Devolver con observaciones" y el dato "Enviado a revisión", y `getById` y `getViewBlob` no se vuelven a llamar; con `undefined` nada cambia
- [ ] T010 [P] [US1] Añadir a `e2e/documents.spec.ts` un `test.describe('Documentos: devolución (HU-38)')` con un caso (API simulada, mismo helper que los casos de HU-37): ficha `IN_REVIEW` con `canApprove: true` → "Devolver con observaciones" → escribir "Revisar" y pulsar "Devolver" → se ve "Las observaciones deben tener al menos 10 caracteres." y no hubo petición → completar las observaciones → "Devolver"; la ruta `**/api/documents/{id}/return` responde 200 con el cuerpo del contrato y comprueba que el cuerpo enviado lleva las observaciones recortadas; se ve el toast de éxito, la etiqueta Borrador y ya no están los botones

### Implementation for User Story 1

- [ ] T011 [US1] Crear `src/app/features/documents/dialogs/return-document-dialog/return-document-dialog.component.ts` (`app-return-document-dialog`, OnPush, `templateUrl`, `styleUrl`, imports `ReactiveFormsModule`, `MatDialogModule`, `MatIconModule`, `AlertComponent`, `ButtonComponent`, `FieldErrorComponent`, `DialogDocumentCardComponent`) siguiendo `approve-document-dialog.component.ts`: exporta `interface ReturnDocumentDialogData { document: DialogDocumentSummary }` y `type ReturnDocumentDialogResult = { kind: 'returned'; response: ReturnDocumentResponse } | { kind: 'conflict' }` (`undefined` al cancelar); formulario `inject(NonNullableFormBuilder).group({ comment: ['', [trimmedRequired(), trimmedMinLength(MIN_RETURN_COMMENT_LENGTH), Validators.maxLength(MAX_RETURN_COMMENT_LENGTH)]] })`; expone `messages = RETURN_DOCUMENT_MESSAGES` y `maxCommentLength`; signals `loading`, `errorMessage`, `errorBlocksAction`; `commentLength` con `toSignal(control.valueChanges, { initialValue: '' })` y `computed`; `actionDisabled = loading || errorBlocksAction` (la invalidez NO deshabilita el botón, Clarifications); `confirm()`: si `actionDisabled()` sale; si el formulario es inválido, `form.markAllAsTouched()` y sale sin petición; si no, `loading`, `disableClose = true`, `control.disable()`, envía `{ comment: value.trim() } satisfies ReturnDocumentRequest` con `DocumentsService.returnDocument`, y en éxito muestra el toast de éxito y cierra con `returned`; en error restablece `loading`, `disableClose` y `control.enable()` y llama `handleError` (T024; de momento solo `default` con el mensaje genérico) (depende de T003, T005, T007)
- [ ] T012 [US1] Crear `src/app/features/documents/dialogs/return-document-dialog/return-document-dialog.component.html` con el esqueleto de `approve-document-dialog.component.html`: `<app-alert variant="error">` si hay `errorMessage()`; cabecera con icono `undo` en `.dialog__icon--primary`, título `@@documents.return.dialog.title` (`mat-dialog-title`) y mensaje `@@documents.return.dialog.message`; `<app-dialog-document-card [document]="data.document" />`; `<form [formGroup]="form" (ngSubmit)="confirm()">` con el campo: `<label for="return-comment">` (`@@documents.return.dialog.commentLabel`, sin "(opcional)"), contador `{{ commentLength() }}/{{ maxCommentLength }}` con `aria-hidden="true"`, `textarea#return-comment` con `formControlName="comment"`, `rows="4"`, `[attr.maxlength]="maxCommentLength"`, `aria-required="true"`, `[attr.aria-invalid]` según el control tocado e inválido y `aria-describedby="return-comment-error"`; `<app-field-error [control]="form.controls.comment" [messages]="messages.comment" errorId="return-comment-error">` con la pista `<small class="field__hint" id="return-comment-error">` (`@@documents.return.dialog.commentHint`) proyectada para cuando no hay error; acciones Cancelar (`@@common.cancel`, secundario, `type="button"`, deshabilitado mientras carga) y "Devolver" (`@@documents.return.dialog.confirm`, primario, `type="submit"` o `(click)="confirm()"`, icono `undo` `aria-hidden`, `[loading]`, `[disabled]="actionDisabled()"`). Comprobar en `ButtonComponent` cómo se declara un botón de envío y evitar un doble `confirm()` (depende de T011)
- [ ] T013 [US1] Crear `src/app/features/documents/dialogs/return-document-dialog/return-document-dialog.component.scss` a partir de `approve-document-dialog.component.scss` (variables `:host` del diálogo, `.dialog { overflow-x: clip }`, `.dialog__icon` y `--primary`, `.dialog__comment` con `margin-top: var(--space-5)` y el ajuste `bp.sm` del icono y el título), con el comentario de cabecera adaptado a HU-38; solo tokens (depende de T012)
- [ ] T014 [US1] En `src/app/features/documents/document-detail/document-detail.component.ts` añadir `onReturn()` que abre `ReturnDocumentDialogComponent` con `...DIALOG_MD` y `data: { document: this.dialogSummary(meta) }`, y en `afterClosed()` (con `takeUntilDestroyed`): `returned` → `this.metadata.update((m) => m && { ...m, workflowStatus: result.response.workflowStatus, canApprove: false })`; `conflict` → `this.load$.next(this.docId)`; JSDoc en español citando research R6 (HU-38). Actualizar el JSDoc de `canApprove` para decir que decide "Aprobar" y "Devolver con observaciones" (research R1) (depende de T011)
- [ ] T015 [US1] En `src/app/features/documents/document-detail/document-detail.component.html`, dentro del bloque `@if (canApprove())` y antes del botón "Aprobar", añadir `<app-button class="header-actions-buttons" variant="secondary" (click)="onReturn()"><mat-icon>undo</mat-icon><span i18n="@@documents.return.action">Devolver con observaciones</span></app-button>` (depende de T014)

**Checkpoint**: US1 funcional; T008–T010 en verde

---

## Phase 4: User Story 2 - Las observaciones son obligatorias (Priority: P1)

**Goal**: sin observaciones válidas no se envía nada y el usuario ve por qué.

**Independent Test**: en el diálogo, salir del campo vacío, confirmar con espacios, con 9 y con 10
caracteres: mensajes correctos y solo la última confirmación hace la petición.

### Tests for User Story 2

- [ ] T016 [P] [US2] Ampliar `return-document-dialog.component.spec.ts`: al abrir no hay `.field__error` y se ve la pista; tras `blur` con el campo vacío aparece "Debe indicar el motivo de la devolución."; confirmar con `'     '` muestra el mismo mensaje y NO llama al servicio; confirmar con `'Revisar'` (7) y con `'  123456789  '` (9 recortados) muestra "Las observaciones deben tener al menos 10 caracteres." y NO llama al servicio; al escribir `'1234567890'` el mensaje desaparece; `'1234567890'` y un texto de 1000 caracteres se envían; el `textarea` tiene `maxlength="1000"` y `aria-required="true"`, y `aria-invalid="true"` mientras se muestra un error; el botón "Devolver" nunca está deshabilitado por invalidez (depende de T011, T012)
- [ ] T017 [P] [US2] Ampliar `return-document-dialog.component.spec.ts`: un 400 con `fieldErrors: { comment: 'Las observaciones deben tener al menos 10 caracteres' }` muestra ese texto bajo el campo (vía `applyFieldErrors`), NO muestra `<app-alert>`, la ventana sigue abierta y el texto escrito se conserva (FR-009) (depende de T011)

### Implementation for User Story 2

- [ ] T018 [US2] En `handleError` de `return-document-dialog.component.ts`, para `HttpStatusCode.BadRequest` llamar `applyFieldErrors(this.form, err)`; si devuelve `true`, no mostrar alerta; si devuelve `false`, caer al mensaje genérico (API-03, research R5) (depende de T011)

**Checkpoint**: validación cubierta en cliente y servidor

---

## Phase 5: User Story 3 - Solo quien puede aprobar ve la acción (Priority: P1)

**Goal**: "Devolver con observaciones" aparece exactamente cuando aparece "Aprobar".

**Independent Test**: ficha En revisión con `canApprove` `true`, `false` y ausente, y fichas en otros
estados con `canApprove: true`: solo el primer caso muestra las dos acciones.

### Tests for User Story 3

- [ ] T019 [P] [US3] Ampliar `document-detail.component.spec.ts`: "Devolver con observaciones" NO aparece con `IN_REVIEW` y `canApprove: false`, con `IN_REVIEW` sin `canApprove`, ni con `DRAFT`, `APPROVED`, `ARCHIVED` o `NOT_REQUIRED` aunque `canApprove` sea `true`; con un usuario ADMIN y `canApprove: false` tampoco aparece; en todos los casos su presencia coincide con la de "Aprobar" (SC-002); con un documento `NOT_REQUIRED` la cabecera es la misma que antes de la HU (FR-015) (depende de T014, T015)
- [ ] T020 [P] [US3] Ampliar `document-detail.component.spec.ts`: tras `returned` con un usuario ADMIN, aparece "Enviar a revisión" (regla vigente de HU-35, edge case de la spec); con un EDITOR aprobador que no es autor, no aparece (depende de T014)

### Implementation for User Story 3

- [ ] T021 [US3] Revisar que el botón no se decide con `role`, `isAdmin` ni `currentUser` y que su única condición es `canApprove()`; si T019 revela un caso no cubierto, corregirlo en `document-detail.component.html` (depende de T019)

**Checkpoint**: visibilidad cubierta por tests para todos los estados

---

## Phase 6: User Story 4 - Errores de la devolución (Priority: P2)

**Goal**: cada rechazo del servidor se explica y la ficha no queda mostrando un estado falso.

**Independent Test**: simular 409, 403, 404, 400 sin `fieldErrors` y error de red y comprobar el
mensaje y el estado de la ficha.

### Tests for User Story 4

- [ ] T022 [P] [US4] Ampliar `return-document-dialog.component.spec.ts`: 409 → `notifications.error` con `@@documents.return.toast.conflictTitle` / `conflictDescription` y cierre con `{ kind: 'conflict' }`; 403 → alerta "No tiene permisos para devolver este documento." y "Devolver" deshabilitado; 404 → alerta de no encontrado y "Devolver" deshabilitado; 400 sin `fieldErrors`, error de red (status 0) y 500 → alerta "No fue posible devolver el documento. Intente nuevamente.", el texto se conserva y "Devolver" vuelve a estar habilitado; 401 → sin alerta y `loading` en `false`; en todos los errores `disableClose` vuelve a `false` y el `textarea` vuelve a estar habilitado (depende de T011)
- [ ] T023 [P] [US4] Ampliar `document-detail.component.spec.ts`: con resultado `conflict` de la devolución, `getById` se vuelve a llamar con el id y la ficha muestra el estado de la nueva respuesta (p. ej. `APPROVED` sin las dos acciones) (depende de T014)
- [ ] T024 [P] [US4] Añadir al `describe` de HU-38 en `e2e/documents.spec.ts` un caso: la primera consulta de la ficha devuelve `IN_REVIEW` con `canApprove: true`; `POST …/return` responde 409 y cambia el estado simulado a `APPROVED` con `canApprove: false`; tras confirmar con observaciones válidas se ve el toast de conflicto y la ficha recargada en Aprobado sin las acciones

### Implementation for User Story 4

- [ ] T025 [US4] Completar `handleError(err: HttpErrorResponse)` en `return-document-dialog.component.ts` con un `switch (err.status)` como el de `approve-document-dialog.component.ts`: `Conflict` → toast de error con los IDs de conflicto y `close({ kind: 'conflict' })`; `BadRequest` → T018; `Forbidden` → `errorMessage` `@@documents.return.error.forbidden` y `errorBlocksAction = true`; `NotFound` → `@@documents.return.error.notFound` y `errorBlocksAction = true`; `Unauthorized` → nada (API-02); `default` → `@@documents.return.error.generic` y `errorBlocksAction = false`. Comentario: "Las observaciones no se limpian en ningún caso, para poder reintentar (FR-010)." (depende de T011, T018)

**Checkpoint**: todas las historias funcionales y cubiertas

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T026 Ejecutar `npm run extract-i18n` (sin avisos) y añadir en `src/locale/messages.en.xlf` las traducciones de todos los IDs de la tabla, con los placeholders tal como los genere la extracción
- [ ] T027 [P] Añadir a `CHANGELOG.md`, en `## [1.2.0] - YYYY-MM-DD` → `### Added`, la entrada de la HU-38 en español: acción "Devolver con observaciones" en la cabecera de la ficha (secundaria, antes de "Aprobar") con las mismas condiciones que "Aprobar" (`canApprove` del servidor); diálogo `app-return-document-dialog` con observaciones obligatorias de 10 a 1000 caracteres (sin contar espacios al inicio y al final) validadas al salir del campo o al confirmar; la ficha pasa a "Borrador" sin recargar el visor; recarga automática si otro usuario ya lo procesó; errores explicados en el diálogo. En `### Added` (o donde corresponda), el validador `trimmedRequired` en `shared/forms/validators.ts`
- [ ] T028 [P] Revisar con `npm run check:styles` el SCSS nuevo (`return-document-dialog.component.scss`) y corregir literales
- [ ] T029 Ejecutar las puertas de calidad: `npm run lint`, `npm run test:ci` (umbrales de cobertura sin bajar), `npm run build`, `npm run format:check` y `npm run e2e:ci`; si `npm run e2e` (capturas, local en Windows) cambia por la HU, revisar que el cambio sea intencionado antes de actualizar con `--update-snapshots`
- [ ] T030 Recorrer la validación manual de `specs/007-return-document/quickstart.md` (pasos 1–10) contra el backend y anotar cualquier desviación

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias
- **Foundational (Phase 2)**: tras Setup; bloquea todas las historias
- **US1 (Phase 3)**: tras Foundational; crea el diálogo y la acción
- **US2 (Phase 4)**: tras US1 (T011, T012); T018 añade el 400 a `handleError`
- **US3 (Phase 5)**: tras US1 (T014, T015); solo añade tests y revisión
- **US4 (Phase 6)**: tras US1 y T018; T025 completa el `handleError` de T011
- **Polish (Phase 7)**: al final

### Within Each User Story

- Los tests se escriben primero y deben fallar antes de implementar
- Modelo → servicio → componente (TS) → plantilla → estilos

### Parallel Opportunities

- T002, T005 y T007 (archivos distintos; T007 necesita las constantes de T002)
- T004 y T006 tras sus implementaciones
- Tests de US1 (T008, T009, T010) entre sí
- US2, US3 y US4 entre sí tras US1 (comparten `return-document-dialog.component.spec.ts` y
  `document-detail.component.spec.ts`: coordinar)
- T027 y T028 en Polish

---

## Parallel Example: User Story 1

```bash
# Tests de US1 a la vez (archivos distintos):
Task: "T008 Crear return-document-dialog.component.spec.ts"
Task: "T009 Ampliar document-detail.component.spec.ts (HU-38)"
Task: "T010 E2E de la devolución desde la ficha en e2e/documents.spec.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Fases 1 y 2
2. Fase 3 (US1): diálogo y devolución desde la ficha
3. **Parar y validar**: el aprobador devuelve y la ficha refleja Borrador

### Incremental Delivery

1. US1 → devolución desde la ficha
2. US2 → validación de las observaciones (cliente y 400 del servidor)
3. US3 → cobertura de visibilidad
4. US4 → errores y conflicto con recarga
5. Polish → i18n, CHANGELOG, puertas de calidad y validación manual

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- No hacer commit ni push sin que el usuario lo pida
- No bajar umbrales de cobertura ni subir presupuestos de `angular.json`
- Despliegue: la HU-38 va en la entrega 1.2.0 junto con HU-33, HU-35, HU-37 y HU-40; no se publica
  sola
