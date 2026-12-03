import { Role } from '@core/models/role.model';
import { User } from '@core/models/user.model';
import { WorkflowStatus } from '@core/models/workflow-status.model';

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

export function canDeleteDocument(role: Role): boolean {
  return isAdmin(role);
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
