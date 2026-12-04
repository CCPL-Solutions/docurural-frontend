---

description: "Tareas de implementación de la HU-40 (restricciones de edición y eliminación según el estado del flujo)"
---

# Tasks: Restricciones de edición y eliminación según el estado del flujo (HU-40)

**Input**: documentos de diseño en `specs/008-workflow-edit-restrictions/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/documents-api.md,
quickstart.md

**Tests**: incluidos. La constitución (CAL-07, CAL-08) exige specs junto al archivo y E2E de los
flujos críticos. Patrón zoneless: _act → `await fixture.whenStable()` → assert_.

**Organization**: tareas agrupadas por historia de usuario (US1–US4 de spec.md).

**Dependencias externas**: un ajuste en `docurural-backend` (rama `feature/hu-40`, spec
`009-workflow-edit-restrictions`), acordado el 2026-12-03: los rechazos del motivo del cambio
deben llegar en `fieldErrors.changeReason` (Phase 1, T001–T002). El resto del contrato ya está
implementado.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivo distinto, sin dependencias pendientes)
- **[Story]**: historia a la que pertenece (US1…US4)
- Rutas relativas a la raíz de `docurural-frontend`, salvo las de Phase 1 (`docurural-backend/`)

## Reglas que aplican a todas las tareas

- Textos de interfaz en español, tratando de usted, con `i18n="@@id"` o
  `` $localize`:@@id:Texto` `` y los IDs de la tabla siguiente. Oraciones con punto final; títulos,
  etiquetas, botones, placeholders y tooltips sin él (CAL-01, CAL-02). Nada de texto en ternarios
  de bindings: los textos del aviso salen de un `computed` con `$localize`.
- Colores, tamaños, espaciados y radios solo con tokens de `src/styles/_tokens.scss`; media
  queries con `bp.*` (UI-01, UI-03, UI-09). Aviso y campo con `--text-base` (UI-08).
- Las reglas de qué acción se ofrece viven SOLO en `src/app/core/auth/permissions.ts`
  (`canEditDocumentMetadata`, `canDeleteDocument(role, workflowStatus)`), comparando ids (RUT-02,
  RUT-03, research R1). Ningún componente compara estados y roles por su cuenta para decidir
  acciones.
- Los mensajes del backend NO se muestran en los conflictos: se usan textos propios. Los
  `fieldErrors` del 400 se aplican con `applyFieldErrors` (API-03, research R5).
- Errores HTTP por `err.status` y `fieldErrorsOf`/`toApiError`; prohibido `err.error` (API-01). El
  401 no se trata (API-02). Suscripciones con `takeUntilDestroyed(this.destroyRef)` (EST-02).
- Los documentos Sin flujo (y los de estado desconocido o ausente) se ven y se comportan
  exactamente como hoy (FR-018). La ficha NO ofrece "Eliminar" (research R8). No se muestra el
  historial (HU-41) ni se añade reemplazo de archivo (HU-34).

### Matriz de reglas (data-model.md)

| Estado | Editar metadatos | Motivo | Eliminar | Aviso en la ficha |
|--------|------------------|--------|----------|-------------------|
| `NOT_REQUIRED` / desconocido | `canEditDocument` (HU-13) | No | ADMIN | Ninguno |
| `DRAFT` | `canEditDocument` (HU-13) | No | ADMIN | Ninguno |
| `IN_REVIEW` | Nadie | — | Nadie | `lock.title` + `lock.inReview` |
| `APPROVED` | Solo ADMIN | Obligatorio | Nadie | ADMIN: `lock.approvedAdmin.title` + `lock.approvedAdmin`. Resto: `lock.title` + `lock.approved` |
| `ARCHIVED` | Nadie | — | Nadie | `lock.title` + `lock.archived` |

### IDs de i18n

| ID | Texto (es) | Texto (en) |
|----|------------|------------|
| `@@documents.lock.title` | Bloqueado | Locked |
| `@@documents.lock.inReview` | El documento está en revisión y no puede modificarse. | The document is under review and cannot be modified. |
| `@@documents.lock.approved` | El documento está aprobado y no puede modificarse. Solo un administrador puede corregir sus metadatos indicando un motivo. | The document is approved and cannot be modified. Only an administrator can correct its metadata by stating a reason. |
| `@@documents.lock.archived` | El documento está archivado y no puede modificarse. | The document is archived and cannot be modified. |
| `@@documents.lock.approvedAdmin.title` | Documento aprobado | Approved document |
| `@@documents.lock.approvedAdmin` | El archivo no puede modificarse. Puede corregir sus metadatos indicando un motivo del cambio. | The file cannot be modified. You can correct its metadata by stating a reason for the change. |
| `@@documents.edit.approvedWarning` | Este documento está aprobado. El cambio quedará registrado en su historial con el motivo. | This document is approved. The change will be recorded in its history along with the reason. |
| `@@documents.form.changeReason.label` | Motivo del cambio | Reason for the change |
| `@@documents.form.changeReason.placeholder` | Explique por qué corrige el documento aprobado | Explain why you are correcting the approved document |
| `@@documents.form.changeReason.required` | Debe indicar el motivo del cambio. | You must state the reason for the change. |
| `@@documents.form.changeReason.minLength` | El motivo del cambio debe tener al menos ${MIN_CHANGE_REASON_LENGTH}:min: caracteres. | The reason for the change must be at least {min} characters long. |
| `@@documents.form.changeReason.maxLength` | El motivo del cambio no puede superar los ${MAX_CHANGE_REASON_LENGTH}:max: caracteres. | The reason for the change cannot exceed {max} characters. |
| `@@documents.edit.toast.conflictTitle` | No se pudieron guardar los cambios | The changes could not be saved |
| `@@documents.edit.toast.conflictDescription` | El documento cambió de estado y ya no puede modificarse. La pantalla se actualizó con su estado actual. | The document changed status and can no longer be modified. The screen was updated with its current status. |
| `@@documents.delete.toast.conflictTitle` | No se pudo eliminar el documento | The document could not be deleted |
| `@@documents.delete.toast.conflictDescription` | Solo se pueden eliminar documentos en borrador o sin flujo de aprobación. El listado se actualizó con su estado actual. | Only draft documents or documents without an approval workflow can be deleted. The list was updated with its current status. |

En la columna en, `{min}`/`{max}` son los placeholders `<x id="min"/>`/`<x id="max"/>` del XLF.

---

## Phase 1: Setup (ajuste previo en `docurural-backend`)

**Purpose**: que los tres rechazos del motivo del cambio lleguen en `fieldErrors.changeReason`
(research R5 del frontend; hoy "obligatorio" y "mínimo" llegan como `BusinessRuleException` sin
`fieldErrors`, research R10 del backend). Se hace en la rama `feature/hu-40` del backend, que tiene
cambios sin confirmar de la spec 009: no descartarlos.

- [X] T001 En `docurural-backend`: crear `src/main/java/co/edu/docurural/shared/exception/FieldValidationException.java` (`RuntimeException` con `field` y `message`, comentario en español); añadir en `src/main/java/co/edu/docurural/shared/exception/GlobalExceptionHandler.java` un `@ExceptionHandler(FieldValidationException.class)` que responda 400 con `ApiErrorResponseDto.ofValidation(400, "Bad Request", resolve("error.validation"), Map.of(ex.getField(), ex.getMessage()))`, igual que `MethodArgumentNotValidException`; y en `src/main/java/co/edu/docurural/document/service/DocumentCommandServiceImpl.java#requireChangeReasonIfApproved` lanzar `new FieldValidationException("changeReason", messageResolver.get("document.change-reason.required"))` y `new FieldValidationException("changeReason", messageResolver.get("document.change-reason.min", MIN_CHANGE_REASON_LENGTH))` en lugar de `BusinessRuleException(INVALID_ARGUMENT, …)`. Actualizar las pruebas afectadas en `src/test/java/co/edu/docurural/document/service/DocumentCommandServiceTest.java` y las de controlador/integración de la edición que comprueben el 400 del motivo (deben verificar `fieldErrors.changeReason`), y añadir una prueba del handler. Ejecutar `./mvnw clean verify` en verde.
- [X] T002 En `docurural-backend`: documentar el cambio en `specs/009-workflow-edit-restrictions/contracts/documents-api.md` (tabla de errores: los dos 400 del motivo pasan a `fieldErrors.changeReason`), `specs/009-workflow-edit-restrictions/research.md` (R4 y R10), `docs/api-rest.md` (edición de documento) y la entrada de la HU-40 en `CHANGELOG.md`.

