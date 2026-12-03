---

description: "Tareas de implementación de la HU-35 (envío de documento a revisión)"
---

# Tasks: Envío de documento a revisión (HU-35)

**Input**: documentos de diseño en `specs/005-submit-for-review/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/documents-api.md,
quickstart.md

**Tests**: incluidos. La constitución (CAL-07, CAL-08) exige specs junto al archivo y E2E de los
flujos críticos, y el plan los detalla en research R10. Patrón zoneless: _act →
`await fixture.whenStable()` → assert_.

**Organization**: tareas agrupadas por historia de usuario (US1–US4 de spec.md).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivo distinto, sin dependencias pendientes)
- **[Story]**: historia a la que pertenece (US1…US4)
- Rutas relativas a la raíz del repositorio

## Reglas que aplican a todas las tareas

- Textos de interfaz en español, tratando de usted, con `i18n="@@id"` o
  `` $localize`:@@id:Texto` `` y los IDs de la tabla siguiente. Oraciones con punto final; títulos,
  etiquetas, botones y tooltips sin él (CAL-01, CAL-02). Nada de texto en ternarios de bindings.
- Colores, tamaños, espaciados y radios solo con tokens de `src/styles/_tokens.scss`; iconos con
  `icon.size(Npx)`; media queries con `bp.*` (UI-01, UI-03, UI-09). Mensaje y nota con
  `--text-base` (UI-08).
- El `message` del backend NO se muestra; los mensajes de error del servidor tampoco: la interfaz
  usa sus textos por código HTTP (research R4/R5).
- Quién ve la acción se decide SOLO con `canSubmitForReview` de `src/app/core/auth/permissions.ts`
  (RUT-02/03): nunca `role === …` ni comparar nombres.
- El output de la acción se llama `sendToReview` (CMP-03 prohíbe `submit`).
- Errores HTTP por `err.status`; prohibido `err.error` (API-01). El 401 no se trata (API-02).
- Suscripciones con `takeUntilDestroyed(this.destroyRef)` (EST-02).
- Los documentos que no están en Borrador, y los Sin flujo, no cambian en nada visible (FR-013).
  Editar y Eliminar NO se ocultan En revisión (eso es HU-40).

### IDs de i18n

| ID | Texto (es) | Texto (en) |
|----|------------|------------|
| `@@documents.submit.action` | Enviar a revisión | Submit for review |
| `@@documents.submit.actionAriaLabel` | Enviar a revisión: ${title} | Submit for review: {title} |
| `@@documents.submit.dialog.title` | ¿Enviar a revisión? | Submit for review? |
| `@@documents.submit.dialog.message` | ¿Enviar el documento ‘{{ title }}’ a revisión? Mientras esté en revisión no podrá modificarlo. | Submit the document ‘{title}’ for review? While it is in review you will not be able to modify it. |
| `@@documents.submit.dialog.docMeta` | {{ format }} · {{ size }} · subido por {{ uploadedByName }} | {format} · {size} · uploaded by {uploadedByName} |
| `@@documents.submit.dialog.noteLabel` | Nota para el revisor | Note for the reviewer |
| `@@documents.submit.toast.successTitle` | Documento enviado a revisión | Document submitted for review |
| `@@documents.submit.toast.successDescription` | “${title}” quedó en revisión. | “{title}” is now in review. |
| `@@documents.submit.toast.conflictTitle` | No se pudo enviar a revisión | Could not submit for review |
| `@@documents.submit.toast.conflictDescription` | El documento ya no está en borrador. La pantalla se actualizó con su estado actual. | The document is no longer a draft. The screen was updated with its current status. |
| `@@documents.submit.error.forbidden` | No tiene permisos para enviar este documento. | You do not have permission to submit this document. |
| `@@documents.submit.error.notFound` | El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla. | The document no longer exists or was deleted. Close this dialog and refresh the screen. |
| `@@documents.submit.error.generic` | No fue posible enviar el documento a revisión. Intente nuevamente. | The document could not be submitted for review. Please try again. |
| `@@document.field.submittedAt` | Enviado a revisión | Submitted for review |

Se reutilizan sin cambios `@@common.cancel` (Cancelar) y `@@common.optional` ((opcional)).

---

## Phase 1: Setup

**Purpose**: partir de una base en verde

- [X] T001 Ejecutar `npm run lint`, `npm run test:ci` y `npm run build` en la rama `feature/hu-35` y anotar cualquier fallo previo antes de tocar código (no corregir fallos ajenos a la HU sin consultarlo)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: tipos, servicio y regla de permisos que usan todas las historias

- [X] T002 [P] Crear `src/app/core/models/submit-document.model.ts` con `export const MAX_SUBMIT_NOTE_LENGTH = 500;` ("Límite de la nota para el revisor; mismo valor que el backend (FRM-02)"), `interface SubmitDocumentRequest { note: string | null }` ("Nota recortada; `null` si quedó vacía") e `interface SubmitDocumentResponse { id: number; workflowStatus: WorkflowStatus; cycleNumber: number; submittedAt: string; message: string }` (`workflowStatus` siempre `'IN_REVIEW'`; `submittedAt` fecha-hora ISO sin zona; `message` no se muestra), importando `WorkflowStatus` de `./workflow-status.model`, con comentarios en español que citen la HU-35
- [X] T003 [P] Añadir a `DocumentDetailResponse` en `src/app/core/models/document-detail.model.ts` el campo opcional `submittedAt?: string | null` con el comentario "Fecha y hora del envío del ciclo en curso; solo informada si `workflowStatus = 'IN_REVIEW'`. Ausente con un servidor anterior a HU-35 (HU-35)."
- [X] T004 Añadir a `src/app/core/services/documents.service.ts` el método `submitForReview(id: number, body: SubmitDocumentRequest): Observable<SubmitDocumentResponse>` que hace `this.http.post<SubmitDocumentResponse>(`${environment.apiBaseUrl}/documents/${id}/submit`, body)` (depende de T002)
- [X] T005 [P] Añadir a `src/app/core/services/api-services.spec.ts`, dentro de `describe('DocumentsService')`, un caso: `submitForReview(5, { note: 'Revisar' })` hace `POST` a `${API}/documents/5/submit` con cuerpo `{ note: 'Revisar' }` (depende de T004)
- [X] T006 Añadir a `src/app/core/auth/permissions.ts` `export function canSubmitForReview(role: Role, currentUserId: number | null | undefined, uploadedById: number, workflowStatus: WorkflowStatus): boolean` que devuelve `workflowStatus === 'DRAFT' && canEditDocument(role, currentUserId, uploadedById)`, con un comentario en español: "Solo el autor (ADMIN o EDITOR) o cualquier ADMIN envía a revisión, y solo en Borrador (HU-35). Compara ids (D34)."
- [X] T007 [P] Añadir a `src/app/core/auth/permissions.spec.ts` los casos de `canSubmitForReview` de la tabla de data-model.md: ADMIN no autor + DRAFT → `true`; EDITOR autor + DRAFT → `true`; EDITOR no autor + DRAFT → `false`; READER autor + DRAFT → `false`; ADMIN + cada estado `NOT_REQUIRED`, `IN_REVIEW`, `APPROVED`, `ARCHIVED` → `false`; EDITOR con `currentUserId` `null` → `false` (depende de T006)

**Checkpoint**: `npm run build` compila y T005/T007 en verde; nada visible cambia.

---

## Phase 3: User Story 1 - El autor envía su borrador a revisión desde la ficha (Priority: P1) 🎯 MVP

**Goal**: la ficha de un borrador propio ofrece "Enviar a revisión"; el diálogo confirma con nota
opcional y, al terminar, la ficha muestra En revisión y la fecha de envío sin recargar el visor.

**Independent Test**: como autor de un borrador, abrir su ficha, enviarlo con una nota y comprobar
el toast, la etiqueta "En revisión", el dato "Enviado a revisión" y que el botón desaparece.

### Tests for User Story 1

- [X] T008 [P] [US1] Crear `src/app/features/documents/dialogs/submit-for-review-dialog/submit-for-review-dialog.component.spec.ts` con `MAT_DIALOG_DATA` (`{ document: { id: 5, title: 'Acta 12', fileFormat: 'PDF', fileSizeBytes: 1200000, uploadedByName: 'Ana Pérez' } }`), `MatDialogRef` simulado (`close`, `disableClose`), `DocumentsService.submitForReview` y `NotificationService` (`success`, `error`) simulados. Casos: muestra el título del documento en el mensaje y la tarjeta; el contador empieza en `0/500`; la nota `'  Revisar  '` se envía como `{ note: 'Revisar' }`; una nota de solo espacios se envía como `{ note: null }`; el `textarea` tiene `maxlength="500"`; con una nota de 501 caracteres (forzada en el signal) el botón confirmar está deshabilitado; mientras la petición está pendiente (`Subject` sin emitir) el botón está en carga, una segunda pulsación no llama otra vez al servicio y `disableClose` es `true`; al responder 200 llama a `notifications.success` con "Documento enviado a revisión" y "“Acta 12” quedó en revisión." y cierra con `{ kind: 'submitted', response }`; Cancelar cierra con `undefined` sin llamar al servicio
- [X] T009 [P] [US1] Ampliar `src/app/features/documents/document-detail/document-detail.component.spec.ts` (en un `describe` nuevo "HU-35") con `MatDialog.open` simulado que devuelve `{ afterClosed: () => of(resultado) }`. Casos: ADMIN con `detail('DRAFT')` ve el botón "Enviar a revisión" y Descargar con variante secundaria; con `detail('NOT_REQUIRED')` no hay botón y Descargar es primario; EDITOR autor (id 1, `uploadedBy.id` 1) lo ve; EDITOR no autor (`uploadedBy.id` 2) no lo ve; al pulsarlo abre `SubmitForReviewDialogComponent` con `DIALOG_MD` y los datos `{ id, title, fileFormat, fileSizeBytes, uploadedByName: uploadedBy.fullName }`; con resultado `{ kind: 'submitted', response: { …, workflowStatus: 'IN_REVIEW', submittedAt: '2026-11-29T10:15:30' } }` la ficha muestra la etiqueta En revisión, el dato "Enviado a revisión" con la fecha formateada y ya no muestra el botón, y `getViewBlob` NO se vuelve a llamar; `detail('IN_REVIEW')` con `submittedAt` muestra el dato; sin `submittedAt` (o con `null`) no lo muestra; con `detail('DRAFT')` no lo muestra
- [X] T010 [P] [US1] Añadir a `e2e/documents.spec.ts` un `test.describe('Documentos: envío a revisión (HU-35)')` con el test "envía un borrador a revisión desde la ficha": simular el detalle de un documento `DRAFT` del usuario actual (id 1) y `POST **/api/documents/{id}/submit` → 200 `{ id, workflowStatus: 'IN_REVIEW', cycleNumber: 1, submittedAt: '2026-09-23T10:15:30', message: '…' }`; abrir la ficha, pulsar "Enviar a revisión", escribir una nota, confirmar y comprobar el toast "Documento enviado a revisión", la etiqueta "En revisión", el texto "Enviado a revisión" y que el cuerpo enviado tenía la nota. Si el manejador genérico de `e2e/support/fixtures.ts` no permite sobrescribir esas rutas en el test, añadir allí el soporte mínimo (p. ej. un `page.route` registrado después de `loginAs`) sin cambiar los fixtures de capturas (todos `NOT_REQUIRED`)

### Implementation for User Story 1

- [X] T011 [P] [US1] Crear `src/app/features/documents/dialogs/submit-for-review-dialog/submit-for-review-dialog.component.ts` (selector `app-submit-for-review-dialog`, OnPush, `templateUrl`, `styleUrl`, imports `MatDialogModule`, `MatIconModule`, `AlertComponent`, `ButtonComponent`) con, en el mismo archivo (ARQ-03): `export interface SubmitForReviewDialogData { document: { id: number; title: string; fileFormat: DocumentFormat; fileSizeBytes: number; uploadedByName: string } }` y `export type SubmitForReviewDialogResult = { kind: 'submitted'; response: SubmitDocumentResponse } | { kind: 'conflict' }`. Estado: signals `note` (`''`), `loading`, `errorMessage` (`string | null`), `errorBlocksAction`; `computed` `noteLength` (longitud de `note()`), `noteTooLong` (`note().trim().length > MAX_SUBMIT_NOTE_LENGTH`) y `actionDisabled` (`loading() || errorBlocksAction() || noteTooLong()`); `maxNoteLength = MAX_SUBMIT_NOTE_LENGTH`; `onNoteInput(value: string)`; `formatSize` con `formatFileSize`. `confirm()`: si `actionDisabled()` no hace nada; pone `loading`, limpia el error, `dialogRef.disableClose = true` y llama a `submitForReview(id, { note: trimmed || null })` (`satisfies SubmitDocumentRequest`) con `takeUntilDestroyed`; en `next`, `notifications.success(@@documents.submit.toast.successTitle, @@documents.submit.toast.successDescription con el título)` y `close({ kind: 'submitted', response })`; en `error`, `loading` a `false`, `disableClose = false` y `handleError(err)` (en esta fase, solo el mensaje genérico `@@documents.submit.error.generic` sin bloquear; US4 lo completa). `cancel()` cierra con `undefined`
- [X] T012 [US1] Crear `src/app/features/documents/dialogs/submit-for-review-dialog/submit-for-review-dialog.component.html` con el esqueleto de `delete-document-dialog.component.html` y las clases globales de `_confirmation-dialog.scss`: `@if (errorMessage()) { <app-alert variant="error" class="dialog__alert"> }`; `.dialog__header` con `.dialog__icon` (`<mat-icon>send</mat-icon>`, `aria-hidden`), `<h2 class="dialog__title" mat-dialog-title i18n="@@documents.submit.dialog.title">` y `<p class="dialog__message" i18n="@@documents.submit.dialog.message">` con el título del documento; `.dialog__doc-card` igual que la de eliminar (icono `description`, badge de formato, título y `i18n="@@documents.submit.dialog.docMeta"`); campo de nota con las clases de `_form-field.scss`: `.field__label-row` con `<label class="field__label" for="submit-review-note">` (`@@documents.submit.dialog.noteLabel` + `<span class="field__optional" i18n="@@common.optional">`) y `<span class="field__counter" [class.field__counter--over]="noteTooLong()" aria-hidden="true">{{ noteLength() }}/{{ maxNoteLength }}</span>`, y `<textarea class="field__textarea" id="submit-review-note" rows="3" [maxlength]="maxNoteLength" [value]="note()" (input)="onNoteInput($any($event.target).value)" [disabled]="loading()">` (FRM-05, sin `ngModel`); `.dialog__actions` con `<app-button variant="secondary" [disabled]="loading()" (click)="cancel()">` (`@@common.cancel`) y `<app-button variant="primary" [loading]="loading()" [disabled]="actionDisabled()" (click)="confirm()">` con `<mat-icon aria-hidden="true">send</mat-icon>` y `@@documents.submit.action` (depende de T011)
- [X] T013 [US1] Crear `src/app/features/documents/dialogs/submit-for-review-dialog/submit-for-review-dialog.component.scss` con las variables `:host` de padding de Material y los estilos de `.dialog__doc-card` copiados de `delete-document-dialog.component.scss` (solo tokens), más un margen superior con `var(--space-4)` para el campo de nota; el icono de cabecera con el color primario (no el de peligro) usando las clases/variables que ya existan en `_confirmation-dialog.scss`; si falta un token, añadirlo según `src/styles/README.md` (depende de T012)
- [X] T014 [US1] En `src/app/features/documents/document-detail/document-detail.component.ts`: `computed` `canSubmit` con `canSubmitForReview(user.role, user.id, meta.uploadedBy.id, meta.workflowStatus)` (falso sin `meta` o sin usuario); `computed` `downloadVariant` = `canSubmit() ? 'secondary' : 'primary'` (tipado con el tipo de variante de `ButtonComponent`); `computed` `submittedAt` = `meta.workflowStatus === 'IN_REVIEW' ? (meta.submittedAt ?? null) : null`; método `onSendToReview()` que abre `SubmitForReviewDialogComponent` con `{ ...DIALOG_MD, data: { document: { id, title, fileFormat, fileSizeBytes, uploadedByName: meta.uploadedBy.fullName } } }` y, en `afterClosed` con `takeUntilDestroyed`: si `kind === 'submitted'`, `metadata.update(m => m && { ...m, workflowStatus: result.response.workflowStatus, submittedAt: result.response.submittedAt })` sin tocar `load$` (R6). Importar `DIALOG_MD` junto a `DIALOG_LG`
- [X] T015 [US1] En `src/app/features/documents/document-detail/document-detail.component.html`: en `.header-actions`, enlazar `[variant]="downloadVariant()"` en el botón Descargar y añadir después `@if (canSubmit()) { <app-button class="header-actions-buttons" variant="primary" (click)="onSendToReview()"> <mat-icon>send</mat-icon> <span i18n="@@documents.submit.action">Enviar a revisión</span> </app-button> }`; en el panel de metadatos, después de "Fecha de carga", `@if (submittedAt(); as submittedAt) { <div class="meta-list__item"> <dt i18n="@@document.field.submittedAt">Enviado a revisión</dt> <dd>{{ submittedAt | date: dateTimeFormat }}</dd> </div> }`. Comprobar en móvil (`bp.sm`) que los tres botones de la cabecera caben o se ajustan con los estilos existentes de `.header-actions`; si no, ajustar con tokens en `document-detail.component.scss` (depende de T014)

**Checkpoint**: T008–T010 en verde; el envío desde la ficha funciona de punta a punta con la API simulada.

---

## Phase 4: User Story 2 - Envío desde el listado (Priority: P1)

**Goal**: icono "Enviar a revisión" en filas y tarjetas móviles de borradores propios; tras enviar,
el listado se recarga conservando página, búsqueda y filtros.

**Independent Test**: en escritorio y móvil, enviar un borrador propio desde el listado y comprobar
el toast y la fila con "En revisión" y sin la acción.

### Tests for User Story 2

- [X] T016 [P] [US2] Ampliar `src/app/features/documents/document-list/components/document-row-actions.component.spec.ts`: con `doc` `workflowStatus: 'DRAFT'`, rol ADMIN, aparece un botón con `aria-label` "Enviar a revisión: [título]" situado después del de descarga, y al pulsarlo emite `sendToReview` con el documento; con `NOT_REQUIRED`/`IN_REVIEW` no aparece
- [X] T017 [P] [US2] Añadir a `e2e/documents.spec.ts` (en el `describe` de HU-35) el test "envía un borrador a revisión desde el listado": listado con `{ ...DOCUMENTS[0], workflowStatus: 'DRAFT' }` (autor id 1) que pasa a `IN_REVIEW` en la siguiente petición del listado; pulsar el icono "Enviar a revisión: [título]", confirmar sin nota y comprobar el toast, que el cuerpo fue `{ note: null }`, que la nueva petición del listado conserva `page` y los filtros, y que la fila muestra "En revisión" sin el icono

### Implementation for User Story 2

- [X] T018 [US2] En `src/app/features/documents/document-list/components/document-row-actions.component.ts`: añadir `readonly sendToReview = output<Document>();`, `computed` `canSubmit` con `canSubmitForReview(this.role(), this.currentUserId(), this.doc().uploadedById, this.doc().workflowStatus)`, un `computed` `sendToReviewAriaLabel` con `` $localize`:@@documents.submit.actionAriaLabel:Enviar a revisión: ${this.doc().title}:title:` `` y, en la plantilla, después del botón de descarga: `@if (canSubmit()) { <app-icon-button tooltip="Enviar a revisión" i18n-tooltip="@@documents.submit.action" [ariaLabel]="sendToReviewAriaLabel()" (click)="sendToReview.emit(doc())"><mat-icon>send</mat-icon></app-icon-button> }` (la plantilla inline sigue ≤ 40 líneas o se pasa a `templateUrl`, CMP-08)
- [X] T019 [US2] En `src/app/features/documents/document-list/document-list.component.ts`: método `onSendToReview(doc: Document)` que abre `SubmitForReviewDialogComponent` con `{ ...DIALOG_MD, data: { document: { id: doc.id, title: doc.title, fileFormat: doc.fileFormat, fileSizeBytes: doc.fileSizeBytes, uploadedByName: doc.uploadedBy } } }` y, en `afterClosed` con `takeUntilDestroyed`, si hay resultado llama a `reloadAfterSubmit()`; renombrar `reloadAfterDelete` a `reloadAfterRemoval` (actualizar su uso en `onDelete`); `reloadAfterSubmit()`: si el filtro de estado del flujo aplicado existe y es distinto de `'IN_REVIEW'`, `reloadAfterRemoval()` (el documento sale del resultado); si no, `loadDocuments()` (R8); método `canSubmit(doc)` con `canSubmitForReview(this.role(), this.currentUser()?.id, doc.uploadedById, doc.workflowStatus)` para la tarjeta móvil; `computed`/método para el `aria-label` de la tarjeta reutilizando `@@documents.submit.actionAriaLabel`
- [X] T020 [US2] En `src/app/features/documents/document-list/document-list.component.html`: en `<app-document-row-actions>` añadir `(sendToReview)="onSendToReview($event)"`; en `.doc-card__actions`, después del `<app-icon-button>` de descarga, `@if (canSubmit(doc)) { <app-icon-button tooltip="Enviar a revisión" i18n-tooltip="@@documents.submit.action" [ariaLabel]="…" (click)="onSendToReview(doc)"><mat-icon>send</mat-icon></app-icon-button> }` (depende de T019)

**Checkpoint**: T016–T017 en verde; el listado envía y se refresca en la misma página y filtros.

---

## Phase 5: User Story 3 - Solo el autor o un ADMIN ven la acción (Priority: P1)

**Goal**: comprobar en las vistas que la acción solo aparece a quien el servidor la permitiría.

**Independent Test**: con un borrador del EDITOR A, entrar como A, B (aprobador), ADMIN y READER y
comprobar la acción en la ficha y el listado.

La regla ya está implementada (T006) y conectada (T014, T018, T019); esta fase solo añade la
cobertura de roles en las vistas.

- [X] T021 [P] [US3] Ampliar `src/app/features/documents/document-list/components/document-row-actions.component.spec.ts` con: EDITOR autor (ids iguales) + `DRAFT` → icono visible; EDITOR no autor → no; READER → no; mismo `uploadedBy` (nombre) pero distinto `uploadedById` → no (RUT-03, US3-5) (depende de T018)
- [X] T022 [P] [US3] Ampliar el `describe` "HU-35" de `src/app/features/documents/document-detail/document-detail.component.spec.ts` con: READER + `DRAFT` → sin botón; ADMIN no autor + `DRAFT` → botón; EDITOR no autor con el mismo `fullName` que el usuario pero distinto `id` → sin botón; ADMIN + `IN_REVIEW`/`APPROVED`/`ARCHIVED` → sin botón (depende de T015)

**Checkpoint**: T021–T022 en verde.

---

## Phase 6: User Story 4 - Errores del envío (Priority: P2)

**Goal**: 403 y 404 se explican dentro del diálogo y bloquean la acción; otros errores permiten
reintentar sin perder la nota; el 409 cierra, avisa y recarga la vista.

**Independent Test**: simular 409, 403, 404, 500 y error de red y comprobar el mensaje y el estado
de cada vista.

### Tests for User Story 4

- [X] T023 [P] [US4] Ampliar `src/app/features/documents/dialogs/submit-for-review-dialog/submit-for-review-dialog.component.spec.ts` (depende de T008): 409 → `notifications.error` con "No se pudo enviar a revisión" y "El documento ya no está en borrador. La pantalla se actualizó con su estado actual." y cierra con `{ kind: 'conflict' }`; 403 → alerta "No tiene permisos para enviar este documento.", botón confirmar deshabilitado, no cierra; 404 → alerta "El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla." y bloqueo; 500 y `status: 0` → alerta "No fue posible enviar el documento a revisión. Intente nuevamente.", la nota sigue escrita, el botón vuelve a estar habilitado y un segundo intento llama de nuevo al servicio; tras cualquier error `disableClose` vuelve a `false`; ningún caso lee `err.error`
- [X] T024 [P] [US4] Ampliar el `describe` "HU-35" de `src/app/features/documents/document-detail/document-detail.component.spec.ts`: con resultado `{ kind: 'conflict' }` se vuelve a llamar a `getById` (recarga completa por `load$`) y la ficha muestra el estado devuelto (p. ej. `IN_REVIEW`) sin el botón; con resultado `undefined` no se recarga ni cambia nada
- [X] T025 [P] [US4] Añadir a `e2e/documents.spec.ts` (en el `describe` de HU-35) el test "recarga la ficha si el documento ya no está en borrador": detalle `DRAFT` en la primera petición e `IN_REVIEW` en la siguiente; `POST …/submit` → 409; confirmar y comprobar el toast de conflicto y la etiqueta "En revisión" sin el botón

### Implementation for User Story 4

- [X] T026 [US4] Completar `handleError(err: HttpErrorResponse)` en `src/app/features/documents/dialogs/submit-for-review-dialog/submit-for-review-dialog.component.ts` con un `switch (err.status)` (constantes de `HttpStatusCode`): `Conflict` → `notifications.error(@@documents.submit.toast.conflictTitle, @@documents.submit.toast.conflictDescription)` y `dialogRef.close({ kind: 'conflict' })`; `Forbidden` → `errorMessage` `@@documents.submit.error.forbidden` y `errorBlocksAction = true`; `NotFound` → `@@documents.submit.error.notFound` y `errorBlocksAction = true`; `Unauthorized` → sin mensaje (lo gestiona el interceptor, API-02); `default` → `@@documents.submit.error.generic` y `errorBlocksAction = false`. La nota no se limpia en ningún caso (FR-009)
- [X] T027 [US4] En `onSendToReview` de `src/app/features/documents/document-detail/document-detail.component.ts`, tratar `kind === 'conflict'` con `this.load$.next(this.docId)` (recarga completa; cubre que el documento ya no sea visible o se haya eliminado) (depende de T014). El listado ya recarga con cualquier resultado (T019)

**Checkpoint**: T023–T025 en verde.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T028 Ejecutar `npm run extract-i18n` (sin avisos) y añadir en `src/locale/messages.en.xlf` las traducciones de todos los IDs de la tabla, con los placeholders tal como los genere la extracción
- [X] T029 [P] Añadir a `CHANGELOG.md`, en `## [1.2.0] - YYYY-MM-DD` → `### Added`, la entrada de la HU-35 en español: acción "Enviar a revisión" en la ficha y el listado para el autor o un ADMIN en documentos en Borrador, diálogo de confirmación con nota opcional para el revisor (máx. 500 caracteres), fecha de envío en la ficha y recarga automática si el documento ya no está en borrador
- [X] T030 [P] Revisar con `npm run check:styles` los SCSS nuevos o tocados (`submit-for-review-dialog.component.scss`, `document-detail.component.scss`) y corregir literales
- [X] T031 Ejecutar las puertas de calidad: `npm run lint`, `npm run test:ci` (umbrales de cobertura sin bajar), `npm run build`, `npm run format:check` y `npm run e2e:ci`; si `npm run e2e` (capturas, local en Windows) cambia por la HU, revisar que el cambio sea intencionado antes de actualizar con `--update-snapshots`
- [X] T032 Recorrer la validación manual de `specs/005-submit-for-review/quickstart.md` (pasos 1–8) contra el backend con la HU-35 y anotar cualquier desviación

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias
- **Foundational (Phase 2)**: tras Setup; bloquea todas las historias
- **US1 (Phase 3)**: tras Foundational; crea el diálogo que usan US2 y US4
- **US2 (Phase 4)**: tras US1 (usa el diálogo T011–T013)
- **US3 (Phase 5)**: tras US1 (T015) y US2 (T018); solo añade tests
- **US4 (Phase 6)**: tras US1; T023 amplía T008, T024 amplía T009, T027 amplía T014
- **Polish (Phase 7)**: al final

