import { WorkflowStatus } from '@core/models/workflow-status.model';

export type BatchFileStatus = 'pending' | 'uploading' | 'success' | 'error';

export interface BatchFileItem {
  id: string;
  file: File;
  title: string;
  status: BatchFileStatus;
  errorMessage: string | null;
  documentId: number | null;
  /** Estado del flujo del documento creado (HU-33); `null` al añadir el archivo y en los fallidos. */
  workflowStatus: WorkflowStatus | null;
}