**Checkpoint**: `PUT /documents/{id}` de un documento `APPROVED` como ADMIN sin motivo responde
400 con `fieldErrors.changeReason = "Debe indicar el motivo del cambio"`.

---

## Phase 2: Foundational (bloquea todas las historias)

**Purpose**: predicados, reglas, constantes, mensajes y el input de icono de `app-alert`.

- [X] T003 [P] En `src/app/core/models/workflow-status.model.ts` añadir `isEditLockedStatus(value: unknown): boolean` (`true` solo para `IN_REVIEW`, `APPROVED`, `ARCHIVED`) y `requiresChangeReason(value: unknown): boolean` (`true` solo para `APPROVED`), con comentario en español; desconocido o ausente → `false`. Casos en `src/app/core/models/workflow-status.model.spec.ts` para los cinco estados, `undefined` y un valor desconocido.
- [X] T004 [P] En `src/app/core/auth/permissions.ts` añadir `canEditDocumentMetadata(role, currentUserId, uploadedById, workflowStatus)` = `canEditDocument(role, currentUserId, uploadedById)` && (`workflowStatus` es `NOT_REQUIRED` o `DRAFT` o no es un estado conocido según `isWorkflowStatus`, o es `APPROVED` con `isAdmin(role)`); y cambiar `canDeleteDocument(role)` a `canDeleteDocument(role, workflowStatus)` = `isAdmin(role)` && (`NOT_REQUIRED`, `DRAFT` o estado desconocido). No tocar `canEditDocument` ni `canSubmitForReview`. Para mantener la compilación, pasar el estado en los usos existentes: `src/app/features/documents/document-list/components/document-row-actions.component.ts` (`this.doc().workflowStatus`) y `src/app/features/documents/document-list/document-list.component.ts` (convertir el `computed` `canDelete` en método `canDelete(doc: Document)` y usarlo en `document-list.component.html` como `canDelete(doc)`). Casos en `src/app/core/auth/permissions.spec.ts`: la matriz completa para ADMIN, EDITOR autor, EDITOR no autor, READER y `currentUserId` nulo, en los cinco estados.
- [X] T005 [P] En `src/app/core/models/update-document.model.ts` añadir `export const MIN_CHANGE_REASON_LENGTH = 10;`, `export const MAX_CHANGE_REASON_LENGTH = 500;` y el campo opcional `changeReason?: string` en `UpdateDocumentMetadataRequest`, con comentario "Solo si el documento está Aprobado (HU-40); recortado".
- [X] T006 [P] En `src/app/shared/components/alert/alert.component.ts` añadir `readonly icon = input<string | null>(null);` y que `iconName` devuelva `this.icon()` si no es `null`, y si no el icono de la variante (sin cambiar el comportamiento actual). Crear `src/app/shared/components/alert/alert.component.spec.ts` con: icono por variante, icono personalizado, título opcional y proyección del contenido.
- [X] T007 En `src/app/features/documents/dialogs/document-form.messages.ts` añadir `changeReason: { required, minlength, maxlength }` con los IDs `@@documents.form.changeReason.*` de la tabla (`required` antes de `minlength`), interpolando `MIN_CHANGE_REASON_LENGTH`/`MAX_CHANGE_REASON_LENGTH` de T005. Depende de T005.