### Within Each User Story

- Los tests se escriben primero y deben fallar antes de implementar
- Modelo → servicio → componente (TS) → plantilla → estilos

### Parallel Opportunities

- T002 y T003; T005 y T007 tras sus implementaciones
- Tests de US1 (T008, T009, T010) entre sí y con T011
- T016 y T017 (US2); T021 y T022 (US3); T023, T024 y T025 (US4)
- US2 y US4 entre sí tras US1 (tocan archivos distintos salvo `e2e/documents.spec.ts`: coordinar)
- T029 y T030 en Polish

---

## Parallel Example: User Story 1

```bash
# Tests de US1 y la clase del diálogo a la vez (archivos distintos):
Task: "T008 Crear submit-for-review-dialog.component.spec.ts"
Task: "T009 Ampliar document-detail.component.spec.ts (HU-35)"
Task: "T010 E2E del envío desde la ficha en e2e/documents.spec.ts"
Task: "T011 Crear submit-for-review-dialog.component.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Fases 1 y 2
2. Fase 3 (US1): diálogo y envío desde la ficha
3. **Parar y validar**: el autor envía su borrador y la ficha refleja En revisión con la fecha

### Incremental Delivery

1. US1 → envío desde la ficha
2. US2 → envío desde el listado
3. US3 → cobertura de visibilidad por rol
4. US4 → errores y conflicto con recarga
5. Polish → i18n, CHANGELOG, puertas de calidad y validación manual

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- No hacer commit ni push sin que el usuario lo pida
- No bajar umbrales de cobertura ni subir presupuestos de `angular.json`
- Despliegue: la HU-35 va en la entrega 1.2.0 junto con HU-33, HU-37, HU-38 y HU-40; no se publica sola
