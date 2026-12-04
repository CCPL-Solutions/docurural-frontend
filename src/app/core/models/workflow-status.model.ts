/** Estado del documento en el flujo de aprobación (HU-33/HU-42). */
export type WorkflowStatus = 'NOT_REQUIRED' | 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED';

/** Estados con insignia: los documentos sin flujo no muestran ninguna. */
export type BadgedWorkflowStatus = Exclude<WorkflowStatus, 'NOT_REQUIRED'>;

/** Orden canónico de los estados (opciones del filtro, FR-004). */
export const WORKFLOW_STATUSES: readonly WorkflowStatus[] = [
  'NOT_REQUIRED',
  'DRAFT',
  'IN_REVIEW',
  'APPROVED',
  'ARCHIVED',
];

export const WORKFLOW_STATUS_LABELS: Record<WorkflowStatus, string> = {
  NOT_REQUIRED: $localize`:@@workflow.status.notRequired:Sin aprobación`,
  DRAFT: $localize`:@@workflow.status.draft:Borrador`,
  IN_REVIEW: $localize`:@@workflow.status.inReview:En revisión`,
  APPROVED: $localize`:@@workflow.status.approved:Aprobado`,
  ARCHIVED: $localize`:@@workflow.status.archived:Archivado`,
};

/** Material Icons: lápiz, reloj de arena, check y caja de archivo. */
export const WORKFLOW_STATUS_ICONS: Record<BadgedWorkflowStatus, string> = {
  DRAFT: 'edit_note',
  IN_REVIEW: 'hourglass_empty',
  APPROVED: 'check_circle',
  ARCHIVED: 'inventory_2',
};

/** Comprueba que un valor recibido del servidor es un estado conocido. */
export function isWorkflowStatus(value: unknown): value is WorkflowStatus {
  return typeof value === 'string' && (WORKFLOW_STATUSES as readonly string[]).includes(value);
}

/** `true` solo para los estados que muestran insignia (no para Sin flujo ni desconocidos). */
export function hasWorkflowBadge(value: unknown): value is BadgedWorkflowStatus {
  return isWorkflowStatus(value) && value !== 'NOT_REQUIRED';
}

/**
 * Estados en los que la ficha muestra el aviso de bloqueo (HU-40): En revisión, Aprobado y
 * Archivado. Sin flujo, Borrador y los valores desconocidos no se bloquean.
 */
export function isEditLockedStatus(value: unknown): boolean {
  return value === 'IN_REVIEW' || value === 'APPROVED' || value === 'ARCHIVED';
}

/** Solo un documento Aprobado exige el motivo del cambio al editar sus metadatos (HU-40). */
export function requiresChangeReason(value: unknown): boolean {
  return value === 'APPROVED';
}
