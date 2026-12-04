import {
  WORKFLOW_STATUSES,
  WORKFLOW_STATUS_ICONS,
  WORKFLOW_STATUS_LABELS,
  hasWorkflowBadge,
  isEditLockedStatus,
  isWorkflowStatus,
  requiresChangeReason,
} from './workflow-status.model';

describe('workflow-status.model', () => {
  it('ordena los estados como el filtro', () => {
    expect(WORKFLOW_STATUSES).toEqual([
      'NOT_REQUIRED',
      'DRAFT',
      'IN_REVIEW',
      'APPROVED',
      'ARCHIVED',
    ]);
  });

  it('isWorkflowStatus acepta solo los cinco estados', () => {
    for (const status of WORKFLOW_STATUSES) expect(isWorkflowStatus(status)).toBe(true);
    for (const value of ['FOO', 'draft', null, undefined, 3]) {
      expect(isWorkflowStatus(value)).toBe(false);
    }
  });

  it('hasWorkflowBadge excluye Sin flujo y los valores desconocidos', () => {
    expect(hasWorkflowBadge('NOT_REQUIRED')).toBe(false);
    expect(hasWorkflowBadge('FOO')).toBe(false);
    expect(hasWorkflowBadge(null)).toBe(false);
    expect(hasWorkflowBadge('DRAFT')).toBe(true);
    expect(hasWorkflowBadge('ARCHIVED')).toBe(true);
  });

  it('tiene etiqueta para cada estado e icono para cada estado con insignia', () => {
    expect(WORKFLOW_STATUS_LABELS.NOT_REQUIRED).toBe('Sin aprobación');
    expect(WORKFLOW_STATUS_LABELS.IN_REVIEW).toBe('En revisión');
    for (const status of WORKFLOW_STATUSES) expect(WORKFLOW_STATUS_LABELS[status]).toBeTruthy();
    expect(Object.keys(WORKFLOW_STATUS_ICONS)).toEqual([
      'DRAFT',
      'IN_REVIEW',
      'APPROVED',
      'ARCHIVED',
    ]);
  });

  it('isEditLockedStatus: solo En revisión, Aprobado y Archivado (HU-40)', () => {
    expect(isEditLockedStatus('IN_REVIEW')).toBe(true);
    expect(isEditLockedStatus('APPROVED')).toBe(true);
    expect(isEditLockedStatus('ARCHIVED')).toBe(true);
    for (const value of ['NOT_REQUIRED', 'DRAFT', 'FOO', null, undefined]) {
      expect(isEditLockedStatus(value)).toBe(false);
    }
  });

  it('requiresChangeReason: solo Aprobado (HU-40)', () => {
    expect(requiresChangeReason('APPROVED')).toBe(true);
    for (const value of ['NOT_REQUIRED', 'DRAFT', 'IN_REVIEW', 'ARCHIVED', 'FOO', undefined]) {
      expect(requiresChangeReason(value)).toBe(false);
    }
  });
});