**Checkpoint**: `npm run lint` y `npm run test:ci` en verde; la interfaz no cambia todavía salvo
"Eliminar", que ya se oculta fuera de Borrador y Sin flujo.

---

## Phase 3: User Story 1 - La interfaz solo ofrece lo que el estado permite (Priority: P1) 🎯 MVP

**Goal**: "Editar metadatos" y "Eliminar" solo aparecen donde el servidor los acepta (FR-001,
FR-002, FR-003).

**Independent Test**: con un documento en cada estado, abrir la ficha y el listado (escritorio y
móvil) como ADMIN, EDITOR autor, EDITOR no autor y READER, y comparar con la matriz.

- [X] T008 [P] [US1] En `src/app/features/documents/document-list/components/document-row-actions.component.ts` cambiar `canEdit` a `canEditDocumentMetadata(this.role(), this.currentUserId(), this.doc().uploadedById, this.doc().workflowStatus)`. Casos en `document-row-actions.component.spec.ts`: Editar y Eliminar visibles u ocultos según la matriz (ADMIN en los cinco estados; EDITOR autor en Borrador y Aprobado; Sin flujo igual que hoy).
- [X] T009 [P] [US1] En `src/app/features/documents/document-list/document-list.component.ts` cambiar el método `canEdit(doc)` a `canEditDocumentMetadata(this.role(), this.currentUser()?.id, doc.uploadedById, doc.workflowStatus)`; en `document-list.component.html` (tarjeta móvil) mostrar el botón "Más opciones" si `canEdit(doc) || canDelete(doc)`, la opción "Editar" con `@if (canEdit(doc))` y "Eliminar" con `@if (canDelete(doc))`, cada una por separado (research R7).
- [X] T010 [P] [US1] En `src/app/features/documents/document-detail/document-detail.component.ts` cambiar el computed `canEdit` a `canEditDocumentMetadata(user.role, user.id, meta.uploadedBy.id, meta.workflowStatus)`. Casos en `document-detail.component.spec.ts`: "Editar metadatos" visible u oculto según la matriz, y que deja de mostrarse tras un envío a revisión exitoso sin recargar.

