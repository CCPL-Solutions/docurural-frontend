# Contrato consumido: aprobación de documento (HU-37)

Fuente: `docurural-backend/specs/006-approve-document/contracts/` (implementado) y el cambio previo
del backend que añade `canApprove` a la ficha (pendiente, ver
`docurural-backend/specify-can-approve-flag.md`). Solo se recoge lo que usa el frontend. URLs
relativas a `environment.apiBaseUrl`.

## `POST /documents/{id}/approve` — nuevo (implementado)

Cuerpo (`ApproveDocumentRequest`):

```json
{ "comment": "Revisado contra el acta física. Conforme." }
```

`comment`: opcional, ≤ 1000 caracteres; el frontend envía el texto recortado o `null`.

**200** (`ApproveDocumentResponse`):

```json
{
  "id": 48,
  "workflowStatus": "APPROVED",
  "cycleNumber": 1,
  "approvedBy": 7,
  "approvedAt": "2026-12-02T09:40:12",
  "comment": "Revisado contra el acta física. Conforme.",
  "fileHash": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
  "fileHashNote": null,
  "message": "Documento aprobado"
}
```

| Código | Cuándo | Qué hace el frontend |
|--------|--------|----------------------|
| 400 | Comentario > 1000 (no debería ocurrir) | Alerta genérica en el diálogo; reintento |
| 401 | Sesión caducada | Interceptor (API-02) |
| 403 | READER, sin acceso al documento, sin permiso de aprobar o autor del documento | Alerta "No tiene permisos para aprobar este documento."; acción bloqueada |
| 404 | Documento inexistente o eliminado | Alerta "El documento ya no existe o fue eliminado…"; acción bloqueada |
| 409 | El documento no está En revisión (aprobado o devuelto por otro, etc.) | Cierra, toast de error y recarga la ficha |
| 5xx / red | — | Alerta genérica; comentario conservado; reintento |

## `GET /documents/{id}` — cambia (pendiente en el backend)

Campo nuevo `canApprove` (booleano, siempre presente): `true` solo si el usuario actual puede
aprobar o devolver el documento ahora (activo, con permiso de aprobar, no autor, documento
`IN_REVIEW` y, si es RESTRICTED o CONFIDENTIAL, ADMIN). Se calcula en cada consulta con los datos
vigentes. El frontend lo trata como opcional: ausente equivale a `false`.

## `GET /documents` — sin cambios

La acción no se ofrece en el listado.
