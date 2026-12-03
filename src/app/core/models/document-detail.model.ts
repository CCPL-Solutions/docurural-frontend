import { DocumentFormat } from './document-format.model';
import { SensitivityLevel } from './sensitivity-level.model';
import { WorkflowStatus } from './workflow-status.model';

export interface CategoryRef {
  id: number;
  name: string;
}

export interface UploadedByRef {
  id: number;
  fullName: string;
}

export interface DocumentDetailResponse {
  id: number;
  title: string;
  description: string | null;
  category: CategoryRef;
  responsibleArea: string;
  documentDate: string;
  fileFormat: DocumentFormat;
  fileSizeBytes: number;
  originalFileName: string;
  uploadedBy: UploadedByRef;
  createdAt: string;
  sensitivityLevel: SensitivityLevel;
  workflowStatus: WorkflowStatus;
  /**
   * Fecha y hora del envío del ciclo en curso; solo informada si `workflowStatus = 'IN_REVIEW'`.
   * Ausente con un servidor anterior a HU-35 (HU-35).
   */
  submittedAt?: string | null;
  /**
   * El servidor indica si el usuario actual puede aprobar o devolver el documento ahora; se calcula
   * en cada consulta. Ausente con un servidor anterior: equivale a `false` (HU-37).
   */
  canApprove?: boolean;
}

export function isPreviewableFormat(fmt: DocumentFormat): boolean {
  return fmt === 'PDF' || fmt === 'JPG' || fmt === 'PNG';
}
