---

description: "Tareas de implementación de la HU-37 (aprobación de documento, visto bueno digital)"
---

# Tasks: Aprobación de documento — visto bueno digital (HU-37)

**Input**: documentos de diseño en `specs/006-approve-document/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/documents-api.md,
quickstart.md

**Tests**: incluidos. La constitución (CAL-07, CAL-08) exige specs junto al archivo y E2E de los
flujos críticos, y el plan los detalla en research R9. Patrón zoneless: _act →
`await fixture.whenStable()` → assert_.

**Organization**: tareas agrupadas por historia de usuario (US1–US3 de spec.md).

**Dependencia externa**: el backend todavía no devuelve `canApprove` en `GET /documents/{id}`
(`docurural-backend/specify-can-approve-flag.md`). Todas las tareas se pueden hacer con el campo
simulado; solo T030 (validación manual) necesita el backend publicado.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivo distinto, sin dependencias pendientes)
- **[Story]**: historia a la que pertenece (US1…US3)
- Rutas relativas a la raíz del repositorio

## Reglas que aplican a todas las tareas

- Textos de interfaz en español, tratando de usted, con `i18n="@@id"` o
  `` $localize`:@@id:Texto` `` y los IDs de la tabla siguiente. Oraciones con punto final; títulos,
  etiquetas, botones y tooltips sin él (CAL-01, CAL-02). Nada de texto en ternarios de bindings.
- Colores, tamaños, espaciados y radios solo con tokens de `src/styles/_tokens.scss`; iconos con
  `icon.size(Npx)`; media queries con `bp.*` (UI-01, UI-03, UI-09). Mensaje y comentario con
  `--text-base` (UI-08).
- El `message` del backend NO se muestra, ni los mensajes de error del servidor: la interfaz usa sus
  textos por código HTTP (research R5).
- Quién ve la acción se decide SOLO con `canApproveDocument` de `src/app/core/auth/permissions.ts`,
  que obedece a `canApprove` del servidor (research R1). Nunca se deduce del rol ni de la sesión.
- Errores HTTP por `err.status`; prohibido `err.error` (API-01). El 401 no se trata (API-02).
- Suscripciones con `takeUntilDestroyed(this.destroyRef)` (EST-02).
- La acción NO se añade al listado (FR-002). Los documentos que no están En revisión, y los Sin
  flujo, no cambian en nada visible (FR-013). Editar y Eliminar NO se ocultan (eso es HU-40). La
  ficha NO muestra datos del visto bueno ni historial (FR-010, HU-41).
- Icono de la acción: `task_alt` (research R7).

### IDs de i18n

| ID | Texto (es) | Texto (en) |
|----|------------|------------|
| `@@documents.approve.action` | Aprobar | Approve |
| `@@documents.approve.dialog.title` | ¿Aprobar el documento? | Approve the document? |
| `@@documents.approve.dialog.message` | Al aprobar, el documento quedará bloqueado y no podrá modificarse. | Once approved, the document will be locked and cannot be modified. |
| `@@documents.approve.dialog.commentLabel` | Comentario | Comment |
| `@@documents.approve.toast.successTitle` | Documento aprobado | Document approved |
| `@@documents.approve.toast.successDescription` | “${title}” quedó aprobado. | “{title}” is now approved. |
| `@@documents.approve.toast.conflictTitle` | No se pudo aprobar el documento | Could not approve the document |
| `@@documents.approve.toast.conflictDescription` | El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual. | The document was already processed by another user. The screen was updated with its current status. |
| `@@documents.approve.error.forbidden` | No tiene permisos para aprobar este documento. | You do not have permission to approve this document. |
| `@@documents.approve.error.notFound` | El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla. | The document no longer exists or was deleted. Close this dialog and refresh the screen. |
| `@@documents.approve.error.generic` | No fue posible aprobar el documento. Intente nuevamente. | The document could not be approved. Please try again. |
| `@@documents.dialog.docMeta` | {{ format }} · {{ size }} · subido por {{ uploadedByName }} | {format} · {size} · uploaded by {uploadedByName} |

`@@documents.dialog.docMeta` sustituye a `@@documents.submit.dialog.docMeta` (mismo texto, ahora en
la tarjeta compartida). Se reutilizan sin cambios `@@common.cancel` (Cancelar) y `@@common.optional`
((opcional)).

---

## Phase 1: Setup

**Purpose**: partir de una base en verde

- [X] T001 Ejecutar `npm run lint`, `npm run test:ci` y `npm run build` en la rama `feature/hu-37` y anotar cualquier fallo previo antes de tocar código (no corregir fallos ajenos a la HU sin consultarlo)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: tipos, servicio, regla de permisos y tarjeta compartida que usan todas las historias

- [X] T002 [P] Crear `src/app/core/models/approve-document.model.ts` con `export const MAX_APPROVE_COMMENT_LENGTH = 1000;` ("Límite del comentario del aprobador; mismo valor que el backend (FRM-02, HU-37)"), `interface ApproveDocumentRequest { comment: string | null }` ("Comentario recortado; `null` si quedó vacío") e `interface ApproveDocumentResponse { id: number; workflowStatus: WorkflowStatus; cycleNumber: number; approvedBy: number; approvedAt: string; comment: string | null; fileHash: string | null; fileHashNote: string | null; message: string }` (`workflowStatus` siempre `'APPROVED'`; `approvedAt` fecha-hora ISO sin zona; `fileHashNote` es "Sin hash disponible" si no hay huella; `message` no se muestra; esta HU solo usa `workflowStatus`, el resto queda tipado para HU-41), importando `WorkflowStatus` de `./workflow-status.model`, con comentarios en español
- [X] T003 [P] Añadir a `DocumentDetailResponse` en `src/app/core/models/document-detail.model.ts` el campo opcional `canApprove?: boolean` con el comentario "El servidor indica si el usuario actual puede aprobar o devolver el documento ahora; se calcula en cada consulta. Ausente con un servidor anterior: equivale a `false` (HU-37)."
- [X] T004 Añadir a `src/app/core/services/documents.service.ts` el método `approve(id: number, body: ApproveDocumentRequest): Observable<ApproveDocumentResponse>` que hace `this.http.post<ApproveDocumentResponse>(`${environment.apiBaseUrl}/documents/${id}/approve`, body)` (depende de T002)
- [X] T005 [P] Añadir a `src/app/core/services/api-services.spec.ts` un caso para `approve`: método POST, URL `${environment.apiBaseUrl}/documents/48/approve` y cuerpo `{ comment: 'Conforme' }` y `{ comment: null }` tal cual (depende de T004)
- [X] T006 Añadir a `src/app/core/auth/permissions.ts` `export function canApproveDocument(doc: Pick<DocumentDetailResponse, 'workflowStatus' | 'canApprove'>): boolean` que devuelve `doc.workflowStatus === 'IN_REVIEW' && doc.canApprove === true`, con JSDoc en español: "Aprobar lo decide el servidor (permiso vigente, no autor, sensibilidad) con `canApprove`; aquí solo se obedece y se exige En revisión (HU-37)." (depende de T003)
- [X] T007 [P] Añadir a `src/app/core/auth/permissions.spec.ts` casos de `canApproveDocument`: `IN_REVIEW` + `true` → true; `IN_REVIEW` + `false` → false; `IN_REVIEW` sin `canApprove` → false; `DRAFT`, `APPROVED`, `ARCHIVED` y `NOT_REQUIRED` con `true` → false (depende de T006)
- [X] T008 Crear `src/app/features/documents/dialogs/dialog-document-card/dialog-document-card.component.ts` (`app-dialog-document-card`, OnPush, plantilla inline, `styleUrl`) que exporta `interface DialogDocumentSummary { id: number; title: string; fileFormat: DocumentFormat; fileSizeBytes: number; uploadedByName: string }` y recibe `document = input.required<DialogDocumentSummary>()`. La plantilla es la tarjeta que hoy está en `submit-for-review-dialog.component.html` (icono `description` con insignia del formato, título y la línea de metadatos con `i18n="@@documents.dialog.docMeta"` y `formatFileSize` de `@shared/utils/file-size`), con clases `doc-card`, `doc-card__icon`, `doc-card__badge`, `doc-card__copy`, `doc-card__title`, `doc-card__meta` e iconos `aria-hidden="true"`
- [X] T009 Crear `src/app/features/documents/dialogs/dialog-document-card/dialog-document-card.component.scss` moviendo desde `submit-for-review-dialog.component.scss` los bloques `.dialog__doc-card`, `.dialog__doc-icon`, `.dialog__doc-badge`, `.dialog__doc-copy`, `.dialog__doc-title`, `.dialog__doc-meta` y el `gap` de `@include bp.sm`, renombrados a las clases de T008; `:host { display: block; margin-top: var(--space-4); }` sustituye al `margin-top` de la tarjeta (depende de T008)
- [X] T010 [P] Crear `src/app/features/documents/dialogs/dialog-document-card/dialog-document-card.component.spec.ts`: con `fixture.componentRef.setInput('document', …)` muestra el título, la insignia del formato y la línea "PDF · 1,2 MB · subido por Ana Pérez" (usar el tamaño que devuelva `formatFileSize`) (depende de T008)
- [X] T011 Refactorizar el diálogo de HU-35 para usar la tarjeta: en `src/app/features/documents/dialogs/submit-for-review-dialog/submit-for-review-dialog.component.html` sustituir el bloque `.dialog__doc-card` por `<app-dialog-document-card [document]="data.document" />`; en el `.ts` tipar `SubmitForReviewDialogData.document` como `DialogDocumentSummary`, importar el componente y quitar `formatSize` si deja de usarse; en el `.scss` borrar los bloques movidos en T009 (actualizar su comentario de cabecera); en `submit-for-review-dialog.component.spec.ts` cambiar el selector `.dialog__doc-meta` por `.doc-card__meta`. Las specs de HU-35 deben seguir en verde (depende de T008, T009)

**Checkpoint**: modelo, servicio, permiso y tarjeta listos; el diálogo de HU-35 se ve igual

---

## Phase 3: User Story 1 - El aprobador da su visto bueno desde la ficha (Priority: P1) 🎯 MVP

**Goal**: el aprobador abre la ficha de un documento En revisión, aprueba con comentario opcional y
ve el estado "Aprobado" sin recargar.

**Independent Test**: ficha con `workflowStatus: 'IN_REVIEW'` y `canApprove: true` → "Aprobar" →
comentario → confirmar → toast "Documento aprobado", etiqueta Aprobado, sin botón, sin pedir de nuevo
el archivo.

### Tests for User Story 1

- [X] T012 [P] [US1] Crear `src/app/features/documents/dialogs/approve-document-dialog/approve-document-dialog.component.spec.ts` con `DocumentsService` y `NotificationService` simulados: muestra título, mensaje, tarjeta (`app-dialog-document-card`) y contador `0/1000`; confirmar sin comentario llama `approve(48, { comment: null })`; un comentario `'  Conforme  '` se envía como `'Conforme'`; uno solo de espacios se envía como `null`; con 1001 caracteres no recortados el botón confirmar está deshabilitado y con 1000 habilitado; durante la petición el botón tiene `loading`, Cancelar está deshabilitado y `disableClose` es `true`; un 200 muestra el toast de éxito y cierra con `{ kind: 'approved', response }`; Cancelar cierra con `undefined`
- [X] T013 [P] [US1] Ampliar `src/app/features/documents/document-detail/document-detail.component.spec.ts`: con `IN_REVIEW` y `canApprove: true` la cabecera muestra "Aprobar" (primario, icono `task_alt`) después de Descargar y Descargar es `secondary`; al pulsarlo abre `ApproveDocumentDialogComponent` con `DIALOG_MD` y `data.document` (`id`, `title`, `fileFormat`, `fileSizeBytes`, `uploadedByName`); con resultado `approved` la etiqueta pasa a Aprobado, desaparecen "Aprobar" y el dato "Enviado a revisión", y `getById` y `getViewBlob` no se vuelven a llamar; con `undefined` nada cambia
- [X] T014 [P] [US1] Añadir a `e2e/documents.spec.ts` (API simulada, reutilizando el helper `detailBody` o uno equivalente con `canApprove`) un caso: ficha `IN_REVIEW` con `canApprove: true` → "Aprobar" → escribir comentario → confirmar; la ruta `**/api/documents/{id}/approve` responde 200 con el cuerpo del contrato y comprueba que el cuerpo enviado lleva el comentario; se ve el toast "Documento aprobado", la etiqueta Aprobado y ya no está el botón

### Implementation for User Story 1

- [X] T015 [US1] Crear `src/app/features/documents/dialogs/approve-document-dialog/approve-document-dialog.component.ts` (`app-approve-document-dialog`, OnPush, `templateUrl`, `styleUrl`) siguiendo `submit-for-review-dialog.component.ts`: exporta `interface ApproveDocumentDialogData { document: DialogDocumentSummary }` y `type ApproveDocumentDialogResult = { kind: 'approved'; response: ApproveDocumentResponse } | { kind: 'conflict' }` (`undefined` al cancelar); signals `comment`, `loading`, `errorMessage`, `errorBlocksAction`; computed `commentLength`, `commentTooLong` (`comment().trim().length > MAX_APPROVE_COMMENT_LENGTH`), `actionDisabled = loading || errorBlocksAction || commentTooLong`; `confirm()` pone `loading`, `disableClose = true`, envía `{ comment: this.comment().trim() || null } satisfies ApproveDocumentRequest` con `DocumentsService.approve`, y en éxito muestra `notifications.success` con `@@documents.approve.toast.successTitle` / `successDescription` y cierra con `approved`; en error restablece `loading` y `disableClose` y llama `handleError` (T023, de momento solo `default` con el mensaje genérico) (depende de T004, T008)
- [X] T016 [US1] Crear `src/app/features/documents/dialogs/approve-document-dialog/approve-document-dialog.component.html` con el esqueleto de `submit-for-review-dialog.component.html`: `<app-alert variant="error">` si hay `errorMessage()`; cabecera con icono `task_alt` en `.dialog__icon--primary`, título `@@documents.approve.dialog.title` (`mat-dialog-title`) y mensaje `@@documents.approve.dialog.message`; `<app-dialog-document-card [document]="data.document" />`; campo con `<label for="approve-comment">` (`@@documents.approve.dialog.commentLabel` + `@@common.optional`), contador `{{ commentLength() }}/{{ maxCommentLength }}` con `field__counter--over` si `commentTooLong()` y `aria-hidden="true"`, `textarea#approve-comment` con `rows="4"`, `[attr.maxlength]`, `[value]`, `[disabled]="loading()"` y `(input)`; acciones Cancelar (`@@common.cancel`, secundario, deshabilitado mientras carga) y "Aprobar" (`@@documents.approve.action`, primario, icono `task_alt` `aria-hidden`, `[loading]`, `[disabled]="actionDisabled()"`) (depende de T015)
- [X] T017 [US1] Crear `src/app/features/documents/dialogs/approve-document-dialog/approve-document-dialog.component.scss` con lo que queda en `submit-for-review-dialog.component.scss` tras T011 (variables `:host` del diálogo, `.dialog { overflow-x: clip }`, `.dialog__icon` y `--primary`, el bloque del campo renombrado a `.dialog__comment` con `margin-top: var(--space-5)` y el ajuste `bp.sm` del icono y el título); solo tokens (depende de T016)
- [X] T018 [US1] En `src/app/features/documents/document-detail/document-detail.component.ts`: computed `canApprove = computed(() => { const meta = this.metadata(); return meta !== null && canApproveDocument(meta); })`; `downloadVariant` pasa a `secondary` si `this.canSubmit() || this.canApprove()`; método `onApprove()` que abre `ApproveDocumentDialogComponent` con `...DIALOG_MD` y `data.document` construido como en `onSendToReview`, y en `afterClosed()` (con `takeUntilDestroyed`): `approved` → `this.metadata.update((m) => m && { ...m, workflowStatus: result.response.workflowStatus, canApprove: false })`; `conflict` → `this.load$.next(this.docId)`; JSDoc en español citando research R6 (depende de T006, T015)
- [X] T019 [US1] En `src/app/features/documents/document-detail/document-detail.component.html`, después del bloque `@if (canSubmit())`, añadir `@if (canApprove()) { <app-button class="header-actions-buttons" variant="primary" (click)="onApprove()"><mat-icon>task_alt</mat-icon><span i18n="@@documents.approve.action">Aprobar</span></app-button> }` (depende de T018)

