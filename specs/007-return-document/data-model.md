# Data Model: Devolución de documento con observaciones (HU-38)

Tipos del frontend. No hay almacenamiento propio: todo viene de la API (ver
[contracts/documents-api.md](./contracts/documents-api.md)).

## `core/models/return-document.model.ts` (nuevo)

```ts
/** Límites de las observaciones; mismos valores que el backend (FRM-02, HU-38). */
export const MIN_RETURN_COMMENT_LENGTH = 10;
export const MAX_RETURN_COMMENT_LENGTH = 1000;

export interface ReturnDocumentRequest {
  /** Observaciones recortadas; obligatorias. */
  comment: string;
}

export interface ReturnDocumentResponse {
  id: number;
  workflowStatus: WorkflowStatus; // siempre 'DRAFT'
  cycleNumber: number;
  returnedBy: number;
  returnedAt: string;             // fecha-hora ISO sin zona
  comment: string;
  message: string;                // no se muestra (R5)
}
```

Esta historia solo usa `workflowStatus`; el resto queda tipado para HU-41.

## Visibilidad (sin cambios en el modelo)

Se reutiliza `canApproveDocument(meta)` y `DocumentDetailResponse.canApprove` (HU-37):

| `workflowStatus` | `canApprove` | "Aprobar" y "Devolver con observaciones" |
|------------------|--------------|------------------------------------------|
| IN_REVIEW | `true` | ✅ |
| IN_REVIEW | `false` o ausente | ❌ |
| otro | cualquiera | ❌ |

## `shared/forms/validators.ts` (cambia)

`trimmedRequired(): ValidatorFn` → `{ required: true }` si `(value ?? '').trim()` está vacío.

## Validación de las observaciones

| Regla (sobre el texto recortado) | Clave | Mensaje |
|----------------------------------|-------|---------|
| Vacío | `required` | "Debe indicar el motivo de la devolución." |
| 1 a 9 caracteres | `minlength` | "Las observaciones deben tener al menos 10 caracteres." |
| > 1000 caracteres | `maxlength` | "Las observaciones no pueden superar los 1000 caracteres." |
| Error del servidor (400) | `backend` | Texto de `fieldErrors.comment` |

Los mensajes viven en `RETURN_DOCUMENT_MESSAGES.comment` con `required` antes de `minlength`. Solo
se muestran con el control tocado (blur o intento de confirmar).

## Diálogo `ReturnDocumentDialogComponent` (nuevo)

```ts
export interface ReturnDocumentDialogData {
  document: DialogDocumentSummary;
}

export type ReturnDocumentDialogResult =
  | { kind: 'returned'; response: ReturnDocumentResponse }
  | { kind: 'conflict' };
// `undefined` al cancelar.
```

Estado: formulario `{ comment }`; signals `loading`, `errorMessage`, `errorBlocksAction`. Derivados:
`commentLength` (del valor del control), `actionDisabled = loading || errorBlocksAction` (la
invalidez no deshabilita: se muestra al confirmar).

### Transiciones del diálogo

```text
abierto ──confirmar (inválido)──▶ abierto, errores bajo el campo, sin petición
abierto ──confirmar (válido)──▶ devolviendo ──200──▶ cerrado {returned} + toast éxito
                                   │ ──409──▶ cerrado {conflict} + toast error
                                   │ ──400 fieldErrors──▶ abierto, error bajo el campo
                                   │ ──403/404──▶ abierto, alerta, acción bloqueada
                                   │ ──otro──▶ abierto, alerta, texto conservado, reintento
abierto ──cancelar/Esc──▶ cerrado undefined   (Esc y clic fuera desactivados mientras devuelve)
```

## Estado del documento en la interfaz

```text
IN_REVIEW ──devolución (canApprove)──▶ DRAFT   (la ficha fija canApprove = false)
```
