# Implementation Plan: Envío de documento a revisión (HU-35)

**Branch**: `feature/hu-35` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-submit-for-review/spec.md`

## Summary

El backend (spec `005-submit-for-review`, ya implementada) expone `POST /documents/{id}/submit` y
añade `submittedAt` a la ficha. El frontend:

- **Decide quién ve la acción** con `canSubmitForReview` en `core/auth/permissions.ts`: documento en
  Borrador y usuario ADMIN o EDITOR autor (ids).
- **Ofrece la acción** como botón primario en la cabecera de la ficha (Descargar pasa a
  secundario) y como icono `send` en las acciones de fila y de tarjeta móvil del listado.
- **Confirma y envía** con un diálogo nuevo `app-submit-for-review-dialog` (esqueleto del de
  eliminar, nota opcional ≤ 500 con contador) que hace la petición, gestiona errores dentro del
  diálogo y muestra los toasts.
- **Refleja el resultado**: la ficha aplica el estado y la fecha de la respuesta sin recargar el
  visor; el listado se recarga conservando página y filtros; ante el 409, ambas vistas se recargan.

## Technical Context

**Language/Version**: TypeScript 5.9 (`strict`, `strictTemplates`), Angular 21 standalone y
zoneless

**Primary Dependencies**: Angular Material 21 (diálogos, iconos), RxJS 7.8, `@angular/localize`

**Storage**: N/A en el frontend

**Testing**: Vitest (`@angular/build:unit-test`) y Playwright (E2E con API simulada)

**Target Platform**: navegadores modernos, de escritorio y móvil

**Project Type**: aplicación web (SPA) que consume la API REST de `docurural-backend`

**Performance Goals**: sin requisitos nuevos; la ficha no vuelve a descargar el archivo tras enviar

**Constraints**: constitución de `docurural-frontend` (tokens, i18n `es-CO`/`en`, OnPush, sin
librerías nuevas); contrato del backend de la HU-35; los documentos que no están en Borrador no
cambian (FR-013)

**Scale/Scope**: un servicio con un método nuevo, un modelo nuevo y un campo opcional, una función
de permisos, un diálogo nuevo, cambios en ficha, fila y listado, unos 15 textos nuevos, specs
unitarias y un caso E2E

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Regla | Cómo se cumple | Estado |
|-------|----------------|--------|
| ARQ-01/04 | `submit-document.model.ts` en `core/models/` porque lo usa `DocumentsService` (mismo criterio que `update-document.model.ts`) | ✅ |
| ARQ-02/05 | El diálogo vive en `features/documents/dialogs/` y lo usan la ficha y el listado de la misma feature; imports con alias | ✅ |
| ARQ-03 | `SubmitForReviewDialogData`/`Result` en el archivo del diálogo | ✅ |
| ARQ-06 / API-07 | `DocumentsService.submitForReview(id, body: SubmitDocumentRequest)` con `environment.apiBaseUrl` | ✅ |
| CMP-01…12 | OnPush, `input()`/`output()`, `inject()`, `templateUrl` (> 40 líneas), `styleUrl`; output `sendToReview` (CMP-03 prohíbe `submit`) | ✅ |
| EST-02/03/05 | `takeUntilDestroyed` en suscripciones; el listado recarga por su `reload$` existente; derivados con `computed()` | ✅ |
| API-01/02/04/08 | Errores por `status`, sin `err.error`; el 401 lo trata el interceptor; `<app-alert>` dentro del diálogo; toasts con `NotificationService` | ✅ |
| FRM-02/05 | `MAX_SUBMIT_NOTE_LENGTH` en el modelo, también en `maxlength` y contador; textarea suelto con `(input)` + signal | ✅ |
| RUT-02/03 | `canSubmitForReview` en `permissions.ts`, compara ids | ✅ |
| UI-05/06/07/09/10 | `<app-button>`/`<app-icon-button>`; diálogo a medida sobre `_confirmation-dialog.scss`; `DIALOG_MD`; tokens; `<label for>` en la nota | ✅ |
| UI-08 | Mensaje y nota con `--text-base`; contador con token menor (es un caption) | ✅ |
| CAL-01/02/03 | Usted, punto en oraciones; IDs `@@documents.submit.*`; sin texto en ternarios; fecha con pipe `date` y `DATE_TIME_FORMAT`; `message` del backend no se muestra | ✅ |
| CAL-07/08 | Specs de permisos, diálogo, fila, ficha y servicio; E2E del envío desde el listado | ✅ |
| CAL-14 | Formas con `interface`, resultado del diálogo con `type` | ✅ |

**Resultado**: pasa sin excepciones. **Re-check tras la fase 1**: el diseño (diálogo propio, parche
local de la ficha, recarga existente del listado) no introduce estado global ni librerías. Sigue
pasando.

## Project Structure

### Documentation (this feature)

```text
specs/005-submit-for-review/
├── plan.md              # Este archivo
├── research.md          # Fase 0: decisiones R1–R10
├── data-model.md        # Fase 1: tipos, permisos y estados del diálogo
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
│   │   ├── permissions.ts                    # + canSubmitForReview (R1)
│   │   └── permissions.spec.ts               # casos nuevos
│   ├── models/
│   │   ├── submit-document.model.ts          # NUEVO (R9)
│   │   └── document-detail.model.ts          # + submittedAt?
│   └── services/
│       ├── documents.service.ts              # + submitForReview (R9)
│       └── api-services.spec.ts              # URL y cuerpo
└── features/documents/
    ├── dialogs/submit-for-review-dialog/      # NUEVO (R2–R5)
    │   ├── submit-for-review-dialog.component.ts
    │   ├── submit-for-review-dialog.component.html
    │   ├── submit-for-review-dialog.component.scss
    │   └── submit-for-review-dialog.component.spec.ts
    ├── document-detail/
    │   ├── document-detail.component.ts       # canSubmit, onSendToReview, parche/recarga (R6/R7)
    │   ├── document-detail.component.html     # botón, variante de Descargar, "Enviado a revisión"
    │   └── document-detail.component.spec.ts
    └── document-list/
        ├── document-list.component.ts         # onSendToReview, reloadAfterRemoval (R8)
        ├── document-list.component.html       # output de la fila e icono en la tarjeta móvil
        └── components/
            ├── document-row-actions.component.ts       # + output sendToReview e icono
            └── document-row-actions.component.spec.ts
