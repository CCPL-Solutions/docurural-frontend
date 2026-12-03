import { WorkflowStatus } from './workflow-status.model';

/** Límite de la nota para el revisor; mismo valor que el backend (FRM-02, HU-35). */
export const MAX_SUBMIT_NOTE_LENGTH = 500;

/** Cuerpo del envío a revisión (HU-35). */
export interface SubmitDocumentRequest {
  /** Nota recortada; `null` si quedó vacía. */
  note: string | null;
}

/** Respuesta del envío a revisión (HU-35). */
export interface SubmitDocumentResponse {
  id: number;
  /** Siempre `'IN_REVIEW'` tras un envío correcto. */
  workflowStatus: WorkflowStatus;
  cycleNumber: number;
  /** Fecha y hora ISO del envío, sin zona. */
  submittedAt: string;
  /** Texto del backend; la interfaz no lo muestra (usa sus propios textos traducibles). */
  message: string;
}
