import { TestBed } from '@angular/core/testing';
import { WorkflowStatus } from '@core/models/workflow-status.model';
import { WorkflowStatusBadgeComponent } from './workflow-status-badge.component';

async function render(status: unknown, size?: 'sm' | 'md'): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(WorkflowStatusBadgeComponent);
  fixture.componentRef.setInput('status', status as WorkflowStatus);
  if (size) fixture.componentRef.setInput('size', size);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('WorkflowStatusBadgeComponent', () => {
  it.each(['NOT_REQUIRED', null, undefined, 'FOO'])('no muestra nada con %s', async (status) => {
    const el = await render(status);
    expect(el.querySelector('.workflow-badge')).toBeNull();
  });

  it.each([
    ['DRAFT', 'Borrador', 'edit_note'],
    ['IN_REVIEW', 'En revisión', 'hourglass_empty'],
    ['APPROVED', 'Aprobado', 'check_circle'],
    ['ARCHIVED', 'Archivado', 'inventory_2'],
  ])('muestra %s con su texto e icono', async (status, label, icon) => {
    const el = await render(status);
    const badge = el.querySelector('.workflow-badge');
    expect(badge?.classList).toContain(`workflow-badge--${status}`);
    expect(badge?.textContent).toContain(label);
    const iconEl = el.querySelector('mat-icon');
    expect(iconEl?.textContent?.trim()).toBe(icon);
    expect(iconEl?.getAttribute('aria-hidden')).toBe('true');
  });

  it('usa el tamaño md por defecto y sm cuando se pide', async () => {
    expect((await render('DRAFT')).querySelector('.workflow-badge--md')).not.toBeNull();
    expect((await render('DRAFT', 'sm')).querySelector('.workflow-badge--sm')).not.toBeNull();
  });
});
