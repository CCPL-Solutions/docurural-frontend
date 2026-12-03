---

description: "Tareas de implementación de la HU-33 (carga de documento en estado Borrador)"
---

# Tasks: Carga de documento en estado Borrador (HU-33)

**Input**: documentos de diseño en `specs/004-draft-document-upload/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/documents-api.md,
quickstart.md

**Tests**: incluidos. La constitución (CAL-07, CAL-08) exige specs junto al archivo y E2E de los
flujos críticos, y el plan los detalla en research R8. Patrón zoneless: _act →
`await fixture.whenStable()` → assert_.

**Organization**: tareas agrupadas por historia de usuario (US1–US3 de spec.md).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivo distinto, sin dependencias pendientes)
- **[Story]**: historia a la que pertenece (US1…US3)
- Rutas relativas a la raíz del repositorio

## Reglas que aplican a todas las tareas

- Textos de interfaz en español, tratando de usted, con `i18n="@@id"` o
  `` $localize`:@@id:Texto` `` y los IDs de la tabla siguiente. Oraciones con punto final; títulos,
  etiquetas y botones sin él (CAL-01, CAL-02). Nada de texto en ternarios de bindings.
- Colores, tamaños, espaciados y radios solo con tokens de `src/styles/_tokens.scss`; iconos con
  `icon.size(Npx)` (UI-01, UI-09).
- **El texto del banner va en `--text-base` (16 px), como exige UI-08** (decisión confirmada por
  el usuario al pedir las tareas). Colores, borde, radio, padding e icono, como
  `app-sensitivity-inherited-banner`.
- La interfaz NO envía ni decide el estado del flujo (FR-006): la confirmación usa el
  `workflowStatus` de la respuesta, nunca el aviso del formulario (R4).
- El `message` del backend NO se muestra (CAL-02).
- Las cargas en categorías sin aprobación no cambian en nada visible (FR-007).

### IDs de i18n

| ID | Texto (es) | Texto (en) |
|----|------------|------------|
| `@@workflow.approvalRequired.banner` | Los documentos de esta categoría requieren aprobación. Se guardará como borrador y deberá enviarlo a revisión. | Documents in this category require approval. It will be saved as a draft and you will need to submit it for review. |
| `@@documents.upload.toast.draftTitle` | Documento cargado como borrador | Document uploaded as a draft |
| `@@documents.upload.toast.draftDescription` | "${title}" quedó como borrador. Envíelo a revisión cuando esté listo. | "{title}" was saved as a draft. Submit it for review when it is ready. |
| `@@documents.batch.summary.allOkDraft` | ICU sobre `summary().total`: `=1` "{success} de 1 archivo cargado como borrador." / `other` "{success} de {total} archivos cargados como borrador." | `=1` "{success} of 1 file uploaded as a draft." / `other` "{success} of {total} files uploaded as drafts." |
| `@@documents.batch.summary.partialDraft` | ICU sobre `summary().failed`: `=1` "{success} de {total} archivos cargados como borrador. 1 falló." / `other` "… {failed} fallaron." | `=1` "{success} of {total} files uploaded as drafts. 1 failed." / `other` "… {failed} failed." |
| `@@documents.batch.toast.draftDescription.one` | 1 de 1 archivo cargado como borrador. | 1 of 1 file uploaded as a draft. |
| `@@documents.batch.toast.draftDescription.other` | ${success} de ${total} archivos cargados como borrador. | {success} of {total} files uploaded as drafts. |

La fila "Borrador" del lote reutiliza `WORKFLOW_STATUS_LABELS.DRAFT` (`@@workflow.status.draft`,
ya existente), sin ID nuevo.

---

## Phase 1: Setup

**Purpose**: partir de una base en verde

- [ ] T001 Ejecutar `npm run lint`, `npm run test:ci` y `npm run build` en la rama `feature/hu-33` y anotar cualquier fallo previo antes de tocar código (no corregir fallos ajenos a la HU sin consultarlo)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: tipos que usan US2 y US3

- [ ] T002 Añadir a `UploadDocumentResponse` el campo opcional `workflowStatus?: WorkflowStatus` ("`DRAFT` o `NOT_REQUIRED` en la carga. Ausente con un servidor anterior a HU-33 → se trata como Sin flujo") y a `BatchUploadItemResult` el campo opcional `workflowStatus?: WorkflowStatus | null` ("`null` en los archivos fallidos"), importando `WorkflowStatus` de `./workflow-status.model`, con un comentario en español que cite la HU-33, en `src/app/core/models/upload-document.model.ts`

**Checkpoint**: `npm run build` compila; nada visible cambia.

---

## Phase 3: User Story 1 - Aviso al elegir una categoría que requiere aprobación (Priority: P1) 🎯 MVP

**Goal**: los dos formularios de carga muestran el banner mientras la categoría elegida tenga
`requiresApproval`.

**Independent Test**: abrir cada diálogo, alternar entre Actas (con aprobación) y Matrículas (sin
ella) y comprobar que el banner aparece solo con Actas, bajo la fila Categoría / Área.

### Tests for User Story 1

- [ ] T003 [P] [US1] Crear `src/app/shared/workflow/approval-required-banner.component.spec.ts`: renderiza el texto de `@@workflow.approvalRequired.banner`, el icono tiene `aria-hidden="true"` y el contenedor NO tiene `role="alert"`
- [ ] T004 [P] [US1] Crear `src/app/features/documents/dialogs/upload-document-dialog/upload-document-dialog.component.spec.ts` con `MatDialogRef` simulado (`close`, `disableClose`), `CategoriesService.list` simulado que devuelve una categoría activa con `requiresApproval: true` y otra con `false`, `DocumentsService` y `NotificationService` simulados y `AuthService` con un usuario EDITOR; casos de US1: sin categoría no hay `app-approval-required-banner`; con la categoría con aprobación aparece; al cambiar a la otra desaparece (cambiar el valor con `form.controls.categoryId.setValue` vía el componente, o seleccionando la opción)
- [ ] T005 [P] [US1] Crear `src/app/features/documents/document-list/components/upload-documents-batch-dialog/upload-documents-batch-dialog.component.spec.ts` con los mismos dobles que T004 (`createBatch` simulado); casos de US1: banner oculto sin categoría, visible con la categoría con aprobación y oculto al cambiar a la otra
- [ ] T006 [P] [US1] Añadir a `e2e/documents.spec.ts` el test "el diálogo de subida avisa si la categoría requiere aprobación": abrir "Subir documento", elegir "Actas" en Categoría y comprobar el texto del aviso; elegir "Matrículas" y comprobar que desaparece (los fixtures ya tienen Actas con `requiresApproval: true` y Matrículas con `false`)

### Implementation for User Story 1

- [ ] T007 [P] [US1] Crear `src/app/shared/workflow/approval-required-banner.component.ts` (selector `app-approval-required-banner`, OnPush, sin inputs, plantilla inline, `styleUrl`, `MatIconModule`): `<div class="approval-banner">` con `<mat-icon class="approval-banner__icon" aria-hidden="true">info</mat-icon>` y `<p class="approval-banner__text" i18n="@@workflow.approvalRequired.banner">…</p>`; sin `role="alert"` (R2)
- [ ] T008 [P] [US1] Crear `src/app/shared/workflow/approval-required-banner.component.scss` copiando la estructura de `src/app/shared/sensitivity/sensitivity-inherited-banner.component.scss` (flex, `gap: var(--space-2)`, `padding: var(--space-3) var(--space-3-5)`, `--color-primary-light`, borde `1px solid var(--color-primary-border)`, `--radius-md`, icono `icon.size(16px)` en `--color-primary-dark`) pero con `font-size: var(--text-base)` en el texto (UI-08); si el icono queda desalineado con 16 px, ajustar su `margin-top` con un token
- [ ] T009 [US1] En `src/app/features/documents/dialogs/upload-document-dialog/upload-document-dialog.component.ts` añadir `protected readonly approvalRequired = computed(() => this.selectedCategory()?.requiresApproval === true);` e importar `ApprovalRequiredBannerComponent` (`@shared/workflow/approval-required-banner.component`)
- [ ] T010 [US1] En `src/app/features/documents/dialogs/upload-document-dialog/upload-document-dialog.component.html` insertar `@if (approvalRequired()) { <app-approval-required-banner /> }` justo después del cierre del `<div class="field-row">` de Categoría / Área responsable y antes del campo "Fecha del documento"
- [ ] T011 [US1] En `src/app/features/documents/document-list/components/upload-documents-batch-dialog/upload-documents-batch-dialog.component.ts` añadir el mismo `approvalRequired` e importar el banner
- [ ] T012 [US1] En `src/app/features/documents/document-list/components/upload-documents-batch-dialog/upload-documents-batch-dialog.component.html` insertar `@if (approvalRequired()) { <app-approval-required-banner /> }` justo después del cierre del `<div class="field-row">` de Categoría / Área responsable; si el `gap` del contenedor no separa el banner de los campos vecinos, añadir el margen con tokens en el `.scss` del diálogo

**Checkpoint**: T003–T006 en verde; el banner se ve en ambos diálogos solo con categorías con aprobación.

---

## Phase 4: User Story 2 - Confirmación de la carga individual según el estado resultante (Priority: P1)

**Goal**: el toast de la carga individual dice "Documento cargado como borrador" cuando el servidor
devuelve `workflowStatus = DRAFT`.

**Independent Test**: simular respuestas `DRAFT`, `NOT_REQUIRED` y sin `workflowStatus` y comprobar
el toast de cada una.

### Tests for User Story 2

- [ ] T013 [US2] Ampliar `src/app/features/documents/dialogs/upload-document-dialog/upload-document-dialog.component.spec.ts` (depende de T004) con: respuesta `workflowStatus: 'DRAFT'` → `notifications.success` con "Documento cargado como borrador" y "\"[título]\" quedó como borrador. Envíelo a revisión cuando esté listo."; `NOT_REQUIRED` y ausente → "Documento cargado" y "\"[título]\" se subió correctamente."; categoría con aprobación en el formulario pero respuesta `NOT_REQUIRED` → toast actual (US2-3); el `FormData` enviado NO contiene `workflowStatus` (FR-006); en todos los casos se cierra con `{ kind: 'uploaded', document }`

### Implementation for User Story 2

- [ ] T014 [US2] En `handleSuccess` de `src/app/features/documents/dialogs/upload-document-dialog/upload-document-dialog.component.ts`: si `res.workflowStatus === 'DRAFT'`, llamar a `notifications.success` con `` $localize`:@@documents.upload.toast.draftTitle:Documento cargado como borrador` `` y `` $localize`:@@documents.upload.toast.draftDescription:"${res.title}:title:" quedó como borrador. Envíelo a revisión cuando esté listo.` ``; en otro caso, los textos actuales sin cambios. No usar `res.message` ni `approvalRequired()` (R4)

**Checkpoint**: T013 en verde.

---

## Phase 5: User Story 3 - Resultado de la carga múltiple en Borrador (Priority: P2)

**Goal**: filas "Borrador" para los archivos en Borrador; resumen y toast "cargados como borrador"
cuando todos los exitosos quedaron en Borrador.

**Independent Test**: simular lotes todo-borrador (con y sin fallidos), sin flujo y mixto, y
comprobar filas, tarjeta de resumen y toast.

### Tests for User Story 3

- [ ] T015 [US3] Ampliar `src/app/features/documents/document-list/components/upload-documents-batch-dialog/upload-documents-batch-dialog.component.spec.ts` (depende de T005), emitiendo desde `createBatch` un `HttpResponse` con el cuerpo del lote, con: (a) 2 de 2 en `DRAFT` → dos filas "Borrador", resumen "2 de 2 archivos cargados como borrador." y toast "Carga finalizada" / "2 de 2 archivos cargados como borrador."; (b) 1 de 1 en `DRAFT` → resumen y toast en singular ("1 de 1 archivo cargado como borrador."); (c) 1 `DRAFT` + 1 fallido (`workflowStatus: null`) → fila "Borrador", fila "Error" con su mensaje y resumen "1 de 2 archivos cargados como borrador. 1 falló."; (d) todos `NOT_REQUIRED` → filas "Cargado" y textos actuales; (e) mixto `DRAFT` + `NOT_REQUIRED` → cada fila con su estado y textos actuales; (f) resultados sin `workflowStatus` → filas "Cargado" y textos actuales

### Implementation for User Story 3

- [ ] T016 [US3] Añadir `workflowStatus: WorkflowStatus | null;` a `BatchFileItem` en `src/app/features/documents/document-list/components/upload-documents-batch-dialog/batch-file-item.model.ts` ("`null` al añadir el archivo y en los fallidos")
- [ ] T017 [US3] En `src/app/features/documents/document-list/components/upload-documents-batch-dialog/upload-documents-batch-dialog.component.ts`: inicializar `workflowStatus: null` al crear cada `BatchFileItem` en `onFilesSelected`; copiar `workflowStatus: result.workflowStatus ?? null` en `applyResults` (y `null` en la rama sin resultado); añadir a `summary` `allDraft` = `success > 0 && items.filter(f => f.status === 'success').every(f => f.workflowStatus === 'DRAFT')`; exponer `protected readonly draftLabel = WORKFLOW_STATUS_LABELS.DRAFT`
- [ ] T018 [US3] En `applyResults` del mismo archivo, cuando `totalSuccessful > 0` y `summary().allDraft` (calcularlo tras actualizar `files`), usar como descripción del toast `` $localize`:@@documents.batch.toast.draftDescription.one:1 de 1 archivo cargado como borrador.` `` si `body.totalReceived === 1`, o `` $localize`:@@documents.batch.toast.draftDescription.other:${body.totalSuccessful}:success: de ${body.totalReceived}:total: archivos cargados como borrador.` `` en otro caso; el título "Carga finalizada" y el caso sin `allDraft` no cambian (R5, R6)
- [ ] T019 [US3] En `src/app/features/documents/document-list/components/upload-documents-batch-dialog/upload-documents-batch-dialog.component.html`: dentro de `@case ('success')`, si `file.workflowStatus === 'DRAFT'` mostrar `check_circle` y `{{ draftLabel }}`; si no, el "Cargado" actual. En la tarjeta de resumen, en la rama `summary().failed === 0` usar `@if (summary().allDraft)` con el párrafo ICU `@@documents.batch.summary.allOkDraft` y si no el actual; en la rama parcial, igual con `@@documents.batch.summary.partialDraft` (ICU sobre `summary().failed`, como la variante actual). Iconos y clases de la tarjeta sin cambios

**Checkpoint**: T015 en verde.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T020 Ejecutar `npm run extract-i18n` y añadir a `src/locale/messages.en.xlf` las traducciones de la tabla de IDs (con `state="final"`), comprobando que no hay avisos de extracción
- [ ] T021 [P] Añadir en `CHANGELOG.md`, bajo `## [Unreleased]` → `### Added`, la entrada de la HU-33: aviso "Requiere aprobación" en los formularios de carga individual y múltiple; toast "Documento cargado como borrador"; filas "Borrador" y resumen "cargados como borrador" en la carga múltiple; componente `app-approval-required-banner`
- [ ] T022 Ejecutar `npm run lint`, `npm run check:styles`, `npm run test:ci`, `npm run build`, `npm run format:check` y `npm run e2e:ci`, y corregir lo que falle sin bajar umbrales
- [ ] T023 Ejecutar `npm run e2e` (capturas) y confirmar que las capturas existentes no cambian; si cambian, revisar con el usuario antes de regenerarlas
- [ ] T024 Recorrer los escenarios manuales de `specs/004-draft-document-upload/quickstart.md` (los que dependan del backend real, si está disponible) y anotar el resultado

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias
- **Foundational (Phase 2)**: tras Setup; bloquea US2 y US3 (US1 no la necesita)
- **US1 (Phase 3)**: tras Setup
- **US2 (Phase 4)**: tras Foundational; T013 amplía el spec de T004
- **US3 (Phase 5)**: tras Foundational; T015 amplía el spec de T005
- **Polish (Phase 6)**: al final

