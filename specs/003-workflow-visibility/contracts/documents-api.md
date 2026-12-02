# Contrato consumido: documentos (HU-42)

Contrato que el frontend consume de `docurural-backend` (spec `004-workflow-visibility`, rama
`feature/hu-42`, commit `f7470ef`). Solo se documenta lo que cambia o lo que la interfaz usa de
nuevo. No hay endpoints nuevos; la búsqueda es `GET /api/documents` con `q` (no existe
`/api/documents/search`).

## `GET /api/documents`

Parámetro nuevo, opcional:

| Parámetro | Valores | Cuándo lo envía el cliente |
|-----------|---------|----------------------------|
| `workflowStatus` | `NOT_REQUIRED`, `DRAFT`, `IN_REVIEW`, `APPROVED`, `ARCHIVED` | Solo si `DocumentFilters.workflowStatus` no es `null` |

Respuesta (solo lo nuevo):

```json
{
  "documents": [{ "id": 48, "title": "Acta…", "sensitivityLevel": "INTERNAL", "workflowStatus": "IN_REVIEW" }],
  "activeFilters": { "categoryId": 1, "categoryName": "Actas", "workflowStatus": "IN_REVIEW" }
}
```

- Resultados, `totalDocuments` y `totalPages` ya vienen filtrados por visibilidad (el cliente no
  filtra nada, FR-011).
- Un estado no visible devuelve `200` con lista vacía → estado vacío "sin resultados para los
  filtros".
- `400` "El estado del flujo indicado no es válido" si el valor es desconocido → toast + estado de
  error del listado (sin cambios en el manejo actual).

## `GET /api/documents/filter-options`

```json
{ "categories": [ ... ], "users": null, "workflowStatuses": ["NOT_REQUIRED", "APPROVED", "ARCHIVED"] }
```

- ADMIN y EDITOR (incluidos los aprobadores): los cinco valores. READER: los tres oficiales.
- Si falta o viene vacío, el filtro no se muestra (FR-007).

## `GET /api/documents/{id}`

- Respuesta 200: incluye `workflowStatus` (existente desde HU-33).
- `403` "No tiene permisos para acceder a este documento" (sensibilidad o estado del flujo) →
  pantalla de acceso denegado (R9).
- `404` sin cambios → "Documento no encontrado".

## `GET /api/documents/{id}/view`

- `403` (cuerpo `Blob` con JSON) → pantalla de acceso denegado; se descartan los metadatos ya
  cargados (R9).

## `GET /api/documents/{id}/download`

- `403` (cuerpo `Blob` con JSON) → toast de error con el texto traducido del cliente (R10).

## `GET /api/dashboard/stats`

Sin cambios de forma; los valores ya vienen filtrados por visibilidad. El cliente no cambia.
