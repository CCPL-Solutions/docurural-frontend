# Implementation Plan: Aprobación de documento — visto bueno digital (HU-37)

**Branch**: `feature/hu-37` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-approve-document/spec.md`

## Summary

El backend (spec `006-approve-document`, ya implementada) expone `POST /documents/{id}/approve`.
Falta un cambio previo en el backend: la ficha (`GET /documents/{id}`) debe devolver `canApprove`
(redactado en `docurural-backend/specify-can-approve-flag.md`). El frontend:

- **Decide quién ve la acción** con `canApproveDocument(meta)` en `core/auth/permissions.ts`:
  `workflowStatus === 'IN_REVIEW' && meta.canApprove === true`. Sin el campo, no se muestra.
- **Ofrece la acción** como botón primario "Aprobar" con icono `task_alt` en la cabecera de la ficha,
  después de Descargar, que pasa a secundario. No hay cambios en el listado.
- **Confirma y aprueba** con un diálogo nuevo `app-approve-document-dialog` (esqueleto del de enviar a
  revisión, comentario opcional ≤ 1000 con contador) que hace la petición, gestiona los errores y
  muestra los toasts.
- **Refleja el resultado**: la ficha toma el estado de la respuesta y apaga `canApprove` sin recargar
  el visor; ante el 409 se recarga entera.
- **Comparte la tarjeta del documento** de los diálogos del flujo en un componente nuevo
  `app-dialog-document-card` que usan enviar a revisión y aprobar (y después devolver, HU-38).

## Technical Context

**Language/Version**: TypeScript 5.9 (`strict`, `strictTemplates`), Angular 21 standalone y
zoneless

**Primary Dependencies**: Angular Material 21 (diálogos, iconos), RxJS 7.8, `@angular/localize`

**Storage**: N/A en el frontend

**Testing**: Vitest (`@angular/build:unit-test`) y Playwright (E2E con API simulada)

**Target Platform**: navegadores modernos, de escritorio y móvil

**Project Type**: aplicación web (SPA) que consume la API REST de `docurural-backend`

**Performance Goals**: sin requisitos nuevos; la ficha no vuelve a descargar el archivo tras aprobar

**Constraints**: constitución de `docurural-frontend` (tokens, i18n `es-CO`/`en`, OnPush, sin
librerías nuevas); contrato del backend de la HU-37 más el campo `canApprove` pendiente; los
documentos que no están En revisión no cambian (FR-013)

**Scale/Scope**: un método de servicio, un modelo nuevo y un campo opcional, una función de permisos,
un diálogo nuevo, un componente de tarjeta extraído, cambios en la ficha, unos 15 textos nuevos,
specs unitarias y un caso E2E

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Regla | Cómo se cumple | Estado |
|-------|----------------|--------|
| ARQ-01/04 | `approve-document.model.ts` en `core/models/` porque lo usa `DocumentsService` (como `submit-document.model.ts`) | ✅ |
| ARQ-02/05 | Diálogo y tarjeta en `features/documents/dialogs/`; solo los usa la feature `documents`; imports con alias o relativos ≤ `../../` | ✅ |
| ARQ-03 | `ApproveDocumentDialogData`/`Result` en el archivo del diálogo | ✅ |
| ARQ-06 / API-07 | `DocumentsService.approve(id, body: ApproveDocumentRequest)` con `environment.apiBaseUrl` | ✅ |
| CMP-01…12 | OnPush, `input()`, `inject()`, `templateUrl` en el diálogo (> 40 líneas), plantilla inline en la tarjeta (< 40), `styleUrl` | ✅ |
| EST-02/03/05 | `takeUntilDestroyed`; recarga por el `load$` existente; derivados con `computed()` | ✅ |
| API-01/02/04/08 | Errores por `status`, sin `err.error`; 401 al interceptor; `<app-alert>` en el diálogo; toasts con `NotificationService` | ✅ |
| FRM-02/05 | `MAX_APPROVE_COMMENT_LENGTH = 1000` en el modelo, en `maxlength` y contador; textarea con `(input)` + signal | ✅ |
| RUT-02/03 | `canApproveDocument` en `permissions.ts`; obedece al servidor, no deduce del rol | ✅ |
| UI-05/06/07/09/10 | `<app-button>`; diálogo a medida sobre `_confirmation-dialog.scss`; `DIALOG_MD`; tokens; `<label for>` | ✅ |
| UI-08 | Mensaje y comentario con `--text-base`; contador con token menor (caption) | ✅ |
| CAL-01/02/03 | Usted, punto en oraciones; IDs `@@documents.approve.*`; sin texto en ternarios; `message` del backend no se muestra | ✅ |
| CAL-07/08 | Specs de permisos, diálogo, tarjeta, ficha y servicio; E2E de la aprobación y del conflicto | ✅ |
| CAL-14 | Formas con `interface`, resultado del diálogo con `type` | ✅ |

**Resultado**: pasa sin excepciones. **Re-check tras la fase 1**: el diseño (diálogo propio, parche
local de la ficha, tarjeta compartida dentro de la misma feature) no introduce estado global ni
librerías. Sigue pasando.

## Project Structure

### Documentation (this feature)

```text
specs/006-approve-document/
├── plan.md              # Este archivo
├── research.md          # Fase 0: decisiones R1–R9
├── data-model.md        # Fase 1: tipos, permiso y estados del diálogo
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
│   │   ├── permissions.ts                    # + canApproveDocument (R1)
│   │   └── permissions.spec.ts
│   ├── models/
│   │   ├── approve-document.model.ts         # NUEVO (R8)
│   │   └── document-detail.model.ts          # + canApprove?
│   └── services/
│       ├── documents.service.ts              # + approve (R8)
│       └── api-services.spec.ts
└── features/documents/
    ├── dialogs/
    │   ├── dialog-document-card/             # NUEVO, extraído del diálogo de HU-35 (R3)
    │   │   ├── dialog-document-card.component.ts
    │   │   ├── dialog-document-card.component.scss
    │   │   └── dialog-document-card.component.spec.ts
    │   ├── submit-for-review-dialog/         # usa la tarjeta; pierde sus estilos de tarjeta
    │   └── approve-document-dialog/          # NUEVO (R2, R4, R5)
    │       ├── approve-document-dialog.component.ts
    │       ├── approve-document-dialog.component.html
    │       ├── approve-document-dialog.component.scss
    │       └── approve-document-dialog.component.spec.ts
    └── document-detail/
        ├── document-detail.component.ts      # canApprove, onApprove, parche/recarga (R6, R7)
        ├── document-detail.component.html    # botón y variante de Descargar
        └── document-detail.component.spec.ts
