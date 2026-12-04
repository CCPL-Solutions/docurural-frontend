# Implementation Plan: Restricciones de edición y eliminación según el estado del flujo (HU-40)

**Branch**: `feature/hu-40` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/008-workflow-edit-restrictions/spec.md`

## Summary

El backend (spec `009-workflow-edit-restrictions`) ya aplica las restricciones: 409 al editar En
revisión, Archivado o (sin ser ADMIN) Aprobado; 409 al eliminar fuera de Borrador y Sin flujo; y
`changeReason` obligatorio (10–500) para el ADMIN en Aprobado. El frontend:

- **Oculta las acciones** que el estado no permite con dos reglas nuevas en `permissions.ts`
  (`canEditDocumentMetadata`, `canDeleteDocument(role, status)`), usadas por la ficha, las filas
  del listado y las tarjetas móviles (R1, R7).
- **Explica el bloqueo** en la ficha con un `<app-alert variant="info" icon="lock">` derivado del
  estado y del rol: "Bloqueado." + motivo, o el texto adaptado para el ADMIN en Aprobado (R3).
- **Pide el motivo** en el diálogo de edición cuando el documento está Aprobado: advertencia arriba,
  campo "Motivo del cambio" al final con la validación de HU-38, y `changeReason` recortado en el
  cuerpo (R4).
- **Trata los conflictos** de edición y eliminación como en HU-35/37/38: toast, cierre del diálogo y
  recarga de la ficha o el listado. Un 400 en `fieldErrors.changeReason` cuando el diálogo no pidió
  motivo (el documento se aprobó con la ventana abierta) se trata como conflicto (R5, R6).
- **Requiere un ajuste previo en el backend** (acordado el 2026-12-03): el motivo ausente o corto
  debe llegar como `fieldErrors.changeReason`, no como mensaje general (R5, tasks T001–T002).

## Technical Context

**Language/Version**: TypeScript 5.9 (`strict`, `strictTemplates`), Angular 21 standalone y
zoneless

**Primary Dependencies**: Angular Material 21 (diálogos, menús, iconos), Reactive Forms, RxJS 7.8,
`@angular/localize`

**Storage**: N/A en el frontend

**Testing**: Vitest (`@angular/build:unit-test`) y Playwright (E2E con API simulada)

**Target Platform**: navegadores modernos, de escritorio y móvil

**Project Type**: aplicación web (SPA) que consume la API REST de `docurural-backend`

**Performance Goals**: sin requisitos nuevos

**Constraints**: constitución de `docurural-frontend`; contrato del backend de la HU-40; los
documentos Sin flujo no cambian (FR-018)

**Scale/Scope**: dos predicados de estado, dos reglas de permisos (una con firma nueva), un input
nuevo en `app-alert`, cambios en el diálogo de edición, el de eliminación, la ficha, el listado y
sus filas, unos 15 textos nuevos, specs unitarias (incluida una nueva para el diálogo de edición) y
casos E2E

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Regla | Cómo se cumple | Estado |
|-------|----------------|--------|
| ARQ-01/04 | Predicados en `workflow-status.model.ts` y constantes del motivo en `update-document.model.ts` (ya en `core/models/`, los usa `DocumentsService`) | ✅ |
| ARQ-02/05 | Cambios dentro de `features/documents`; la ficha y el listado usan diálogos de `dialogs/` y del propio listado; imports con alias o relativos ≤ `../../` | ✅ |
| ARQ-03 | Los `Result` modificados siguen en el archivo de cada diálogo | ✅ |
| ARQ-06 / API-07 | Sin métodos nuevos: `update` recibe el cuerpo tipado con `changeReason?` | ✅ |
| CMP-01…12 | OnPush, `input()`, `inject()`, `@if`; `app-alert` sigue inline (≤ 40 líneas) | ✅ |
| EST-02/05 | `takeUntilDestroyed`; aviso y visibilidad con `computed()`; recargas por `load$` / `loadDocuments()` | ✅ |
| API-01/02/03/08 | Errores por `status` y `toApiError`/`fieldErrorsOf`; `applyFieldErrors` para `fieldErrors`; 401 al interceptor; toasts con `NotificationService` | ✅ |
| FRM-01/02/03/04 | Control `changeReason` en el `fb.nonNullable.group`; `MIN/MAX_CHANGE_REASON_LENGTH` en validadores, `maxlength` y contador; mensajes en `DOCUMENT_FORM_MESSAGES`; `trimmedRequired` + `trimmedMinLength` | ✅ |
| RUT-02/03 | Reglas solo en `permissions.ts`, comparando ids; `isAdmin` para el texto del aviso | ✅ |
| UI-01/05/06/07/09/10 | `<app-alert>` y `<app-button>` existentes; tokens; `DIALOG_LG`/`DIALOG_MD` sin cambio; `<label for>` en el motivo | ✅ |
| UI-08 | Aviso y campo con `--text-base`; contador con token menor (caption) | ✅ |
| CAL-01/02 | Usted y punto en oraciones; IDs `@@documents.lock.*`, `@@documents.form.changeReason.*`…; sin texto en ternarios (el aviso sale de un `computed` con `$localize`) | ✅ |
| CAL-07/08 | Specs de `permissions`, `workflow-status`, `alert`, diálogos, ficha, filas y listado; E2E de bloqueo, motivo y conflictos | ✅ |
| CAL-14 | `LockNotice` como `interface`; resultados de diálogo como `type` unión | ✅ |

**Resultado**: pasa sin excepciones. **Re-check tras la fase 1**: el diseño reutiliza `app-alert`
(input aditivo), mantiene el estado en signals y no añade librerías ni estado global. Sigue
pasando.

## Project Structure

### Documentation (this feature)

```text
specs/008-workflow-edit-restrictions/
├── plan.md              # Este archivo
├── research.md          # Fase 0: decisiones R1–R9
├── data-model.md        # Fase 1: matriz de acciones, tipos y estados de los diálogos
├── quickstart.md        # Fase 1: guía de validación
├── contracts/
│   └── documents-api.md # Fase 1: contrato consumido del backend
├── checklists/
│   └── requirements.md
└── tasks.md             # Fase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
src/app/
├── core/
│   ├── auth/
│   │   ├── permissions.ts                    # + canEditDocumentMetadata, canDeleteDocument(role, status) (R1)
│   │   └── permissions.spec.ts
│   └── models/
│       ├── workflow-status.model.ts          # + isEditLockedStatus, requiresChangeReason (R2)
│       ├── workflow-status.model.spec.ts
│       └── update-document.model.ts          # + changeReason?, MIN/MAX_CHANGE_REASON_LENGTH (R4)
├── shared/components/alert/
│   ├── alert.component.ts                    # + input icon (R3)
│   └── alert.component.spec.ts           # NUEVO
└── features/documents/
    ├── dialogs/
    │   ├── document-form.messages.ts         # + changeReason (R4)
    │   └── edit-document-metadata-dialog/    # advertencia, campo motivo, conflicto (R4, R5)
    │       ├── edit-document-metadata-dialog.component.ts
    │       ├── edit-document-metadata-dialog.component.html
    │       ├── edit-document-metadata-dialog.component.scss
    │       └── edit-document-metadata-dialog.component.spec.ts   # NUEVO
    ├── document-detail/
    │   ├── document-detail.component.ts      # canEdit con estado, lockNotice, conflicto de edición (R3, R5, R8)
    │   ├── document-detail.component.html    # aviso sobre la vista principal
    │   ├── document-detail.component.scss
    │   └── document-detail.component.spec.ts
    └── document-list/
        ├── document-list.component.ts        # canEdit/canDelete por documento, conflictos (R5, R6, R7)
        ├── document-list.component.html      # menú de la tarjeta móvil
        │                                     # (sin spec propia: cubierto por E2E)
        └── components/
            ├── document-row-actions.component.ts       # reglas nuevas (R7)
            ├── document-row-actions.component.spec.ts
            └── delete-document-dialog/                  # 409 → conflict, resultado con kind (R6)
                ├── delete-document-dialog.component.ts
                └── delete-document-dialog.component.spec.ts
