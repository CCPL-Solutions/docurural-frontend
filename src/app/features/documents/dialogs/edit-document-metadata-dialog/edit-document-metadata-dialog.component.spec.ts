import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { Category } from '@core/models/category.model';
import { DocumentDetailResponse } from '@core/models/document-detail.model';
import { UpdateDocumentMetadataResponse } from '@core/models/update-document.model';
import { WorkflowStatus } from '@core/models/workflow-status.model';
import { AuthService } from '@core/services/auth.service';
import { CategoriesService } from '@core/services/categories.service';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import { EditDocumentMetadataDialogComponent } from './edit-document-metadata-dialog.component';

const category: Category = {
  id: 1,
  name: 'Actas',
  description: null,
  status: 'ACTIVE',
  documentCount: 3,
  createdAt: '2026-01-01T00:00:00Z',
  createdBy: 'Ana Pérez',
  defaultSensitivityLevel: 'INTERNAL',
  requiresApproval: true,
};

const detail = (workflowStatus: WorkflowStatus): DocumentDetailResponse => ({
  id: 48,
  title: 'Acta Consejo Directivo Marzo 2026',
  description: null,
  category: { id: 1, name: 'Actas' },
  responsibleArea: 'Rectoría',
  documentDate: '2026-03-15',
  fileFormat: 'PDF',
  fileSizeBytes: 1024,
  originalFileName: 'acta.pdf',
  uploadedBy: { id: 2, fullName: 'Luis Rojas' },
  createdAt: '2026-03-16T10:00:00Z',
  sensitivityLevel: 'INTERNAL',
  workflowStatus,
});

const response: UpdateDocumentMetadataResponse = {
  id: 48,
  title: 'Acta Consejo Directivo Marzo 2026 - Revisada',
  category: 'Actas',
  responsibleArea: 'Rectoría',
  documentDate: '2026-03-15',
  description: null,
  message: 'Documento actualizado exitosamente',
  sensitivityLevel: 'INTERNAL',
};

const httpError = (status: number, error: unknown = null) =>
  throwError(() => new HttpErrorResponse({ status, error }));

const fieldErrorBody = (field: string, message: string) => ({
  status: 400,
  error: 'Bad Request',
  message: 'Errores de validación',
  fieldErrors: { [field]: message },
});

const WARNING =
  'Este documento está aprobado. El cambio quedará registrado en su historial con el motivo.';
const REQUIRED = 'Debe indicar el motivo del cambio.';
const MIN_LENGTH = 'El motivo del cambio debe tener al menos 10 caracteres.';
const VALID = 'Se corrige el título digitado mal.';

