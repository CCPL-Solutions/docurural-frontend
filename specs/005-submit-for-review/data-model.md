# Data Model: Envío de documento a revisión (HU-35)

Tipos del frontend. No hay almacenamiento propio: todo viene de la API (ver
[contracts/documents-api.md](./contracts/documents-api.md)).

## `core/models/submit-document.model.ts` (nuevo)

```ts
/** Límite de la nota para el revisor; mismo valor que el backend (FRM-02). */
export const MAX_SUBMIT_NOTE_LENGTH = 500;

export interface SubmitDocumentRequest {
  /** Nota recortada; `null` si quedó vacía. */
  note: string | null;
}

export interface SubmitDocumentResponse {
  id: number;
  workflowStatus: WorkflowStatus; // siempre 'IN_REVIEW'
  cycleNumber: number;
  submittedAt: string;            // fecha-hora ISO sin zona
  message: string;                // no se muestra (R4)
}
```

## `core/models/document-detail.model.ts` (cambia)

| Campo | Tipo | Regla |
|-------|------|-------|
| `submittedAt` | `string \| null` (opcional) | Solo informado con `workflowStatus = 'IN_REVIEW'`. Ausente en servidores anteriores. |

## `core/auth/permissions.ts` (cambia)

`canSubmitForReview(role, currentUserId, uploadedById, workflowStatus): boolean` =
`workflowStatus === 'DRAFT' && canEditDocument(role, currentUserId, uploadedById)`.

| Rol | Autor | Estado | Resultado |
|-----|-------|--------|-----------|
| ADMIN | cualquiera | DRAFT | ✅ |
| EDITOR | sí (ids iguales) | DRAFT | ✅ |
| EDITOR | no | DRAFT | ❌ |
| READER | — | — | ❌ |
| cualquiera | — | ≠ DRAFT | ❌ |

## Diálogo `SubmitForReviewDialogComponent` (nuevo)

```ts
export interface SubmitForReviewDialogData {
  document: {
    id: number;
    title: string;
    fileFormat: DocumentFormat;
    fileSizeBytes: number;
    uploadedByName: string;
  };
}

export type SubmitForReviewDialogResult =
  | { kind: 'submitted'; response: SubmitDocumentResponse }
  | { kind: 'conflict' };
// `undefined` al cancelar.
```

Estado local (signals): `note`, `loading`, `errorMessage`, `errorBlocksAction`. Derivados
(`computed`): `noteLength`, `noteTooLong`, `actionDisabled = loading || errorBlocksAction ||
noteTooLong`.

### Transiciones del diálogo

```text
abierto ──confirmar──▶ enviando ──200──▶ cerrado {submitted} + toast éxito
                          │ ──409──▶ cerrado {conflict} + toast error
                          │ ──403/404──▶ abierto, alerta, acción bloqueada
                          │ ──otro──▶ abierto, alerta, nota conservada, reintento
abierto ──cancelar/Esc──▶ cerrado undefined   (Esc y clic fuera desactivados mientras envía)
```

## Estado del documento en la interfaz

```text
DRAFT ──envío (autor/ADMIN)──▶ IN_REVIEW
```

Solo esta transición la origina la interfaz; el resto del ciclo (HU-37/38/39) no cambia aquí.
