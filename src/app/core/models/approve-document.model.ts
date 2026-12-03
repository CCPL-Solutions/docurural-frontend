import { WorkflowStatus } from './workflow-status.model';

/** Límite del comentario del aprobador; mismo valor que el backend (FRM-02, HU-37). */
export const MAX_APPROVE_COMMENT_LENGTH = 1000;

/** Cuerpo de la aprobación (HU-37). */
export interface ApproveDocumentRequest {
  /** Comentario recortado; `null` si quedó vacío. */
  comment: string | null;
}

/**
 * Respuesta de la aprobación: el visto bueno registrado (HU-37). Esta historia solo usa
 * `workflowStatus`; el resto queda tipado para la sección "Visto bueno" de HU-41.
 */
export interface ApproveDocumentResponse {
  id: number;
  /** Siempre `'APPROVED'` tras una aprobación correcta. */
  workflowStatus: WorkflowStatus;
  cycleNumber: number;
  /** Id del aprobador. */
  approvedBy: number;
  /** Fecha y hora ISO de la aprobación, sin zona. */
  approvedAt: string;
  comment: string | null;
  /** Huella SHA-256 del archivo al aprobar; `null` si el documento no la tenía. */
  fileHash: string | null;
  /** "Sin hash disponible" cuando `fileHash` es `null`. Texto del backend, no se muestra aquí. */
  fileHashNote: string | null;
  /** Texto del backend; la interfaz no lo muestra (usa sus propios textos traducibles). */
  message: string;
}
