# Quickstart: validar la HU-42 (visibilidad según el estado del flujo)

## Requisitos previos

- `npm ci` en `docurural-frontend`.
- Para la validación manual contra la API real: `docurural-backend` en `feature/hu-42` (spec
  `004-workflow-visibility`) en `localhost:8080`, con usuarios ADMIN, EDITOR aprobador, EDITOR sin
  permiso y READER.
- Mientras no exista HU-33 en el frontend ni HU-35/HU-37 en ningún lado, los documentos en
  Borrador, En revisión, Aprobado o Archivado se preparan en la base (por ejemplo, cargando un
  documento en una categoría con "Requiere aprobación" activada desde la API, o con un `UPDATE` de
  `workflow_status` en un entorno de desarrollo).

## Comprobaciones automáticas

```bash
npm run lint
npm run check:styles
npm run test:ci          # unitarios + umbrales de cobertura
npm run build            # es y en
npm run format:check
npm run e2e:ci           # flujos E2E con API simulada
npm run e2e              # además, capturas (Windows): no deben cambiar
npm run extract-i18n     # y revisar src/locale/messages.en.xlf
```

## Escenarios manuales

| # | Como | Pasos | Resultado esperado | Spec |
|---|------|-------|--------------------|------|
| 1 | Cualquier rol, base solo Sin flujo | Abrir listado, búsqueda, ficha y dashboard | Ninguna etiqueta de estado; todo igual que antes salvo el campo "Estado del flujo" en el panel | US5, SC-004 |
| 2 | EDITOR autor | Abrir el listado con un borrador propio | Píldora gris "Borrador" con lápiz tras el título y antes de la sensibilidad; en móvil, primera en la fila de datos | US1, FR-001/002 |
| 3 | EDITOR aprobador | Panel de filtros → "Estado del flujo" | Segundo campo; opciones Todos los estados, Sin aprobación, Borrador, En revisión, Aprobado, Archivado | US2, FR-004 |
| 4 | EDITOR aprobador | Filtrar "En revisión" + una categoría | Solo esos documentos; chip "Estado del flujo: En revisión"; contador de filtros +1; quitar el chip conserva la categoría | US2, FR-005/006 |
| 5 | READER | Desplegar "Estado del flujo" | Solo Sin aprobación, Aprobado, Archivado | US2-2 |
| 6 | ADMIN | Abrir el panel | 6 campos en escritorio, sin desbordes a 1280 px; 2 columnas en tablet y 1 en móvil | R7 |
| 7 | READER | Abrir por URL la ficha de un borrador | Pantalla con candado, "No tiene permisos para acceder a este documento." y "Volver a documentos"; sin datos ni toast de conexión | US3, FR-008 |
| 8 | EDITOR aprobador | Abrir la ficha de un borrador ajeno; el ADMIN le retira el permiso; recargar la vista previa (o reabrir) | Pantalla de acceso denegado; los metadatos desaparecen | US3-4, FR-009 |
| 9 | EDITOR aprobador sin permiso (tras el paso 8) | Descargar desde el listado una fila que aún se ve | Toast de error "No tiene permisos para acceder a este documento."; la pantalla no cambia | FR-009 |
| 10 | Cualquier rol | Abrir la ficha de un documento Aprobado | Píldora verde "Aprobado" junto al título de la cabecera; sin secciones de historial | US4 |
| 11 | Cualquier rol | Repetir 2–10 con `npm run start:en` | Todos los textos en inglés ("No approval", "In review", …) | FR-010, SC-005 |