**Checkpoint**: US1 funciona y se valida sola.

---

## Phase 4: User Story 2 - La ficha explica por qué el documento no se puede modificar (Priority: P1)

**Goal**: aviso "Bloqueado" con motivo, y texto adaptado para el ADMIN en Aprobado (FR-004, FR-005,
FR-016).

**Independent Test**: abrir la ficha de cada estado como ADMIN, EDITOR y READER, también en móvil, y
comprobar presencia y textos del aviso.

- [X] T011 [US2] En `src/app/features/documents/document-detail/document-detail.component.ts` añadir `interface LockNotice { title: string; message: string }` y un `computed` `lockNotice(): LockNotice | null` que, con `metadata()` y `auth.currentUser()`, devuelva `null` si `!isEditLockedStatus(meta.workflowStatus)`; para `APPROVED` con `isAdmin(user.role)`, `{ title: lock.approvedAdmin.title, message: lock.approvedAdmin }`; si no, `{ title: lock.title, message }` con `lock.inReview`, `lock.approved` o `lock.archived` (textos con `$localize` de la tabla). Importar `AlertComponent`. En `document-detail.component.html`, dentro de la rama `@else if (metadata())` y antes de `<section class="doc-detail">`, renderizar `@if (lockNotice(); as notice) { <app-alert class="doc-detail__lock" variant="info" icon="lock" [title]="notice.title">{{ notice.message }}</app-alert> }`. En `document-detail.component.scss`, separación inferior del aviso con un token `--space-*`. Casos en `document-detail.component.spec.ts`: sin aviso en Sin flujo y Borrador; texto por estado para EDITOR y READER; texto adaptado para ADMIN en Aprobado; el aviso aparece tras enviar a revisión y cambia tras aprobar, sin recargar (US2-7). Depende de T003 y T006.

**Checkpoint**: US1 y US2 funcionan.

---

## Phase 5: User Story 3 - El ADMIN corrige un documento aprobado indicando el motivo (Priority: P1)

**Goal**: advertencia y campo "Motivo del cambio" en la edición de un documento Aprobado, con la
validación de HU-38 (FR-006 a FR-010).

**Independent Test**: como ADMIN, editar un Aprobado probando vacío, espacios, 9 y 10 caracteres;
comprobar mensajes, contador, cuerpo enviado y que en Borrador/Sin flujo no hay campo.

