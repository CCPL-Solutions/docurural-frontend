# Quickstart: validar la HU-33 (carga de documento en estado Borrador)

## Requisitos previos

- `npm ci` en `docurural-frontend`.
- Para la validación manual contra la API real: `docurural-backend` con la HU-33 (spec
  `003-draft-document-upload`) en `localhost:8080`, con un ADMIN y un EDITOR, una categoría activa
  con "Requiere aprobación" (por ejemplo Actas) y otra sin ella.

## Comprobaciones automáticas

```bash
npm run lint
npm run check:styles
npm run test:ci          # unitarios + umbrales de cobertura
npm run build            # es y en
npm run format:check
npm run e2e:ci           # flujos E2E con API simulada
npm run extract-i18n     # y revisar src/locale/messages.en.xlf
```

## Escenarios manuales

| # | Como | Pasos | Resultado esperado | Spec |
|---|------|-------|--------------------|------|
| 1 | EDITOR | Abrir "Subir documento" sin elegir categoría | Sin aviso de aprobación | US1-3 |
| 2 | EDITOR | Elegir Actas | Banner bajo Categoría / Área: "Los documentos de esta categoría requieren aprobación. Se guardará como borrador y deberá enviarlo a revisión." | US1-1, FR-001 |
| 3 | EDITOR | Cambiar a una categoría sin aprobación | El banner desaparece | US1-2, FR-002 |
| 4 | EDITOR | Cargar en Actas | Toast "Documento cargado como borrador" / "“[título]” quedó como borrador. Envíelo a revisión cuando esté listo."; el listado muestra la etiqueta Borrador | US2-1, FR-003 |
| 5 | EDITOR | Cargar en una categoría sin aprobación | Toast actual "Documento cargado" | US2-2, FR-007 |
| 6 | ADMIN | Abrir el formulario con Actas elegida; en otra pestaña desactivar "Requiere aprobación" de Actas; guardar | Toast actual (manda la respuesta del servidor) | US2-3 |
| 7 | EDITOR | Carga múltiple en Actas con dos archivos válidos | Banner visible antes de subir; filas "Borrador"; resumen y toast "2 de 2 archivos cargados como borrador." | US3-1/2, FR-004/005 |
| 8 | EDITOR | Carga múltiple en Actas con un archivo que el servidor rechace | Fila fallida con "Error"; resumen "1 de 2 archivos cargados como borrador. 1 falló." | US3-2 |
| 9 | EDITOR | Carga múltiple en una categoría sin aprobación | Filas "Cargado"; resumen y toast actuales | US3-3 |
| 10 | EDITOR | Ventana estrecha (móvil) con Actas elegida | El banner ocupa todo el ancho y el texto se ajusta | Edge case |
| 11 | EDITOR | Editar metadatos de un borrador y cambiar a Actas | El diálogo de edición no muestra el aviso | Edge case |
| 12 | EDITOR | Repetir 2, 4 y 7 con `npm run start:en` | Textos en inglés | FR-008, SC-004 |