### Within Each User Story

- Los tests se escriben primero y deben fallar antes de implementar
- Modelo → componente (TS) → plantilla

### Parallel Opportunities

- T003, T004, T005, T006 (tests de US1) y T007, T008 (banner)
- US2 y US3 entre sí tras la fase 2 (tocan diálogos distintos)
- T021 en paralelo con T020

---

## Parallel Example: User Story 1

```bash
# Tests y banner de US1 a la vez (archivos distintos):
Task: "T003 Crear approval-required-banner.component.spec.ts"
Task: "T004 Crear upload-document-dialog.component.spec.ts"
Task: "T005 Crear upload-documents-batch-dialog.component.spec.ts"
Task: "T006 E2E del aviso en e2e/documents.spec.ts"
Task: "T007 Crear approval-required-banner.component.ts"
Task: "T008 Crear approval-required-banner.component.scss"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Fases 1 y 2
2. Fase 3 (US1): el aviso en ambos formularios
3. **Parar y validar**: el banner aparece solo con categorías con aprobación

### Incremental Delivery

1. US1 → aviso antes de guardar
2. US2 → confirmación de la carga individual
3. US3 → resultado del lote
4. Polish → i18n, CHANGELOG, puertas de calidad y validación manual

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- No hacer commit ni push sin que el usuario lo pida
- No bajar umbrales de cobertura ni subir presupuestos de `angular.json`