src/locale/messages.xlf, messages.en.xlf      # textos nuevos
e2e/documents.spec.ts                         # envío desde el listado y conflicto
e2e/support/fixtures.ts                       # ruta simulada POST /submit (si hace falta)
CHANGELOG.md                                  # entrada de la HU-35 en [1.2.0]
```

**Structure Decision**: proyecto Angular único con la estructura por capas de la constitución. El
cambio se concentra en la feature `documents` (ficha, listado y un diálogo nuevo en `dialogs/`), más
el servicio, un modelo y la regla de permisos en `core/`.

## Dependencias y riesgos

| Tipo | Detalle | Mitigación |
|------|---------|------------|
| Dependencia | Backend con la HU-35 para probar contra la API real | Unitarios y E2E con API simulada no dependen de él |
| Texto | La HU dice "Actualice la pantalla" en el 409, pero la clarificación pide recargar sola | El aviso dice que la pantalla ya se actualizó (R4); FR-008 ajustado |
| Alcance | Editar y Eliminar siguen visibles En revisión hasta HU-40 | Fuera de alcance; la entrega 1.2.0 no sale sin HU-40 |
| Visual (E2E) | Capturas existentes | Los fixtures de capturas son Sin flujo; no aparecen botones nuevos |

## Complexity Tracking

Sin violaciones de la constitución que justificar.