**Checkpoint**: US1 funcional; T012–T014 en verde

---

## Phase 4: User Story 2 - Solo quien puede aprobar ve la acción (Priority: P1)

**Goal**: la acción aparece solo cuando el servidor lo indica, nunca al autor ni sin permiso.

**Independent Test**: ficha En revisión con `canApprove` `true`, `false` y ausente, y fichas en otros
estados con `canApprove: true`: solo el primer caso muestra la acción.

### Tests for User Story 2

- [X] T020 [P] [US2] Ampliar `src/app/features/documents/document-detail/document-detail.component.spec.ts`: "Aprobar" NO aparece con `IN_REVIEW` y `canApprove: false`, con `IN_REVIEW` sin `canApprove`, ni con `DRAFT`, `APPROVED`, `ARCHIVED` o `NOT_REQUIRED` aunque `canApprove` sea `true`; en esos casos Descargar sigue `primary` (salvo `DRAFT` con `canSubmit`); con un usuario ADMIN y `canApprove: false` tampoco aparece (el rol no otorga la acción); con un documento `NOT_REQUIRED` la cabecera es la misma que antes de la HU (FR-013) (depende de T018, T019)

### Implementation for User Story 2

- [X] T021 [US2] Revisar que ninguna plantilla ni componente decide la acción con `role`, `isAdmin` ni `currentUser` y que `canApproveDocument` es el único punto de decisión; si T020 revela un caso no cubierto, corregirlo en `src/app/core/auth/permissions.ts` o `document-detail.component.ts` (depende de T020)

