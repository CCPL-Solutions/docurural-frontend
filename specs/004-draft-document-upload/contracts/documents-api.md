# Contrato consumido: carga de documentos con estado del flujo (HU-33)

Fuente: `docurural-backend`, spec `003-draft-document-upload`
(`specs/003-draft-document-upload/contracts/documents-api.md`). No hay endpoints nuevos y los
requests no cambian: el cliente **no** envía el estado del flujo.

## `GET /api/categories` (ADMIN, EDITOR)

Ya en uso por los diálogos de carga. Cada categoría incluye `requiresApproval: boolean` (HU-31).

## `POST /api/documents` (multipart, ADMIN, EDITOR)

Request: sin cambios (`file`, `title`, `categoryId`, `responsibleArea`, `documentDate`,
`sensitivityLevel`, `description?`).

Response `201`, campo nuevo:

```json
{ "id": 48, "title": "Acta Consejo Directivo Marzo 2026", "workflowStatus": "DRAFT",
  "message": "Documento cargado como borrador" }
```

| Campo | Valores en la carga | Uso en el cliente |
|-------|---------------------|-------------------|
| `workflowStatus` | `DRAFT`, `NOT_REQUIRED` | Elige el toast de confirmación |
| `message` | texto en español | No se muestra (CAL-02) |

Errores: sin cambios (400, 403, 404, 413, 415).

## `POST /api/documents/batch` (multipart, ADMIN, EDITOR)

Request: sin cambios. Response `200`: cada elemento de `results` añade `workflowStatus`
(`DRAFT` / `NOT_REQUIRED` en los exitosos, `null` en los fallidos):

```json
{ "totalReceived": 2, "totalSuccessful": 1, "totalFailed": 1,
  "results": [
    { "fileName": "acta_enero.pdf", "success": true, "documentId": 48,
      "workflowStatus": "DRAFT", "errorMessage": null },
    { "fileName": "virus.exe", "success": false, "documentId": null,
      "workflowStatus": null, "errorMessage": "Formato de archivo no permitido" } ] }
```

## Compatibilidad

Si `workflowStatus` no llega (servidor anterior a HU-33), el cliente usa las confirmaciones
actuales.
