import { Role } from '@core/models/role.model';
import { User } from '@core/models/user.model';
import { WorkflowStatus, isWorkflowStatus } from '@core/models/workflow-status.model';
import { DocumentDetailResponse } from '@core/models/document-detail.model';

// Único punto donde se decide qué puede hacer cada rol. Las comparaciones con 'ADMIN' o 'EDITOR'
// fuera de este archivo están prohibidas (D33).

export function isAdmin(role: Role | null | undefined): boolean {
  return role === 'ADMIN';
}

export function isEditor(role: Role | null | undefined): boolean {
  return role === 'EDITOR';
}

/** Solo un ADMIN filtra el listado de documentos por quién los subió. */
export function canSeeUploadedByFilter(role: Role | null | undefined): boolean {
  return isAdmin(role);
}

/** ADMIN edita cualquier documento; EDITOR, solo los que subió. Compara ids, no nombres (D34, R5). */
export function canEditDocument(
  role: Role,
  currentUserId: number | null | undefined,
  uploadedById: number,
): boolean {
  return (
    isAdmin(role) || (isEditor(role) && currentUserId != null && uploadedById === currentUserId)
  );
}

/**
 * Solo el autor (ADMIN o EDITOR) o cualquier ADMIN envía a revisión, y solo en Borrador (HU-35).
 * Compara ids (D34).
 */
export function canSubmitForReview(
  role: Role,
  currentUserId: number | null | undefined,
  uploadedById: number,
  workflowStatus: WorkflowStatus,
): boolean {
  return workflowStatus === 'DRAFT' && canEditDocument(role, currentUserId, uploadedById);
}

/**
 * Aprobar lo decide el servidor (permiso vigente, no autor, sensibilidad) con `canApprove`; aquí
 * solo se obedece y se exige En revisión. El rol no otorga la acción (HU-37).
 */
export function canApproveDocument(
  doc: Pick<DocumentDetailResponse, 'workflowStatus' | 'canApprove'>,
): boolean {
  return doc.workflowStatus === 'IN_REVIEW' && doc.canApprove === true;
}

/**
 * Sin flujo y Borrador conservan las reglas del MVP; un estado desconocido o ausente se trata como
 * Sin flujo (HU-40).
 */
function isOpenForChanges(workflowStatus: WorkflowStatus | null | undefined): boolean {
  return (
    !isWorkflowStatus(workflowStatus) ||
    workflowStatus === 'NOT_REQUIRED' ||
    workflowStatus === 'DRAFT'
  );
}

/**
 * Editar metadatos: la regla de HU-13 y, además, que el estado lo permita (HU-40). Sin flujo y
 * Borrador, como hoy; Aprobado, solo ADMIN (con motivo); En revisión y Archivado, nadie. Mismo
 * orden que el servidor: primero el permiso, luego el estado.
 */
export function canEditDocumentMetadata(
  role: Role,
  currentUserId: number | null | undefined,
  uploadedById: number,
  workflowStatus: WorkflowStatus | null | undefined,
): boolean {
  if (!canEditDocument(role, currentUserId, uploadedById)) return false;
  return isOpenForChanges(workflowStatus) || (workflowStatus === 'APPROVED' && isAdmin(role));
}

/** Solo ADMIN elimina (HU-14), y solo documentos en Borrador o Sin flujo (HU-40). */
export function canDeleteDocument(
  role: Role,
  workflowStatus: WorkflowStatus | null | undefined,
): boolean {
  return isAdmin(role) && isOpenForChanges(workflowStatus);
}

export function canUploadDocument(role: Role): boolean {
  return isAdmin(role) || isEditor(role);
}

/**
 * Solo ADMIN y EDITOR pueden tener el permiso de aprobar documentos (HU-32). El rol no lo otorga:
 * indica si la casilla se puede marcar.
 */
export function canHoldApprovalPermission(role: Role | null | undefined): boolean {
  return isAdmin(role) || isEditor(role);
}

/**
 * Aprobador activo: activo, con el permiso de aprobar y con un rol que puede tenerlo. Misma
 * definición que `countActiveApprovers` del backend (HU-31).
 */
export function isActiveApprover(user: User): boolean {
  return user.status === 'ACTIVE' && user.canApprove && canHoldApprovalPermission(user.role);
}
