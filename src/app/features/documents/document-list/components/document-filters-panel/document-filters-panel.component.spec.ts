import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { FilterOptionsResponse } from '@core/models/filter-options.model';
import { DocumentFilters, EMPTY_FILTERS } from '../../document-filters.model';
import { DocumentFiltersPanelComponent } from './document-filters-panel.component';

async function setup(options: Partial<FilterOptionsResponse> | null, canSeeUploadedBy = false) {
  TestBed.configureTestingModule({ providers: [provideNativeDateAdapter()] });
  const fixture = TestBed.createComponent(DocumentFiltersPanelComponent);
  fixture.componentRef.setInput(
    'options',
    options ? { categories: [], users: canSeeUploadedBy ? [] : null, ...options } : null,
  );
  fixture.componentRef.setInput('canSeeUploadedBy', canSeeUploadedBy);
  const emitted: DocumentFilters[] = [];
  fixture.componentInstance.draftChange.subscribe((draft) => emitted.push(draft));
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, emitted };
}

const workflowLabel = (el: HTMLElement) => el.querySelector('#filter-workflow-status-label');
const gridCols = (el: HTMLElement) =>
  el.querySelector<HTMLElement>('.filters-panel__grid')!.style.getPropertyValue('--filters-cols');

async function openWorkflowSelect(fixture: { whenStable(): Promise<unknown> }, el: HTMLElement) {
  const field = workflowLabel(el)!.closest('.field')!;
  field.querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
  await fixture.whenStable();
  return Array.from(document.querySelectorAll<HTMLElement>('mat-option'));
}

describe('DocumentFiltersPanelComponent (estado del flujo, HU-42)', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it.each([null, {}, { workflowStatuses: [] }])(
    'no muestra el filtro sin opciones (%o)',
    async (options) => {
      const { el } = await setup(options);
      expect(workflowLabel(el)).toBeNull();
      expect(gridCols(el)).toBe('4');
    },
  );

  it('muestra el filtro como segundo campo, con las opciones en orden canónico', async () => {
    const { fixture, el } = await setup({
      workflowStatuses: ['ARCHIVED', 'NOT_REQUIRED', 'FOO', 'APPROVED'],
    });
    const fields = el.querySelectorAll('.filters-panel__grid > .field');
    expect(fields[1].querySelector('#filter-workflow-status-label')?.textContent).toContain(
      'Estado del flujo',
    );

    const options = await openWorkflowSelect(fixture, el);
    expect(options.map((o) => o.textContent?.trim())).toEqual([
      'Todos los estados',
      'Sin aprobación',
      'Aprobado',
      'Archivado',
    ]);
  });

  it('emite el estado elegido y null con "Todos los estados"', async () => {
    const { fixture, el, emitted } = await setup({
      workflowStatuses: ['NOT_REQUIRED', 'DRAFT', 'IN_REVIEW', 'APPROVED', 'ARCHIVED'],
    });
    let options = await openWorkflowSelect(fixture, el);
    options.find((o) => o.textContent?.includes('En revisión'))!.click();
    await fixture.whenStable();
    expect(emitted.at(-1)).toEqual({ ...EMPTY_FILTERS, workflowStatus: 'IN_REVIEW' });

    fixture.componentRef.setInput('draft', { ...EMPTY_FILTERS, workflowStatus: 'IN_REVIEW' });
    await fixture.whenStable();
    options = await openWorkflowSelect(fixture, el);
    options[0].click();
    await fixture.whenStable();
    expect(emitted.at(-1)).toEqual({ ...EMPTY_FILTERS, workflowStatus: null });
  });

  it('ajusta las columnas al estado del flujo y a "Subido por"', async () => {
    // Con 5 o 6 campos: dos filas de 3 (research R7).
    expect(gridCols((await setup({ workflowStatuses: ['DRAFT'] })).el)).toBe('3');
    TestBed.resetTestingModule();
    expect(gridCols((await setup({ workflowStatuses: ['DRAFT'] }, true)).el)).toBe('3');
    TestBed.resetTestingModule();
    expect(gridCols((await setup({}, true)).el)).toBe('3');
  });
});