describe('EditDocumentMetadataDialogComponent', () => {
  let update: ReturnType<typeof vi.fn>;
  let close: ReturnType<typeof vi.fn>;
  const notifications = { success: vi.fn(), error: vi.fn() };

  beforeEach(() => {
    update = vi.fn(() => of(response));
    notifications.success.mockReset();
    notifications.error.mockReset();
  });

  async function render(workflowStatus: WorkflowStatus) {
    close = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideNativeDateAdapter(),
        { provide: MAT_DIALOG_DATA, useValue: { document: detail(workflowStatus) } },
        { provide: MatDialogRef, useValue: { close, disableClose: false } },
        {
          provide: CategoriesService,
          useValue: {
            list: () =>
              of({
                totalCategories: 1,
                activeCategories: 1,
                inactiveCategories: 0,
                categories: [category],
              }),
          },
        },
        { provide: DocumentsService, useValue: { update } },
        { provide: NotificationService, useValue: notifications },
        {
          provide: AuthService,
          useValue: { currentUser: () => ({ id: 1, fullName: 'Ana Pérez', role: 'ADMIN' }) },
        },
      ],
    });
    const fixture = TestBed.createComponent(EditDocumentMetadataDialogComponent);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const reason = () => host.querySelector<HTMLTextAreaElement>('#edit-changeReason');
    const title = host.querySelector<HTMLInputElement>('#edit-title')!;
    // Texto de cada aviso, sin el nombre del icono y con los espacios normalizados.
    const alerts = () =>
      Array.from(host.querySelectorAll('app-alert .alert__content')).map((a) =>
        (a.textContent ?? '').replace(/\s+/g, ' ').trim(),
      );
    // Mensaje de error bajo el motivo, sin el nombre del icono que lo precede.
    const reasonError = () => {
      const el = host.querySelector('#edit-changeReason-error');
      if (!el) return null;
      const icon = el.querySelector('mat-icon')?.textContent ?? '';
      return (el.textContent ?? '').replace(icon, '').trim();
    };
    const counter = () =>
      reason()?.closest('.field')?.querySelector('.field__counter')?.textContent?.trim();
    const typeInto = async (el: HTMLInputElement | HTMLTextAreaElement, text: string) => {
      el.value = text;
      el.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const blur = async (el: HTMLElement) => {
      el.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
    };
    const save = async () => {
      host.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      await fixture.whenStable();
    };
    return { fixture, host, reason, title, alerts, reasonError, counter, typeInto, blur, save };
  }

  describe('Borrador y Sin flujo (US3-9)', () => {
    it.each(['NOT_REQUIRED', 'DRAFT'] as const)(
      'en %s no pide motivo y guarda como siempre',
      async (status) => {
        const { reason, alerts, title, typeInto, save } = await render(status);

        expect(reason()).toBeNull();
        expect(alerts()).not.toContain(WARNING);

        await typeInto(title, 'Acta Consejo Directivo Marzo 2026 - Revisada');
        await save();

        expect(update).toHaveBeenCalledTimes(1);
        expect(update.mock.calls[0][1]).not.toHaveProperty('changeReason');
        expect(update.mock.calls[0][1].title).toBe('Acta Consejo Directivo Marzo 2026 - Revisada');
        expect(notifications.success).toHaveBeenCalled();
        expect(close).toHaveBeenCalledWith({ kind: 'updated', document: response });
      },
    );
  });

  describe('Aprobado: motivo del cambio (US3)', () => {
    it('muestra la advertencia y el campo, sin errores al abrir', async () => {
      const { reason, alerts, reasonError, counter, host } = await render('APPROVED');

      expect(alerts()).toContain(WARNING);
      expect(reason()).not.toBeNull();
      expect(reason()?.getAttribute('maxlength')).toBe('500');
      expect(reason()?.getAttribute('aria-required')).toBe('true');
      expect(host.querySelector('label[for="edit-changeReason"]')?.textContent).toContain(
        'Motivo del cambio',
      );
      expect(counter()).toBe('0/500');
      expect(reasonError()).toBeNull();
    });

    it('el motivo va al final del formulario, después de la descripción', async () => {
      const { host } = await render('APPROVED');
      const ids = Array.from(host.querySelectorAll('.dialog-fields textarea')).map((t) => t.id);
      expect(ids).toEqual(['edit-description', 'edit-changeReason']);
    });

    it('vacío: avisa al salir del campo y no envía al guardar', async () => {
      const { reason, reasonError, blur, save } = await render('APPROVED');

      await blur(reason()!);
      expect(reasonError()).toBe(REQUIRED);

      await save();
      expect(update).not.toHaveBeenCalled();
    });

    it('solo espacios cuenta como vacío', async () => {
      const { reason, reasonError, typeInto, save } = await render('APPROVED');

      await typeInto(reason()!, '     ');
      await save();

      expect(reasonError()).toBe(REQUIRED);
      expect(update).not.toHaveBeenCalled();
    });

    it('9 caracteres sin los espacios externos: mensaje de mínimo', async () => {
      const { reason, reasonError, typeInto, save } = await render('APPROVED');

      await typeInto(reason()!, '  123456789   ');
      await save();

      expect(reasonError()).toBe(MIN_LENGTH);
      expect(update).not.toHaveBeenCalled();
    });

    it('el mensaje desaparece al corregir el texto', async () => {
      const { reason, reasonError, typeInto, blur } = await render('APPROVED');

      await typeInto(reason()!, 'corto');
      await blur(reason()!);
      expect(reasonError()).toBe(MIN_LENGTH);

      await typeInto(reason()!, VALID);
      expect(reasonError()).toBeNull();
    });

    it('10 caracteres: envía el motivo recortado y el contador lo refleja', async () => {
      const { reason, counter, typeInto, save } = await render('APPROVED');

      await typeInto(reason()!, '  1234567890 ');
      expect(counter()).toBe('13/500');
      await save();

      expect(update).toHaveBeenCalledTimes(1);
      expect(update.mock.calls[0][1].changeReason).toBe('1234567890');
      expect(close).toHaveBeenCalledWith({ kind: 'updated', document: response });
    });

    it('un 400 del servidor en el motivo se muestra bajo el campo y la ventana sigue abierta', async () => {
      update = vi.fn(() =>
        httpError(400, fieldErrorBody('changeReason', 'Debe indicar el motivo del cambio')),
      );
      const { reason, reasonError, typeInto, save } = await render('APPROVED');

      await typeInto(reason()!, VALID);
      await save();

      expect(reasonError()).toBe('Debe indicar el motivo del cambio');
      expect(reason()?.value).toBe(VALID);
      expect(close).not.toHaveBeenCalled();
    });
  });

  describe('conflictos por estado (US4)', () => {
    it.each(['NOT_REQUIRED', 'DRAFT', 'APPROVED'] as const)(
      '409 en %s: avisa, cierra con conflicto y no muestra el mensaje del servidor',
      async (status) => {
        update = vi.fn(() =>
          httpError(409, { message: 'El documento está en revisión y no puede modificarse' }),
        );
        const { reason, typeInto, save, alerts } = await render(status);
        if (reason()) await typeInto(reason()!, VALID);

        await save();

        expect(notifications.error).toHaveBeenCalledWith(
          'No se pudieron guardar los cambios',
          'El documento cambió de estado y ya no puede modificarse. La pantalla se actualizó con su estado actual.',
        );
        expect(close).toHaveBeenCalledWith({ kind: 'conflict' });
        expect(alerts().join(' ')).not.toContain('en revisión');
      },
    );

    it('400 en el motivo sin haberlo pedido: el documento se aprobó con la ventana abierta', async () => {
      update = vi.fn(() =>
        httpError(400, fieldErrorBody('changeReason', 'Debe indicar el motivo del cambio')),
      );
      const { save } = await render('DRAFT');

      await save();

      expect(notifications.error).toHaveBeenCalledTimes(1);
      expect(close).toHaveBeenCalledWith({ kind: 'conflict' });
    });

    it('400 de otro campo se muestra en el formulario, sin cerrar', async () => {
      update = vi.fn(() => httpError(400, fieldErrorBody('title', 'El título es obligatorio')));
      const { host, save } = await render('DRAFT');

      await save();

      expect(host.querySelector('#edit-title-error')?.textContent).toContain(
        'El título es obligatorio',
      );
      expect(close).not.toHaveBeenCalled();
      expect(notifications.error).not.toHaveBeenCalled();
    });
  });

  describe('otros errores (sin cambios)', () => {
    it('403 muestra el aviso de permisos en la ventana', async () => {
      update = vi.fn(() => httpError(403));
      const { alerts, save } = await render('DRAFT');

      await save();

      expect(alerts()).toContain('No tiene permisos para editar este documento.');
      expect(close).not.toHaveBeenCalled();
    });

    it('404 avisa que el documento ya no existe', async () => {
      update = vi.fn(() => httpError(404));
      const { alerts, save } = await render('DRAFT');

      await save();

      expect(alerts().join(' ')).toContain('El documento ya no existe o fue eliminado.');
      expect(close).not.toHaveBeenCalled();
    });
  });
});