**Checkpoint**: visibilidad cubierta por tests para todos los estados

---

## Phase 5: User Story 3 - Errores de la aprobación (Priority: P2)

**Goal**: cada rechazo del servidor se explica y la ficha no queda mostrando un estado falso.

**Independent Test**: simular 409, 403, 404, 400 y error de red y comprobar el mensaje y el estado de
la ficha.

### Tests for User Story 3

- [X] T022 [P] [US3] Ampliar `approve-document-dialog.component.spec.ts`: 409 → `notifications.error` con `@@documents.approve.toast.conflictTitle` / `conflictDescription` y cierre con `{ kind: 'conflict' }`; 403 → alerta "No tiene permisos para aprobar este documento." y confirmar deshabilitado; 404 → alerta de no encontrado y confirmar deshabilitado; 400 y error de red (status 0) y 500 → alerta "No fue posible aprobar el documento. Intente nuevamente.", el comentario escrito se conserva y confirmar vuelve a estar habilitado; 401 → sin alerta y `loading` en `false`; en todos los errores `disableClose` vuelve a `false` (depende de T015)
- [X] T023 [P] [US3] Ampliar `document-detail.component.spec.ts`: con resultado `conflict`, `getById` se vuelve a llamar con el id y la ficha muestra el estado de la nueva respuesta (p. ej. `APPROVED` sin "Aprobar") (depende de T018)
- [X] T024 [P] [US3] Añadir a `e2e/documents.spec.ts` un caso: la primera consulta de la ficha devuelve `IN_REVIEW` con `canApprove: true`; `POST …/approve` responde 409 y cambia el estado simulado a `APPROVED` con `canApprove: false`; tras confirmar se ve el toast de conflicto y la ficha recargada en Aprobado sin el botón

