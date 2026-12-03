# Contrato consumido: devolución de documento (HU-38)

Fuente: `docurural-backend/specs/007-return-document/contracts/` (implementado) y
`docurural-backend/specs/008-can-approve-indicator/` (implementado). Solo se recoge lo que usa el
frontend. URLs relativas a `environment.apiBaseUrl`.

## `POST /documents/{id}/return` — nuevo (implementado)

Cuerpo (`ReturnDocumentRequest`, obligatorio):

```json
{ "comment": "Falta la firma del rector en la página 2 y la fecha del acta no coincide." }
```

`comment`: obligatorio, 10 a 1000 caracteres tras recortar; el frontend envía el texto recortado.

**200** (`ReturnDocumentResponse`):

```json
{
  "id": 48,
  "workflowStatus": "DRAFT",
  "cycleNumber": 1,
  "returnedBy": 7,
  "returnedAt": "2026-12-03T10:15:42",
  "comment": "Falta la firma del rector en la página 2 y la fecha del acta no coincide.",
  "message": "Documento devuelto al autor con sus observaciones"
}
```

| Código | Cuándo | Qué hace el frontend |
|--------|--------|----------------------|
| 400 con `fieldErrors.comment` | Observaciones vacías, cortas o largas (no debería ocurrir) | `applyFieldErrors`: texto bajo el campo; diálogo abierto |
| 400 sin `fieldErrors` | Cuerpo mal formado | Alerta genérica; reintento |
| 401 | Sesión caducada | Interceptor (API-02) |
| 403 | READER, sin acceso al documento, sin permiso de aprobar o autor del documento | Alerta "No tiene permisos para devolver este documento."; acción bloqueada |
| 404 | Documento inexistente o eliminado | Alerta "El documento ya no existe o fue eliminado…"; acción bloqueada |
| 409 | El documento no está En revisión (aprobado o devuelto por otro, etc.) | Cierra, toast de error y recarga la ficha |
| 5xx / red | — | Alerta genérica; observaciones conservadas; reintento |

## `GET /documents/{id}` — sin cambios

Usa el campo existente `canApprove` (`true` solo si el usuario actual puede aprobar o devolver el
documento ahora). Ausente equivale a `false`.

## `GET /documents` — sin cambios

La acción no se ofrece en el listado.