- [X] T012 [US3] En `src/app/features/documents/dialogs/edit-document-metadata-dialog/edit-document-metadata-dialog.component.ts`: `protected readonly requiresReason = requiresChangeReason(this.data.document.workflowStatus);`; añadir al `fb.nonNullable.group` el control `changeReason: ['', [trimmedRequired(), trimmedMinLength(MIN_CHANGE_REASON_LENGTH), Validators.maxLength(MAX_CHANGE_REASON_LENGTH)]]`; en `ngOnInit`, deshabilitarlo (`disable({ emitEvent: false })`) si `!requiresReason`; en `unlockForm()`, volver a deshabilitarlo si `!requiresReason` (como la sensibilidad bloqueada); un signal de longitud para el contador (`toSignal` de `valueChanges`, como `titleLen`); exponer `maxChangeReasonLength`; y en `onSubmit` añadir `...(this.requiresReason ? { changeReason: raw.changeReason.trim() } : {})` al payload `satisfies UpdateDocumentMetadataRequest`. El control y el cuerpo no cambian nada en Borrador ni Sin flujo. Depende de T003, T005, T007.
- [X] T013 [US3] En `edit-document-metadata-dialog.component.html`: si `requiresReason`, `<app-alert variant="warning" class="dialog-alert">` con `@@documents.edit.approvedWarning` justo después de la cabecera (antes del bloque del archivo, y debajo de `submitError` si lo hay); y, al final de `.dialog-fields` (después de Descripción), un campo con el mismo marcado que Descripción: `<label for="edit-changeReason">` con `@@documents.form.changeReason.label` y asterisco de obligatorio, contador `{{ changeReasonLen() }}/{{ maxChangeReasonLength }}`, `<textarea id="edit-changeReason" formControlName="changeReason" rows="3" [maxlength]="maxChangeReasonLength">` con placeholder `@@documents.form.changeReason.placeholder`, `aria-required`, `aria-invalid` (solo si inválido y tocado) y `aria-describedby="edit-changeReason-error"`, y `<app-field-error [control]="form.controls.changeReason" [messages]="messages.changeReason" errorId="edit-changeReason-error" />`. Estilos en `edit-document-metadata-dialog.component.scss` solo si hacen falta, con tokens.
- [X] T014 [US3] Crear `src/app/features/documents/dialogs/edit-document-metadata-dialog/edit-document-metadata-dialog.component.spec.ts` (con `DocumentsService` y `NotificationService` simulados, categorías activas simuladas y `MatDialogRef` espía), con casos: (a) Borrador y Sin flujo: sin advertencia ni campo, el cuerpo no lleva `changeReason` y se guarda como hoy; (b) Aprobado: advertencia y campo visibles; sin mensaje de error al abrir; vacío y solo espacios → "Debe indicar el motivo del cambio." al salir del campo y al guardar, sin llamada al servicio; 9 caracteres recortados → mensaje de mínimo; 10 → se envía `changeReason` recortado; `maxlength` 500 y contador; (c) 400 con `fieldErrors.changeReason` en Aprobado → mensaje bajo el campo y la ventana sigue abierta con lo escrito; (d) éxito → toast y cierre `{ kind: 'updated' }`; (e) 403 y 404 como hoy.

**Checkpoint**: US1, US2 y US3 funcionan.

---

## Phase 6: User Story 4 - Rechazos por cambio de estado con la pantalla abierta (Priority: P2)

**Goal**: conflictos de edición y eliminación con toast, cierre y recarga (FR-011 a FR-015).

**Independent Test**: simular el 409 de la edición y de la eliminación, y el 400 en
`fieldErrors.changeReason` sin campo de motivo, y comprobar toast, cierre y recarga.

- [X] T015 [US4] En `edit-document-metadata-dialog.component.ts`: cambiar `EditDocumentMetadataDialogResult` a `{ kind: 'updated'; document: UpdateDocumentMetadataResponse } | { kind: 'conflict' } | undefined`; en `handleError`, para `HttpStatusCode.Conflict` y para un 400 cuyo `fieldErrorsOf(err)` incluya `changeReason` cuando `!requiresReason` (el documento se aprobó con la ventana abierta, FR-013), llamar a `notifications.error(@@documents.edit.toast.conflictTitle, @@documents.edit.toast.conflictDescription)` y cerrar con `{ kind: 'conflict' }`; los demás 400 siguen como hoy. Casos en `edit-document-metadata-dialog.component.spec.ts`: 409 en cualquier estado → toast y `conflict`; 400 `changeReason` en Borrador → `conflict`; 400 de otro campo → `applyFieldErrors` sin cerrar. Depende de T012.
- [X] T016 [US4] En `src/app/features/documents/document-detail/document-detail.component.ts#onEdit`, recargar con `this.load$.next(this.docId)` si `result?.kind === 'updated' || result?.kind === 'conflict'`; en `src/app/features/documents/document-list/document-list.component.ts#onEdit`, llamar a `this.loadDocuments()` en ambos casos. Caso en `document-detail.component.spec.ts`: un cierre con `conflict` vuelve a pedir el documento. Depende de T015.
- [X] T017 [P] [US4] En `src/app/features/documents/document-list/components/delete-document-dialog/delete-document-dialog.component.ts`: cambiar `DeleteDocumentDialogResult` a `type DeleteDocumentDialogResult = { kind: 'deleted'; documentId: number; message: string } | { kind: 'conflict' };` (el éxito cierra con `{ kind: 'deleted', documentId: res.id, message: res.message }`); inyectar `NotificationService`; en `handleError`, el caso `HttpStatusCode.Conflict` llama a `notifications.error(@@documents.delete.toast.conflictTitle, @@documents.delete.toast.conflictDescription)` y cierra con `{ kind: 'conflict' }`; 403, 404 y otros como hoy. Actualizar `delete-document-dialog.component.spec.ts` (resultado con `kind`, caso 409).
- [X] T018 [US4] En `document-list.component.ts#onDelete`: si `result?.kind === 'deleted'`, toast de éxito y `reloadAfterRemoval()` como hoy; si `result?.kind === 'conflict'`, `this.loadDocuments()` (el documento sigue existiendo). Depende de T017.

