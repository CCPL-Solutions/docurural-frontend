# Implementation Plan: Carga de documento en estado Borrador (HU-33)

**Branch**: `feature/hu-33` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-draft-document-upload/spec.md`

## Summary

El backend (spec `003-draft-document-upload`, ya implementada) fija el estado inicial y lo devuelve
en la carga. El frontend:

- **Avisa antes de guardar**: banner nuevo `app-approval-required-banner` (`shared/workflow/`) bajo
  la fila Categoría / Área de los diálogos de carga individual y múltiple, visible mientras la
  categoría elegida tenga `requiresApproval` (dato que ya traen las categorías).
- **Confirma según la respuesta**: la carga individual con `workflowStatus = DRAFT` muestra el toast
  "Documento cargado como borrador"; en el lote, las filas en Borrador dicen "Borrador" y, si todos
  los exitosos quedaron en Borrador, el resumen y el toast dicen "cargados como borrador".

Sin peticiones, rutas ni estado global nuevos.

## Technical Context

**Language/Version**: TypeScript 5.9 (`strict`, `strictTemplates`), Angular 21 standalone y
zoneless

**Primary Dependencies**: Angular Material 21 (diálogos, `mat-select`, iconos), RxJS 7.8,
`@angular/localize`

**Storage**: N/A en el frontend

**Testing**: Vitest (`@angular/build:unit-test`) y Playwright (E2E con API simulada)

**Target Platform**: navegadores modernos, de escritorio y móvil

**Project Type**: aplicación web (SPA) que consume la API REST de `docurural-backend`

**Performance Goals**: sin requisitos nuevos

**Constraints**: constitución de `docurural-frontend` (tokens, i18n `es-CO`/`en`, OnPush, sin
librerías nuevas); contrato del backend de la HU-33; las cargas en categorías sin aprobación no
deben cambiar (FR-007)

**Scale/Scope**: dos diálogos de `documents`, un componente compartido nuevo, dos modelos con un
campo opcional, unos 8 textos nuevos, tres specs unitarias nuevas y un caso E2E

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Regla | Cómo se cumple | Estado |
|-------|----------------|--------|
| ARQ-01/04 | Campos nuevos en `upload-document.model.ts` (ya en `core/models/`, usado por servicio y features) | ✅ |
| ARQ-02/05 | El banner vive en `shared/workflow/` sin lógica de negocio (solo texto); los diálogos lo importan con `@shared/*` | ✅ |
| ARQ-06 | Sin HTTP nuevo; `DocumentsService` y `CategoriesService` sin cambios | ✅ |
| CMP-01…12 | Banner OnPush, plantilla inline < 40 líneas, `styleUrl`, prefijo `app-`; `@if` en los diálogos | ✅ |
| EST-05 | `approvalRequired` y `summary().allDraft` con `computed()`, sin `effect()` | ✅ |
| API-01/08 | Sin lectura de `err.error`; toasts por `NotificationService`; manejo de errores intacto | ✅ |
| FRM-* | Formularios sin campos nuevos; no se envía el estado del flujo (FR-006) | ✅ |
| UI-01/02/09 | Tokens existentes (`--color-primary-light/border/dark`, `--space-*`, `--radius-md`); icono con `icon.size()` | ✅ |
| UI-08 | **Excepción**: el texto del banner usa `--text-sm`, igual que el banner de sensibilidad, por decisión del usuario (ver Complexity Tracking) | ⚠️ |
| CAL-01/02 | Textos en usted, con punto en oraciones; IDs `@@workflow.*` y `@@documents.*`; ICU `plural` en plantillas; en TS, dos IDs elegidos por código (R6); `message` del backend no se muestra | ✅ |
| CAL-07/08 | Specs nuevas del banner y de ambos diálogos; E2E del aviso en el diálogo de subida | ✅ |
| CAL-14 | Modelos como `interface`; `WorkflowStatus` existente | ✅ |

**Resultado**: pasa con una excepción justificada (UI-08). **Re-check tras la fase 1**: el diseño solo añade un
componente presentacional, dos campos opcionales y estado derivado local. Sigue pasando.

## Project Structure

### Documentation (this feature)

```text
specs/004-draft-document-upload/
├── plan.md              # Este archivo
├── research.md          # Fase 0: decisiones R1–R8
├── data-model.md        # Fase 1: tipos y estado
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
├── core/models/
│   └── upload-document.model.ts                    # + workflowStatus? (respuesta y resultado de lote)
├── shared/workflow/
│   ├── approval-required-banner.component.ts       # NUEVO (R2)
│   ├── approval-required-banner.component.scss     # NUEVO
│   └── approval-required-banner.component.spec.ts  # NUEVO
└── features/documents/
    ├── dialogs/upload-document-dialog/
    │   ├── upload-document-dialog.component.ts       # approvalRequired, toast de borrador (R1/R4)
    │   ├── upload-document-dialog.component.html     # banner bajo la fila Categoría/Área (R3)
    │   └── upload-document-dialog.component.spec.ts  # NUEVO
    └── document-list/components/upload-documents-batch-dialog/
        ├── batch-file-item.model.ts                         # + workflowStatus
        ├── upload-documents-batch-dialog.component.ts       # approvalRequired, allDraft, toast (R5/R6)
        ├── upload-documents-batch-dialog.component.html     # banner, fila "Borrador", resumen
        └── upload-documents-batch-dialog.component.spec.ts  # NUEVO
src/locale/messages.xlf, messages.en.xlf            # textos nuevos
e2e/documents.spec.ts                               # aviso con Actas / sin aviso con Matrículas
CHANGELOG.md                                        # entrada de la HU-33
```

**Structure Decision**: proyecto Angular único con la estructura por capas de la constitución. El
cambio se concentra en los dos diálogos de carga de `documents`, con un banner en
`shared/workflow/` junto a la insignia de estado de HU-42.

## Dependencias y riesgos

| Tipo | Detalle | Mitigación |
|------|---------|------------|
| Dependencia | Backend con la HU-33 para probar contra la API real | Unitarios y E2E con API simulada no dependen de él; los fixtures ya tienen Actas con `requiresApproval: true` |
| Texto | El aviso habla de "enviarlo a revisión", que llega con HU-35 en la misma entrega 1.2.0 | Coherente con el plan de entregas; no se despliega 1.2.0 sin HU-35 |
| Visual | El banner junto a los de sensibilidad | Mismos colores, icono, forma y tamaño de texto (14 px) |
| Visual (E2E) | Capturas existentes | No incluyen los diálogos de carga; no deberían cambiar |

## Complexity Tracking

| Violación | Por qué se necesita | Alternativa descartada |
|-----------|---------------------|------------------------|
| UI-08: el texto del banner (`app-approval-required-banner`) usa `--text-sm` (14 px) en lugar de `--text-base` | Decisión del usuario (2026-12-02): con 16 px se notaba la diferencia con el banner de sensibilidad heredada, que aparece en el mismo formulario | 16 px (cumple UI-08, pero se veía extraño junto al otro banner). **Alcance**: solo este banner. **Retiro**: junto con la deuda UI-08 de los banners de sensibilidad, subiendo ambos a la vez |
