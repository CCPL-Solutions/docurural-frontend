# Contrato consumido: envío a revisión (HU-35)

Fuente: `docurural-backend/specs/005-submit-for-review/contracts/documents-api.md` (implementado).
Solo se recoge lo que usa el frontend. URLs relativas a `environment.apiBaseUrl`.

## `POST /documents/{id}/submit` — nuevo

Cuerpo (`SubmitDocumentRequest`):

```json
{ "note": "Revisar la lista de asistentes de la página 2." }
```

`note`: opcional, ≤ 500 caracteres; el frontend envía el texto recortado o `null`.

**200** (`SubmitDocumentResponse`):

```json
{
  "id": 48,
  "workflowStatus": "IN_REVIEW",
  "cycleNumber": 1,
  "submittedAt": "2026-11-29T10:15:30",
  "message": "Documento enviado a revisión"
}
```

| Código | Cuándo | Qué hace el frontend |
|--------|--------|----------------------|
| 400 | Nota > 500 (no debería ocurrir) | Alerta genérica en el diálogo; reintento |
| 401 | Sesión caducada | Interceptor (API-02) |
| 403 | READER, sin acceso al documento o EDITOR no autor | Alerta "No tiene permisos para enviar este documento."; acción bloqueada |
| 404 | Documento inexistente o eliminado | Alerta "El documento ya no existe o fue eliminado…"; acción bloqueada |
| 409 | El documento ya no está en Borrador | Cierra, toast de error y recarga la vista |
| 5xx / red | — | Alerta genérica; nota conservada; reintento |

## `GET /documents/{id}` — cambia

Campo nuevo `submittedAt` (fecha-hora ISO, nullable): fecha del envío del ciclo en curso si
`workflowStatus = 'IN_REVIEW'`, `null` en otro caso. El frontend lo trata como opcional.

## `GET /documents` — sin cambios

Ya devuelve `workflowStatus` y `uploadedById`, suficientes para decidir la acción en cada fila.
