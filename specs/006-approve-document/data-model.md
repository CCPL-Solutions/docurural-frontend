# Data Model: Aprobación de documento — visto bueno digital (HU-37)

Tipos del frontend. No hay almacenamiento propio: todo viene de la API (ver
[contracts/documents-api.md](./contracts/documents-api.md)).

## `core/models/approve-document.model.ts` (nuevo)

```ts
/** Límite del comentario del aprobador; mismo valor que el backend (FRM-02). */
export const MAX_APPROVE_COMMENT_LENGTH = 1000;

export interface ApproveDocumentRequest {
  /** Comentario recortado; `null` si quedó vacío. */
  comment: string | null;
}

export interface ApproveDocumentResponse {
  id: number;
  workflowStatus: WorkflowStatus; // siempre 'APPROVED'
  cycleNumber: number;
  approvedBy: number;
  approvedAt: string;             // fecha-hora ISO sin zona
  comment: string | null;
  fileHash: string | null;
  fileHashNote: string | null;    // "Sin hash disponible" si no hay huella
  message: string;                // no se muestra (R5)
}
```

Esta historia solo usa `workflowStatus`; el resto queda tipado para HU-41.

## `core/models/document-detail.model.ts` (cambia)

| Campo | Tipo | Regla |
|-------|------|-------|
| `canApprove` | `boolean` (opcional) | El servidor lo calcula en cada consulta para el usuario actual. Ausente mientras el backend no lo publique: se trata como `false`. |

## `core/auth/permissions.ts` (cambia)

`canApproveDocument(doc): boolean` = `doc.workflowStatus === 'IN_REVIEW' && doc.canApprove === true`.

| `workflowStatus` | `canApprove` | Resultado |
|------------------|--------------|-----------|
| IN_REVIEW | `true` | ✅ |
| IN_REVIEW | `false` o ausente | ❌ |
| otro | cualquiera | ❌ |

## `DialogDocumentCardComponent` (nuevo, extraído)

```ts
export interface DialogDocumentSummary {
  id: number;
  title: string;
  fileFormat: DocumentFormat;
  fileSizeBytes: number;
  uploadedByName: string;
}
// input.required<DialogDocumentSummary>() → document
```

`SubmitForReviewDialogData.document` y `ApproveDocumentDialogData.document` pasan a tipar con
`DialogDocumentSummary`.

## Diálogo `ApproveDocumentDialogComponent` (nuevo)

```ts
export interface ApproveDocumentDialogData {
  document: DialogDocumentSummary;
}

export type ApproveDocumentDialogResult =
  | { kind: 'approved'; response: ApproveDocumentResponse }
  | { kind: 'conflict' };
// `undefined` al cancelar.
```

Estado local (signals): `comment`, `loading`, `errorMessage`, `errorBlocksAction`. Derivados
(`computed`): `commentLength`, `commentTooLong`, `actionDisabled = loading || errorBlocksAction ||
commentTooLong`.

### Transiciones del diálogo

```text
abierto ──confirmar──▶ aprobando ──200──▶ cerrado {approved} + toast éxito
                          │ ──409──▶ cerrado {conflict} + toast error
                          │ ──403/404──▶ abierto, alerta, acción bloqueada
                          │ ──otro──▶ abierto, alerta, comentario conservado, reintento
abierto ──cancelar/Esc──▶ cerrado undefined   (Esc y clic fuera desactivados mientras aprueba)
```

## Estado del documento en la interfaz

```text
IN_REVIEW ──aprobación (canApprove)──▶ APPROVED   (la ficha fija canApprove = false)
```
