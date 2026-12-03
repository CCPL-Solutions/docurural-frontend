# Implementation Plan: Devolución de documento con observaciones (HU-38)

**Branch**: `feature/hu-38` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/007-return-document/spec.md`

## Summary

El backend (spec `007-return-document`, ya implementada) expone `POST /documents/{id}/return`, y la
ficha ya recibe `canApprove` (backend `008-can-approve-indicator`), que vale para aprobar y para
devolver. El frontend:

- **Decide quién ve la acción** con el mismo computed `canApprove()` de la ficha (HU-37): una sola
  fuente garantiza que "Devolver con observaciones" aparezca exactamente cuando "Aprobar" (SC-002).
- **Ofrece la acción** como botón secundario con icono `undo` en la cabecera, entre Descargar y
  "Aprobar". No hay cambios en el listado.
- **Pide y valida las observaciones** en un diálogo nuevo `app-return-document-dialog` (esqueleto
  del de aprobar, tarjeta compartida) con un Reactive Form de un control: obligatorio sobre el texto
  recortado, mínimo 10 recortado y máximo 1000. Los errores se ven con `<app-field-error>` al salir
  del campo o al confirmar.
- **Refleja el resultado**: la ficha toma el estado de la respuesta (`DRAFT`) y apaga `canApprove`
  sin recargar el visor; ante el 409 se recarga entera.

## Technical Context

**Language/Version**: TypeScript 5.9 (`strict`, `strictTemplates`), Angular 21 standalone y
zoneless

**Primary Dependencies**: Angular Material 21 (diálogos, iconos), Reactive Forms, RxJS 7.8,
`@angular/localize`

**Storage**: N/A en el frontend

**Testing**: Vitest (`@angular/build:unit-test`) y Playwright (E2E con API simulada)

**Target Platform**: navegadores modernos, de escritorio y móvil

**Project Type**: aplicación web (SPA) que consume la API REST de `docurural-backend`

**Performance Goals**: sin requisitos nuevos; la ficha no vuelve a descargar el archivo tras devolver

**Constraints**: constitución de `docurural-frontend` (tokens, i18n `es-CO`/`en`, OnPush, Reactive
Forms, sin librerías nuevas); contrato del backend de la HU-38; los documentos que no están En
revisión no cambian (FR-015)

**Scale/Scope**: un método de servicio, un modelo nuevo, un validador compartido, un archivo de
mensajes, un diálogo nuevo, cambios en la ficha, unos 15 textos nuevos, specs unitarias y un caso
E2E

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Regla | Cómo se cumple | Estado |
|-------|----------------|--------|
| ARQ-01/04 | `return-document.model.ts` en `core/models/` porque lo usa `DocumentsService` (como `approve-document.model.ts`) | ✅ |
| ARQ-02/05 | Diálogo en `features/documents/dialogs/`; reutiliza `app-dialog-document-card` de la misma feature; imports con alias o relativos ≤ `../../` | ✅ |
| ARQ-03 | `ReturnDocumentDialogData`/`Result` en el archivo del diálogo | ✅ |
| ARQ-06 / API-07 | `DocumentsService.returnDocument(id, body)` con `satisfies ReturnDocumentRequest` y `environment.apiBaseUrl` | ✅ |
| CMP-01…12 | OnPush, `inject()`, `templateUrl` (> 40 líneas), `styleUrl` | ✅ |
| EST-02/05 | `takeUntilDestroyed`; derivados con `computed()`; recarga por el `load$` existente | ✅ |
| API-01/02/03/04/08 | Errores por `status`, sin `err.error`; 400 con `applyFieldErrors`; 401 al interceptor; `<app-alert>` en el diálogo; toasts con `NotificationService` | ✅ |
| FRM-01 | Formulario con `fb.nonNullable.group({ comment: ['', validadores] })` (R4) | ✅ |
| FRM-02 | `MIN_RETURN_COMMENT_LENGTH = 10` y `MAX_RETURN_COMMENT_LENGTH = 1000` en el modelo, en validadores, `maxlength` y contador | ✅ |
| FRM-03 | `<app-field-error>` con `RETURN_DOCUMENT_MESSAGES` en `dialogs/return-document.messages.ts` | ✅ |
| FRM-04 | `trimmedMinLength(MIN_RETURN_COMMENT_LENGTH)` y nuevo `trimmedRequired()` (R4) | ✅ |
| RUT-02/03 | Visibilidad con `canApproveDocument` de `permissions.ts`; obedece al servidor | ✅ |
| UI-05/06/07/09/10 | `<app-button>`; diálogo a medida sobre `_confirmation-dialog.scss`; `DIALOG_MD`; tokens; `<label for>` | ✅ |
| UI-08 | Texto y campo con `--text-base`; contador con token menor (caption) | ✅ |
| CAL-01/02/03 | Usted, punto en oraciones; IDs `@@documents.return.*`; sin texto en ternarios | ✅ |
| CAL-07/08 | Specs del validador, diálogo, ficha y servicio; E2E de la devolución y del conflicto | ✅ |
| CAL-14 | Formas con `interface`, resultado del diálogo con `type` | ✅ |

**Resultado**: pasa sin excepciones. **Re-check tras la fase 1**: el diseño (diálogo propio con
Reactive Form, parche local de la ficha, reutilización de la tarjeta y de `canApprove()`) no
introduce estado global ni librerías. Sigue pasando.

## Project Structure

### Documentation (this feature)

```text
specs/007-return-document/
├── plan.md              # Este archivo
├── research.md          # Fase 0: decisiones R1–R9
├── data-model.md        # Fase 1: tipos, validación y estados del diálogo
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
│   ├── models/
│   │   └── return-document.model.ts          # NUEVO (R8)
│   └── services/
│       ├── documents.service.ts              # + returnDocument (R8)
│       └── api-services.spec.ts
├── shared/forms/
│   ├── validators.ts                         # + trimmedRequired (R4)
│   └── validators.spec.ts
└── features/documents/
    ├── dialogs/
    │   ├── return-document.messages.ts       # NUEVO (R4)
    │   └── return-document-dialog/           # NUEVO (R2, R4, R5)
    │       ├── return-document-dialog.component.ts
    │       ├── return-document-dialog.component.html
    │       ├── return-document-dialog.component.scss
    │       └── return-document-dialog.component.spec.ts
    └── document-detail/
        ├── document-detail.component.ts      # onReturn, parche/recarga (R6)
        ├── document-detail.component.html    # botón entre Descargar y Aprobar (R7)
        └── document-detail.component.spec.ts