src/locale/messages.xlf, messages.en.xlf      # textos nuevos y el ID movido de la tarjeta
e2e/documents.spec.ts                         # aprobación desde la ficha y conflicto
CHANGELOG.md                                  # entrada de la HU-37 en [1.2.0]
```

**Structure Decision**: proyecto Angular único con la estructura por capas de la constitución. El
cambio se concentra en la ficha de la feature `documents` y un diálogo nuevo en `dialogs/`, más el
servicio, un modelo y la regla de permisos en `core/`.

## Dependencias y riesgos

| Tipo | Detalle | Mitigación |
|------|---------|------------|
| Dependencia bloqueante | El backend aún no devuelve `canApprove` en la ficha | Campo opcional: sin él, la acción no aparece (FR-001). Unitarios y E2E simulan el campo. La HU no se da por validada contra la API real hasta que el backend lo publique |
| Texto | La HU dice "Actualice la pantalla" en el 409, pero la ficha se recarga sola | El aviso dice que la pantalla ya se actualizó (R5), como en HU-35 |
| Texto | Tres 403 distintos del servidor | Un único texto propio traducible (R5); la spec (US3.2) se ajustó |
| Alcance | El diálogo anuncia el bloqueo, que aplica HU-40 | La entrega 1.2.0 no sale sin HU-40 |
| Refactor | Extraer la tarjeta toca el diálogo de HU-35 | Sus specs existentes cubren la regresión; el ID i18n movido se traduce de nuevo |
| Visual (E2E) | Capturas existentes | Los fixtures de capturas son Sin flujo; no cambian |

## Complexity Tracking

Sin violaciones de la constitución que justificar.