### Implementation for User Story 3

- [X] T025 [US3] Completar `handleError(err: HttpErrorResponse)` en `approve-document-dialog.component.ts` con un `switch (err.status)` como el de `submit-for-review-dialog.component.ts`: `Conflict` → toast de error con los IDs de conflicto y `close({ kind: 'conflict' })`; `Forbidden` → `errorMessage` `@@documents.approve.error.forbidden` y `errorBlocksAction = true`; `NotFound` → `@@documents.approve.error.notFound` y `errorBlocksAction = true`; `Unauthorized` → nada (lo gestiona el interceptor, API-02); `default` → `@@documents.approve.error.generic` y `errorBlocksAction = false`. Comentario: "El comentario no se limpia en ningún caso, para poder reintentar (FR-008)." (depende de T015)

**Checkpoint**: todas las historias funcionales y cubiertas

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T026 Ejecutar `npm run extract-i18n` (sin avisos) y en `src/locale/messages.en.xlf` añadir las traducciones de todos los IDs de la tabla, renombrar la unidad `documents.submit.dialog.docMeta` a `documents.dialog.docMeta` y borrar la antigua, con los placeholders tal como los genere la extracción
- [X] T027 [P] Añadir a `CHANGELOG.md`, en `## [1.2.0] - YYYY-MM-DD` → `### Added`, la entrada de la HU-37 en español: acción "Aprobar" en la cabecera de la ficha solo cuando el servidor indica que el usuario puede aprobar (`canApprove`, regla en `canApproveDocument`), diálogo `app-approve-document-dialog` con comentario opcional de hasta 1000 caracteres, la ficha pasa a "Aprobado" sin recargar el visor, recarga automática si otro usuario ya lo procesó, errores explicados en el diálogo; y en `### Changed`, la tarjeta del documento de los diálogos del flujo extraída a `app-dialog-document-card`
- [X] T028 [P] Revisar con `npm run check:styles` los SCSS nuevos o tocados (`dialog-document-card.component.scss`, `approve-document-dialog.component.scss`, `submit-for-review-dialog.component.scss`) y corregir literales
- [X] T029 Ejecutar las puertas de calidad: `npm run lint`, `npm run test:ci` (umbrales de cobertura sin bajar), `npm run build`, `npm run format:check` y `npm run e2e:ci`; si `npm run e2e` (capturas, local en Windows) cambia por la HU, revisar que el cambio sea intencionado antes de actualizar con `--update-snapshots`
- [X] T030 Recorrer la validación manual de `specs/006-approve-document/quickstart.md` (pasos 1–8) cuando el backend publique `canApprove` en la ficha, y anotar cualquier desviación

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias
- **Foundational (Phase 2)**: tras Setup; bloquea todas las historias. T011 (refactor de HU-35) debe
  quedar en verde antes de seguir