src/locale/messages.xlf, messages.en.xlf      # textos nuevos
e2e/documents.spec.ts                         # devolución desde la ficha y conflicto
CHANGELOG.md                                  # entrada de la HU-38 en [1.2.0]
```

**Structure Decision**: proyecto Angular único con la estructura por capas de la constitución. El
cambio se concentra en la ficha de la feature `documents` y un diálogo nuevo en `dialogs/`, más el
servicio y un modelo en `core/` y un validador en `shared/forms/`.

## Dependencias y riesgos

| Tipo | Detalle | Mitigación |
|------|---------|------------|
| Texto | La HU dice "Actualice la pantalla" en el 409, pero la ficha se recarga sola | El aviso dice que la pantalla ya se actualizó (R5), como en HU-35 y HU-37 |
| Texto | Los `fieldErrors` del 400 llegan solo en español | El cliente valida antes con las mismas reglas, así que el 400 no debería ocurrir; si ocurre, se muestra el texto del servidor bajo el campo (API-03, R5) |
| Alcance | Las observaciones no se ven en la ficha hasta HU-41 | Decidido en Clarifications; el autor ve el estado Borrador |
| Alcance | Bloqueos por estado | HU-40; la entrega 1.2.0 no sale sin ella |
| Visual (E2E) | Capturas existentes | Los fixtures de capturas son Sin flujo; no cambian |

## Complexity Tracking

Sin violaciones de la constitución que justificar.
