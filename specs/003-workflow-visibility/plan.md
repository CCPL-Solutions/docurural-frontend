# Implementation Plan: Visibilidad de documentos según el estado del flujo (HU-42)

**Branch**: `feature/hu-42` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-workflow-visibility/spec.md`

## Summary

La visibilidad la decide el backend (spec `004-workflow-visibility`, ya implementada). El frontend:

- **Muestra el estado del flujo**: insignia nueva `app-workflow-status-badge` (píldora con icono y
  texto, gris/amarillo/verde/azul) junto al título en la tabla, primera en la fila de datos de las
  tarjetas y en la cabecera de la ficha (slot nuevo de `app-page-header`). Sin flujo no muestra
  nada.
- **Filtra por estado**: campo "Estado del flujo" en el panel de filtros (segundo, tras Categoría;
  la hoja móvil reutiliza el panel), opciones de `filter-options.workflowStatuses` ("Sin
  aprobación" para `NOT_REQUIRED`), parámetro `workflowStatus` en `GET /api/documents` y chip
  "Estado del flujo: …".
- **Trata el 403**: la ficha pasa a una pantalla de acceso denegado (al cargar los metadatos o la
  vista previa) y la descarga muestra un toast de permisos, ambos con textos traducidos del cliente.

El dashboard no cambia: sus valores ya llegan filtrados.

## Technical Context

**Language/Version**: TypeScript 5.9 (`strict`, `strictTemplates`), Angular 21 standalone y
zoneless

**Primary Dependencies**: Angular Material 21 (`mat-select`, iconos), RxJS 7.8, `@angular/localize`

**Storage**: N/A en el frontend (`documents.workflow_status` vive en el backend)

**Testing**: Vitest (`@angular/build:unit-test`) y Playwright (E2E con API simulada)

**Target Platform**: navegadores modernos, de escritorio y móvil (tarjetas bajo `bp.md`)

**Project Type**: aplicación web (SPA) que consume la API REST de `docurural-backend`

**Performance Goals**: sin requisitos nuevos en el cliente; el rendimiento del filtro (< 3 s con
10.000 documentos) es del backend

**Constraints**: constitución de `docurural-frontend` (tokens, i18n `es-CO`/`en`, OnPush, sin
librerías nuevas); contrato del backend en `feature/hu-42` (commit `f7470ef`); sin documentos en
flujo, las capturas E2E no deben cambiar (SC-004)

**Scale/Scope**: feature `documents` (listado, panel de filtros, ficha), un modelo nuevo y cuatro
modificados en `core/models/`, `DocumentsService` y `DocumentDownloadService`, un componente
compartido nuevo, un slot en `app-page-header`, unos 12 textos nuevos y sus specs

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Regla | Cómo se cumple | Estado |
|-------|----------------|--------|
| ARQ-01/04/06 | `workflow-status.model.ts` en `core/models/` (lo usan servicio, modelos y features); HTTP solo en `DocumentsService`, sin URLs nuevas | ✅ |
| ARQ-02/05 | Cambios de UI dentro de `features/documents/`; la insignia en `shared/workflow/` sin lógica de negocio; imports con alias | ✅ |
| CMP-01…12 | `app-workflow-status-badge`: OnPush, `input()`, plantilla inline < 40 líneas, `@if`; slot del page header con `ng-content` | ✅ |
| EST-01/03/04/05 | Filtro dentro del flujo `Subject` + `switchMap` existente del listado; el 403 de la vista previa revoca el object URL; `computed()` para opciones y columnas, sin `effect()` | ✅ |
| API-01/04/05/08 | Sin `err.error`; el 403 usa textos del cliente sin leer el cuerpo; descarga solo por `DocumentDownloadService`; toasts por `NotificationService`. El 403 de la ficha no lanza toast, como el 404 actual: API-04 se aplica a errores técnicos de carga y el 403 es un estado de negocio (R9; interpretación revisada en `/speckit-analyze`, C1) | ✅ |
| API-07 | `DocumentListParams.workflowStatus` tipado | ✅ |
| RUT-01/05 | "Volver a documentos" con `<app-button link>`; ningún query param nuevo | ✅ |
| RUT-02 | La interfaz no deduce visibilidad ni compara roles: las opciones del filtro vienen del servidor (FR-011) | ✅ |
| UI-01/02/09 | Colores con pares `--color-{neutral,warning,success,info}-{light,text}` existentes; columnas con variable CSS sin literales | ✅ |
| UI-03 | Responsive del panel con `bp.md`/`bp.sm` existentes | ✅ |
| UI-05/10 | Botón con `<app-button>`; el `mat-select` asociado a su etiqueta con `aria-labelledby` | ✅ |
| UI-08 | La insignia usa `--text-xs` (badge, permitido); la pantalla de acceso denegado reutiliza `app-empty-state` | ✅ |
| CAL-01/02 | Textos en usted, `i18n`/`$localize` con IDs `@@workflow.*` y `@@documents.*`; `messages.en.xlf` actualizado; los mensajes del backend no se muestran (solo están en español) | ✅ |
| CAL-07/08 | Specs nuevas (modelo, insignia, panel, ficha) y ampliadas (servicios, filtros); flujos E2E nuevos | ✅ |
| CAL-14 | `WorkflowStatus` como `type`, modelos como `interface` | ✅ |

**Resultado**: pasa sin excepciones. **Re-check tras la fase 1**: el diseño no añade estado
global, rutas, dependencias ni query params; el slot de `app-page-header` y el campo opcional de
`FilterOptionsResponse` son aditivos. Sigue pasando.

## Project Structure

### Documentation (this feature)

```text
specs/003-workflow-visibility/
├── plan.md              # Este archivo
├── research.md          # Fase 0: decisiones R1–R11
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
├── core/
│   ├── models/
│   │   ├── workflow-status.model.ts          # NUEVO (R1/R2)
│   │   ├── workflow-status.model.spec.ts     # NUEVO
│   │   ├── document.model.ts                 # + workflowStatus
│   │   ├── document-list.model.ts            # + params.workflowStatus, activeFilters.workflowStatus
│   │   ├── filter-options.model.ts           # + workflowStatuses?
│   │   └── document-detail.model.ts          # + workflowStatus
│   └── services/
│       ├── documents.service.ts              # parámetro workflowStatus
│       ├── api-services.spec.ts              # + caso del parámetro
│       ├── document-download.service.ts      # 403 → toast de permisos (R10)
│       └── document-download.service.spec.ts # + caso 403
├── shared/
│   ├── workflow/
│   │   ├── workflow-status-badge.component.ts       # NUEVO (R3/R4)
│   │   ├── workflow-status-badge.component.scss     # NUEVO
│   │   └── workflow-status-badge.component.spec.ts  # NUEVO
│   └── components/page-header/
│       ├── page-header.component.ts          # + slot [titleAddon] (R5)
│       └── page-header.component.scss        # fila título + addon
└── features/documents/
    ├── document-list/
    │   ├── document-filters.model.ts         # + workflowStatus
    │   ├── document-filters.model.spec.ts    # + recuento
    │   ├── document-list.component.ts        # parámetro y chip (R8)
    │   ├── document-list.component.html      # insignia en tabla y tarjetas
    │   └── components/document-filters-panel/
    │       ├── document-filters-panel.component.ts    # opciones, columnas (R6/R7)
    │       ├── document-filters-panel.component.html  # campo "Estado del flujo"
    │       ├── document-filters-panel.component.scss  # grid con --filters-cols
    │       └── document-filters-panel.component.spec.ts # NUEVO
    └── document-detail/
        ├── document-detail.component.ts      # ErrorKind 'forbidden', headerTitle (R9)
        ├── document-detail.component.html    # insignia en cabecera, pantalla de acceso denegado
        └── document-detail.component.spec.ts # NUEVO (acotado a R9 y a la insignia)
