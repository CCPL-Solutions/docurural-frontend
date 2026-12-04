import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Document } from '@core/models/document.model';
import { Role } from '@core/models/role.model';
import { DocumentRowActionsComponent } from './document-row-actions.component';

const doc: Document = {
  id: 7,
  title: 'Acta 7',
  category: 'Actas',
  responsibleArea: 'Rectoría',
  documentDate: '2026-01-01',
  fileFormat: 'PDF',
  fileSizeBytes: 100,
  uploadedBy: 'Ana Pérez',
  uploadedById: 2,
  createdAt: '2026-01-01T00:00:00Z',
  sensitivityLevel: 'INTERNAL',
  workflowStatus: 'NOT_REQUIRED',
};

describe('DocumentRowActionsComponent', () => {
  async function render(role: Role, currentUserId: number | null, document: Document = doc) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(DocumentRowActionsComponent);
    fixture.componentRef.setInput('doc', document);
    fixture.componentRef.setInput('role', role);
    fixture.componentRef.setInput('currentUserId', currentUserId);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('«Ver documento» es un enlace al detalle (D35)', async () => {
    const host = await render('READER', 1);

    const link = host.querySelector<HTMLAnchorElement>('a[aria-label="Ver documento"]');
    expect(link?.getAttribute('href')).toBe('/documents/7');
  });

  it('un EDITOR ve «Editar» en lo que subió', async () => {
    const host = await render('EDITOR', 2);

    expect(host.querySelector('[aria-label="Editar documento"]')).not.toBeNull();
  });

  // R5: con el mismo nombre («Ana Pérez») pero otro id, antes veía «Editar».
  it('R5: un EDITOR homónimo no ve «Editar» en documentos ajenos', async () => {
    const host = await render('EDITOR', 1);

    expect(host.querySelector('[aria-label="Editar documento"]')).toBeNull();
  });

  describe('Enviar a revisión (HU-35)', () => {
    const draft: Document = { ...doc, workflowStatus: 'DRAFT' };
    const label = '[aria-label="Enviar a revisión: Acta 7"]';

    it('ADMIN lo ve en un borrador, después de Descargar, y emite el documento', async () => {
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const fixture = TestBed.createComponent(DocumentRowActionsComponent);
      fixture.componentRef.setInput('doc', draft);
      fixture.componentRef.setInput('role', 'ADMIN');
      fixture.componentRef.setInput('currentUserId', 1);
      const emitted: Document[] = [];
      fixture.componentInstance.sendToReview.subscribe((d) => emitted.push(d));
      await fixture.whenStable();
      const host = fixture.nativeElement as HTMLElement;

      const buttons = Array.from(host.querySelectorAll('[aria-label]')).map((b) =>
        b.getAttribute('aria-label'),
      );
      const downloadIndex = buttons.findIndex((l) => l?.startsWith('Descargar'));
      expect(buttons[downloadIndex + 1]).toBe('Enviar a revisión: Acta 7');

      host.querySelector<HTMLButtonElement>(label)!.click();
      expect(emitted).toEqual([draft]);
    });

    it.each(['NOT_REQUIRED', 'IN_REVIEW'] as const)('no aparece en %s', async (status) => {
      const host = await render('ADMIN', 1, { ...doc, workflowStatus: status });
      expect(host.querySelector(label)).toBeNull();
    });

    it('un EDITOR lo ve en su propio borrador (ids iguales)', async () => {
      const host = await render('EDITOR', 2, draft);
      expect(host.querySelector(label)).not.toBeNull();
    });

    it('un EDITOR no lo ve en un borrador ajeno, aunque tenga el mismo nombre', async () => {
      const host = await render('EDITOR', 1, draft);
      expect(host.querySelector(label)).toBeNull();
    });

    it('un READER no lo ve', async () => {
      const host = await render('READER', 2, draft);
      expect(host.querySelector(label)).toBeNull();
    });
  });

  describe('Editar y Eliminar según el estado (HU-40)', () => {
    const edit = '[aria-label="Editar documento"]';
    const del = '[aria-label="Eliminar documento"]';

    it.each([
      ['NOT_REQUIRED', true, true],
      ['DRAFT', true, true],
      ['IN_REVIEW', false, false],
      ['APPROVED', true, false],
      ['ARCHIVED', false, false],
    ] as const)('ADMIN en %s: Editar %s, Eliminar %s', async (status, canEdit, canDelete) => {
      const host = await render('ADMIN', 1, { ...doc, workflowStatus: status });
      expect(host.querySelector(edit) !== null).toBe(canEdit);
      expect(host.querySelector(del) !== null).toBe(canDelete);
    });

    it.each([
      ['NOT_REQUIRED', true],
      ['DRAFT', true],
      ['IN_REVIEW', false],
      ['APPROVED', false],
      ['ARCHIVED', false],
    ] as const)('EDITOR autor en %s: Editar %s, nunca Eliminar', async (status, canEdit) => {
      const host = await render('EDITOR', 2, { ...doc, workflowStatus: status });
      expect(host.querySelector(edit) !== null).toBe(canEdit);
      expect(host.querySelector(del)).toBeNull();
    });
  });
});
