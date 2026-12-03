import { HttpEvent, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { Observable, of } from 'rxjs';
import { Category } from '@core/models/category.model';
import {
  BatchUploadDocumentResponse,
  BatchUploadItemResult,
} from '@core/models/upload-document.model';
import { WorkflowStatus } from '@core/models/workflow-status.model';
import { AuthService } from '@core/services/auth.service';
import { CategoriesService } from '@core/services/categories.service';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import { UploadDocumentsBatchDialogComponent } from './upload-documents-batch-dialog.component';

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

describe('UploadDocumentsBatchDialogComponent', () => {
  let createBatch: ReturnType<typeof vi.fn>;
  let success: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    createBatch = vi.fn();
    success = vi.fn();
  });

  async function render() {
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialogRef, useValue: { close: vi.fn(), disableClose: false } },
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
        { provide: DocumentsService, useValue: { createBatch } },
        { provide: NotificationService, useValue: { success } },
        {
          provide: AuthService,
          useValue: { currentUser: () => ({ id: 3, fullName: 'Eva', role: 'EDITOR' }) },
        },
      ],
    });
    const fixture = TestBed.createComponent(UploadDocumentsBatchDialogComponent);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance;
    const form = component['form'];

    const selectCategory = async (id: number | null) => {
      form.controls.categoryId.setValue(id);
      await fixture.whenStable();
    };
    const banner = () => host.querySelector('app-approval-required-banner');

    /** Añade un archivo por resultado, envía el lote y aplica la respuesta simulada. */
    const upload = async (body: BatchUploadDocumentResponse) => {
      createBatch.mockReturnValue(
        of(new HttpResponse({ body })) as Observable<HttpEvent<BatchUploadDocumentResponse>>,
      );
      component['onFilesSelected'](
        body.results.map((r) => new File(['%PDF'], r.fileName, { type: 'application/pdf' })),
      );
      form.patchValue({ categoryId: WITH_APPROVAL.id, responsibleArea: 'Rectoría' });
      await fixture.whenStable();
      component['onSubmit']();
      await fixture.whenStable();
    };
    const rowStatuses = () =>
      Array.from(host.querySelectorAll('.file-row__status')).map((el) => {
        // Solo el texto del estado, sin el nombre del icono.
        const clone = el.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
        return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
      });
    const summaryText = () =>
      (host.querySelector('.summary-card__text')?.textContent ?? '').replace(/\s+/g, ' ').trim();

    return { selectCategory, banner, upload, rowStatuses, summaryText };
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

  describe('resultado del lote (US3)', () => {
    const ok = (fileName: string, workflowStatus?: WorkflowStatus) => ({
      fileName,
      success: true,
      documentId: 1,
      errorMessage: null,
      ...(workflowStatus ? { workflowStatus } : {}),
    });
    const failed = (fileName: string) => ({
      fileName,
      success: false,
      documentId: null,
      errorMessage: 'Formato de archivo no permitido',
      workflowStatus: null,
    });
    const batch = (...results: BatchUploadItemResult[]): BatchUploadDocumentResponse => ({
      totalReceived: results.length,
      totalSuccessful: results.filter((r) => r.success).length,
      totalFailed: results.filter((r) => !r.success).length,
      results,
    });

    it('todos en borrador: filas, resumen y toast lo indican', async () => {
      const { upload, rowStatuses, summaryText } = await render();

      await upload(batch(ok('a.pdf', 'DRAFT'), ok('b.pdf', 'DRAFT')));

      expect(rowStatuses()).toEqual(['Borrador', 'Borrador']);
      expect(summaryText()).toBe('2 de 2 archivos cargados como borrador.');
      expect(success).toHaveBeenCalledWith(
        'Carga finalizada',
        '2 de 2 archivos cargados como borrador.',
      );
    });

    it('un solo archivo en borrador: resumen y toast en singular', async () => {
      const { upload, summaryText } = await render();

      await upload(batch(ok('a.pdf', 'DRAFT')));

      expect(summaryText()).toBe('1 de 1 archivo cargado como borrador.');
      expect(success).toHaveBeenCalledWith(
        'Carga finalizada',
        '1 de 1 archivo cargado como borrador.',
      );
    });

    it('borrador con un fallido: la fila fallida conserva su error', async () => {
      const { upload, rowStatuses, summaryText } = await render();

      await upload(batch(ok('a.pdf', 'DRAFT'), failed('b.pdf')));

      expect(rowStatuses()).toEqual(['Borrador', 'Error']);
      expect(summaryText()).toBe('1 de 2 archivos cargados como borrador. 1 falló.');
    });

    it('sin flujo: filas, resumen y toast actuales', async () => {
      const { upload, rowStatuses, summaryText } = await render();

      await upload(batch(ok('a.pdf', 'NOT_REQUIRED'), ok('b.pdf', 'NOT_REQUIRED')));

      expect(rowStatuses()).toEqual(['Cargado', 'Cargado']);
      expect(summaryText()).toBe('2 de 2 archivos cargados correctamente.');
      expect(success).toHaveBeenCalledWith(
        'Carga finalizada',
        '2 de 2 archivos cargados correctamente.',
      );
    });

    it('mixto: cada fila con su estado y textos actuales', async () => {
      const { upload, rowStatuses, summaryText } = await render();

      await upload(batch(ok('a.pdf', 'DRAFT'), ok('b.pdf', 'NOT_REQUIRED')));

      expect(rowStatuses()).toEqual(['Borrador', 'Cargado']);
      expect(summaryText()).toBe('2 de 2 archivos cargados correctamente.');
    });

    it('sin estado en la respuesta (servidor anterior): textos actuales', async () => {
      const { upload, rowStatuses, summaryText } = await render();

      await upload(batch(ok('a.pdf')));

      expect(rowStatuses()).toEqual(['Cargado']);
      expect(summaryText()).toBe('1 de 1 archivos cargados correctamente.');
    });
  });
});