**Checkpoint**: las cuatro historias funcionan.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T019 Ejecutar `npm run extract-i18n` y añadir a `src/locale/messages.en.xlf` las traducciones de la tabla de IDs; el build no debe avisar de traducciones faltantes.
- [X] T020 [P] En `e2e/documents.spec.ts`, nuevo `test.describe('Documentos: restricciones por estado (HU-40)')` siguiendo los bloques de HU-35/37/38 (API simulada): (a) documento En revisión: la ficha muestra el aviso "Bloqueado" y no ofrece "Editar metadatos", y su fila del listado como ADMIN no ofrece Editar ni Eliminar; (b) Aprobado como ADMIN: aviso adaptado, editar sin motivo muestra el error y con motivo válido envía `changeReason` y muestra el éxito; (c) conflicto al editar (409) → toast y recarga de la ficha; (d) conflicto al eliminar (409) desde el listado → toast y recarga.
- [X] T021 [P] Añadir a `CHANGELOG.md`, en `## [1.2.0]` › `### Added`, la entrada de la HU-40: acciones ocultas por estado (`canEditDocumentMetadata`, `canDeleteDocument` con estado), aviso "Bloqueado" en la ficha, motivo del cambio obligatorio al corregir un documento aprobado y tratamiento de los conflictos; indicar que requiere el backend con `fieldErrors.changeReason` (T001).
- [X] T022 Ejecutar `npm run lint`, `npm run check:styles`, `npm run test:ci`, `npm run build`, `npm run format:check` y `npm run e2e:ci` en verde, y recorrer los escenarios manuales de `specs/008-workflow-edit-restrictions/quickstart.md` contra el backend de T001. _(Automáticas en verde el 2026-12-03; escenarios manuales validados con el backend el 2026-12-04.)_

---

## Dependencies & Execution Order

- **Phase 1 (backend)**: no bloquea la escritura del frontend, pero sí su validación real de US3 y
  US4 (el 400 en `fieldErrors.changeReason`). Las specs del frontend simulan ya el contrato nuevo.
- **Phase 2**: bloquea todas las historias. T007 depende de T005.
- **US1 (Phase 3)**: tras Phase 2. T008, T009 y T010 en paralelo.
- **US2 (Phase 4)**: tras Phase 2 (T003, T006). T011 toca la ficha, igual que T010: hacerlos en
  secuencia.
- **US3 (Phase 5)**: tras Phase 2. T012 → T013 → T014.
- **US4 (Phase 6)**: T015 tras T012; T016 tras T015 (toca la ficha y el listado, en secuencia con
  T010/T011 y T009); T017 en paralelo con T015; T018 tras T017.
- **Polish**: T019 tras todos los textos; T020 y T021 en paralelo; T022 al final.

### Parallel Opportunities

```text
Phase 2:  T003 | T004 | T005 | T006   → luego T007
Phase 3:  T008 | T009 | T010
Phase 6:  T015 | T017                 → luego T016, T018
Phase 7:  T020 | T021
```

## Implementation Strategy

- **MVP**: Phase 2 + US1. Con solo eso, la interfaz deja de ofrecer acciones que el servidor
  rechaza, aunque falten el aviso y el motivo.
- **Incremental**: US2 (aviso), US3 (motivo; sin ella el ADMIN no puede corregir un Aprobado desde
  la interfaz), US4 (conflictos). La entrega 1.2.0 necesita las cuatro, más el backend de T001.
- Commit por fase con Conventional Commits en español (por ejemplo
  `feat: ocultar acciones de edición y eliminación según el estado (HU-40)`), solo cuando se pida.
