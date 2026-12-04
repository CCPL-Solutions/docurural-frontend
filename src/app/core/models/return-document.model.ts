import { WorkflowStatus } from './workflow-status.model';

/** Límites de las observaciones de la devolución; mismos valores que el backend (FRM-02, HU-38). */
export const MIN_RETURN_COMMENT_LENGTH = 10;
export const MAX_RETURN_COMMENT_LENGTH = 1000;

/** Cuerpo de la devolución con observaciones (HU-38). */
export interface ReturnDocumentRequest {
  /** Observaciones recortadas; obligatorias. */
  comment: string;
}

/**
 * Respuesta de la devolución (HU-38). Esta historia solo usa `workflowStatus`; el resto queda
 * tipado para el historial del flujo de HU-41.
 */
export interface ReturnDocumentResponse {
  id: number;
  /** Siempre `'DRAFT'` tras una devolución correcta. */
  workflowStatus: WorkflowStatus;
  cycleNumber: number;
  /** Id del usuario que devolvió el documento. */
  returnedBy: number;
  /** Fecha y hora ISO de la devolución, sin zona. */
  returnedAt: string;
  /** Observaciones registradas, sin espacios al inicio ni al final. */
  comment: string;
  /** Texto del backend; la interfaz no lo muestra (usa sus propios textos traducibles). */
  message: string;
}