- **US1 (Phase 3)**: tras Foundational; crea el diálogo y la acción
- **US2 (Phase 4)**: tras US1 (T018, T019); solo añade tests y revisión
- **US3 (Phase 5)**: tras US1 (T015, T018); T025 completa el `handleError` de T015
- **Polish (Phase 6)**: al final

### Within Each User Story

- Los tests se escriben primero y deben fallar antes de implementar
- Modelo → servicio → componente (TS) → plantilla → estilos

### Parallel Opportunities

- T002 y T003; T005, T007 y T010 tras sus implementaciones
- Tests de US1 (T012, T013, T014) entre sí
- T022, T023 y T024 (US3)
- US2 y US3 entre sí tras US1 (comparten `document-detail.component.spec.ts`: coordinar)
- T027 y T028 en Polish

---

## Parallel Example: User Story 1

```bash
# Tests de US1 a la vez (archivos distintos):
Task: "T012 Crear approve-document-dialog.component.spec.ts"
Task: "T013 Ampliar document-detail.component.spec.ts (HU-37)"
Task: "T014 E2E de la aprobación desde la ficha en e2e/documents.spec.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Fases 1 y 2
2. Fase 3 (US1): diálogo y aprobación desde la ficha
3. **Parar y validar**: el aprobador aprueba y la ficha refleja Aprobado

### Incremental Delivery

1. US1 → aprobación desde la ficha
2. US2 → cobertura de visibilidad
3. US3 → errores y conflicto con recarga
4. Polish → i18n, CHANGELOG, puertas de calidad y validación manual (esta, con el backend
   publicado)

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- No hacer commit ni push sin que el usuario lo pida
- No bajar umbrales de cobertura ni subir presupuestos de `angular.json`
- Despliegue: la HU-37 va en la entrega 1.2.0 junto con HU-33, HU-35, HU-38 y HU-40, y necesita el
  backend con `canApprove`; no se publica sola
