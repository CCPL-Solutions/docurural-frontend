import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { Category } from '@core/models/category.model';
import { UploadDocumentResponse } from '@core/models/upload-document.model';
import { WorkflowStatus } from '@core/models/workflow-status.model';
import { AuthService } from '@core/services/auth.service';
import { CategoriesService } from '@core/services/categories.service';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import { UploadDocumentDialogComponent } from './upload-document-dialog.component';

const category = (id: number, requiresApproval: boolean): Category => ({
  id,
  name: requiresApproval ? 'Actas' : 'Circulares',
  description: null,
  status: 'ACTIVE',
  documentCount: 0,
  createdAt: '2026-01-01T00:00:00Z',
  createdBy: 'Ana Pérez',
  defaultSensitivityLevel: 'INTERNAL',
  requiresApproval,
});

const WITH_APPROVAL = category(1, true);
const WITHOUT_APPROVAL = category(2, false);

const response = (workflowStatus?: WorkflowStatus): UploadDocumentResponse => ({
  id: 48,
  title: 'Acta marzo',
  category: 'Actas',
  responsibleArea: 'Rectoría',
  documentDate: '2026-03-01',
  fileFormat: 'PDF',
  fileSizeBytes: 1024,
  originalFileName: 'acta.pdf',
  createdAt: '2026-03-01T10:00:00-05:00',
  message: 'Mensaje del servidor',
  sensitivityLevel: 'INTERNAL',
  ...(workflowStatus ? { workflowStatus } : {}),
});

describe('UploadDocumentDialogComponent', () => {
  let create: ReturnType<typeof vi.fn>;
  let success: ReturnType<typeof vi.fn>;
  let close: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    create = vi.fn(() => of(response('NOT_REQUIRED')));
    success = vi.fn();
    close = vi.fn();
  });

  async function render() {
    TestBed.configureTestingModule({
      providers: [
        provideNativeDateAdapter(),
        { provide: MatDialogRef, useValue: { close, disableClose: false } },
        {
          provide: CategoriesService,
          useValue: {
            list: () =>
              of({
                totalCategories: 2,
                activeCategories: 2,
                inactiveCategories: 0,
                categories: [WITH_APPROVAL, WITHOUT_APPROVAL],
              }),
          },
        },
        { provide: DocumentsService, useValue: { create } },
        { provide: NotificationService, useValue: { success } },
        {
          provide: AuthService,
          useValue: { currentUser: () => ({ id: 3, fullName: 'Eva', role: 'EDITOR' }) },
        },
      ],
    });
    const fixture = TestBed.createComponent(UploadDocumentDialogComponent);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const form = fixture.componentInstance['form'];

    const selectCategory = async (id: number | null) => {
      form.controls.categoryId.setValue(id);
      await fixture.whenStable();
    };
    const banner = () => host.querySelector('app-approval-required-banner');

    /** Completa el formulario y lo envía. */
    const submit = async (categoryId: number) => {
      fixture.componentInstance['onFileSelected'](
        new File(['%PDF'], 'acta.pdf', { type: 'application/pdf' }),
      );
      form.patchValue({
        title: 'Acta marzo',
        categoryId,
        responsibleArea: 'Rectoría',
        documentDate: new Date(2026, 2, 1),
      });
      fixture.componentInstance['onSubmit']();
      await fixture.whenStable();
    };

    return { selectCategory, banner, submit };
  }

  describe('aviso de aprobación (US1)', () => {
    it('no se muestra sin categoría elegida', async () => {
      const { banner } = await render();
      expect(banner()).toBeNull();
    });

    it('aparece con una categoría que requiere aprobación y desaparece al cambiarla', async () => {
      const { selectCategory, banner } = await render();

      await selectCategory(WITH_APPROVAL.id);
      expect(banner()).not.toBeNull();

      await selectCategory(WITHOUT_APPROVAL.id);
      expect(banner()).toBeNull();
    });
  });

  describe('confirmación de la carga (US2)', () => {
    it('anuncia el borrador cuando el servidor devuelve DRAFT', async () => {
      create.mockReturnValue(of(response('DRAFT')));
      const { submit } = await render();

      await submit(WITH_APPROVAL.id);

      expect(success).toHaveBeenCalledWith(
        'Documento cargado como borrador',
        '"Acta marzo" quedó como borrador. Envíelo a revisión cuando esté listo.',
      );
      expect(close).toHaveBeenCalledWith({ kind: 'uploaded', document: response('DRAFT') });
    });

    it.each([['NOT_REQUIRED' as const], [undefined]])(
      'conserva la confirmación actual con %s',
      async (status) => {
        create.mockReturnValue(of(response(status)));
        const { submit } = await render();

        await submit(WITHOUT_APPROVAL.id);

        expect(success).toHaveBeenCalledWith(
          'Documento cargado',
          '"Acta marzo" se subió correctamente.',
        );
        expect(close).toHaveBeenCalledWith({ kind: 'uploaded', document: response(status) });
      },
    );

    it('manda la respuesta del servidor, no el aviso del formulario', async () => {
      create.mockReturnValue(of(response('NOT_REQUIRED')));
      const { submit } = await render();

      await submit(WITH_APPROVAL.id);

      expect(success).toHaveBeenCalledWith('Documento cargado', expect.any(String));
    });

    it('no envía el estado del flujo', async () => {
      const { submit } = await render();

      await submit(WITH_APPROVAL.id);

      const fd = create.mock.calls[0][0] as FormData;
      expect(fd.has('workflowStatus')).toBe(false);
    });
  });
});