src/locale/messages.xlf, messages.en.xlf      # textos nuevos
e2e/documents.spec.ts                         # describe "Documentos: restricciones por estado (HU-40)"
CHANGELOG.md                                  # entrada de la HU-40 en [1.2.0]
```

**Structure Decision**: proyecto Angular único con la estructura por capas de la constitución. El
cambio se concentra en la feature `documents` (ficha, listado y dos diálogos), con reglas en
`core/auth/permissions.ts`, predicados y constantes en `core/models/` y un input aditivo en
`shared/components/alert/`.

## Dependencias y riesgos

| Tipo | Detalle | Mitigación |
|------|---------|------------|
| Contrato | El 400 de motivo obligatorio o corto llega hoy sin `fieldErrors` | Ajuste en `docurural-backend` antes del frontend (T001–T002): `fieldErrors.changeReason` en los tres rechazos del motivo (R5) |
| Regresión | `canDeleteDocument` cambia de firma (3 usos y su spec) | Compilación estricta y tests de filas/listado; Sin flujo y Borrador conservan el resultado actual |
| Regresión | El diálogo de edición no tenía spec | Se añade una spec que cubre también el camino actual (Borrador / Sin flujo) |
| Accesibilidad | `app-alert` usa `role="alert"`: el aviso se anuncia al cargar la ficha | Aceptable para un estado relevante (FR-016); no se cambia el rol del componente compartido |
| Texto | Los mensajes de bloqueo del servidor solo vienen en español | La interfaz usa textos propios traducibles (contrato) |
| Visual (E2E) | Capturas existentes | Los fixtures de capturas son Sin flujo: no aparece el aviso ni cambian las acciones |
| Alcance | Historial con "Metadatos modificados tras la aprobación" | HU-41 (1.3.0) |
| Despliegue | Completa la unidad 1.2.0 (HU-33, 35, 37, 38, 40) | Se valida junto con el backend 009 |

## Complexity Tracking

Sin violaciones de la constitución que justificar.