src/locale/messages.xlf, messages.en.xlf      # textos nuevos
e2e/support/fixtures.ts                       # workflowStatus, workflowStatuses, filtro
e2e/documents.spec.ts                         # filtro, 403 en ficha y en descarga
CHANGELOG.md                                  # entrada de la HU-42
```

**Structure Decision**: proyecto Angular único con la estructura por capas de la constitución. El
cambio se concentra en la feature `documents`, con un modelo transversal en `core/models/`, una
insignia en `shared/workflow/` (reutilizable por HU-36 y HU-41) y un slot aditivo en
`app-page-header`.

## Dependencias y riesgos

| Tipo | Detalle | Mitigación |
|------|---------|------------|
| Dependencia | Backend `feature/hu-42` desplegado para probar contra la API real | Unitarios y E2E con API simulada no dependen de él |
| Datos de prueba | No hay forma en la interfaz de llevar un documento a En revisión o Aprobado (HU-35/37 pendientes) | Preparar datos en la base de desarrollo (quickstart) y cubrir los estados con la API simulada |
| Maquetación | 6 campos en el panel del ADMIN a 1280 px con menú lateral | Validar con captura; si no cabe, dos filas de 3 desde 6 campos (R7) |
| Visual | RESTRICTED y En revisión comparten paleta amarilla | Icono y texto distintos (R4); solo el ADMIN ve ambos |
| Plan de entregas | Las HU sitúan etiquetas y filtro en el frontend 1.2.0 | Aditivo y compatible con el backend 1.1.0; sin documentos en flujo solo se ve el filtro |
| Visual (E2E) | Capturas existentes | No deberían cambiar (panel cerrado, todo Sin flujo); si cambian, revisar antes de regenerar |

## Complexity Tracking

No hay violaciones de la constitución que justificar.
