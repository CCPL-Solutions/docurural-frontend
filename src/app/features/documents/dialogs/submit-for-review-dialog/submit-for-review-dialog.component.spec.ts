import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable, Subject, of, throwError } from 'rxjs';
import { SubmitDocumentResponse } from '@core/models/submit-document.model';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import {
  SubmitForReviewDialogComponent,
  SubmitForReviewDialogData,
} from './submit-for-review-dialog.component';

const data: SubmitForReviewDialogData = {
  document: {
    id: 5,
    title: 'Acta 12',
    fileFormat: 'PDF',
    fileSizeBytes: 1200000,
    uploadedByName: 'Ana Pérez',
  },
};

const response: SubmitDocumentResponse = {
  id: 5,
  workflowStatus: 'IN_REVIEW',
  cycleNumber: 1,
  submittedAt: '2026-11-29T10:15:30',
  message: 'Documento enviado a revisión',
};

const httpError = (status: number) => throwError(() => new HttpErrorResponse({ status }));

describe('SubmitForReviewDialogComponent (HU-35)', () => {
  let submitForReview: ReturnType<typeof vi.fn>;
  let close: ReturnType<typeof vi.fn>;
  let dialogRef: { close: ReturnType<typeof vi.fn>; disableClose: boolean };
  const notifications = { success: vi.fn(), error: vi.fn() };

  async function render() {
    close = vi.fn();
    dialogRef = { close, disableClose: false };
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: DocumentsService, useValue: { submitForReview } },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    const fixture = TestBed.createComponent(SubmitForReviewDialogComponent);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const textarea = host.querySelector<HTMLTextAreaElement>('#submit-review-note')!;
    const buttons = () => host.querySelectorAll<HTMLButtonElement>('.dialog__actions button');
    const cancelButton = () => buttons()[0];
    const confirmButton = () => buttons()[1];
    const counter = () => host.querySelector('.field__counter')?.textContent?.trim();
    const alert = () => host.querySelector('app-alert')?.textContent?.trim() ?? null;
    const type = async (text: string) => {
      textarea.value = text;
      textarea.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const confirm = async () => {
      confirmButton().click();
      await fixture.whenStable();
    };
    return { fixture, host, textarea, cancelButton, confirmButton, counter, alert, type, confirm };
  }

  beforeEach(() => {
    submitForReview = vi.fn(() => of(response));
    notifications.success.mockReset();
    notifications.error.mockReset();
  });

  describe('confirmación y envío (US1)', () => {
    it('muestra el título del documento en el mensaje y en la tarjeta', async () => {
      const { host } = await render();

      expect(host.querySelector('.dialog__title')?.textContent).toContain('¿Enviar a revisión?');
      expect(host.querySelector('.dialog__message')?.textContent).toContain(
        '¿Enviar el documento ‘Acta 12’ a revisión? Mientras esté en revisión no podrá modificarlo.',
      );
      expect(host.querySelector('.dialog__doc-title')?.textContent).toContain('Acta 12');
      expect(host.querySelector('.dialog__doc-meta')?.textContent).toContain(
        'subido por Ana Pérez',
      );
    });

    it('el contador empieza en 0/500 y el campo limita a 500 caracteres', async () => {
      const { textarea, counter, type } = await render();

      expect(counter()).toBe('0/500');
      expect(textarea.getAttribute('maxlength')).toBe('500');

      await type('Revisar');
      expect(counter()).toBe('7/500');
    });

    it('envía la nota recortada', async () => {
      const { type, confirm } = await render();
      await type('  Revisar  ');

      await confirm();

      expect(submitForReview).toHaveBeenCalledWith(5, { note: 'Revisar' });
    });

    it('envía una nota vacía o de solo espacios como null', async () => {
      const { type, confirm } = await render();
      await type('   ');

      await confirm();

      expect(submitForReview).toHaveBeenCalledWith(5, { note: null });
    });

    it('no permite confirmar con una nota de más de 500 caracteres', async () => {
      const { confirmButton, type } = await render();
      // `maxlength` lo impide al teclear; se fuerza por si llega pegada sin el límite.
      await type('a'.repeat(501));

      expect(confirmButton().disabled).toBe(true);
    });

    it('mientras envía bloquea el botón, el cierre y una segunda confirmación', async () => {
      const pending = new Subject<SubmitDocumentResponse>();
      submitForReview = vi.fn((): Observable<SubmitDocumentResponse> => pending);
      const { fixture, confirmButton, confirm } = await render();

      await confirm();
      confirmButton().click();
      await fixture.whenStable();

      expect(submitForReview).toHaveBeenCalledTimes(1);
      expect(confirmButton().disabled).toBe(true);
      expect(dialogRef.disableClose).toBe(true);
    });

    it('al terminar avisa y cierra con el resultado del servidor', async () => {
      const { confirm } = await render();

      await confirm();

      expect(notifications.success).toHaveBeenCalledWith(
        'Documento enviado a revisión',
        '“Acta 12” quedó en revisión.',
      );
      expect(close).toHaveBeenCalledWith({ kind: 'submitted', response });
    });

    it('Cancelar cierra sin enviar', async () => {
      const { cancelButton } = await render();

      cancelButton().click();

      expect(close).toHaveBeenCalledWith(undefined);
      expect(submitForReview).not.toHaveBeenCalled();
    });
  });

  describe('errores (US4)', () => {
    it('409: avisa del conflicto y cierra para que la vista recargue', async () => {
      submitForReview = vi.fn(() => httpError(409));
      const { confirm } = await render();

      await confirm();

      expect(notifications.error).toHaveBeenCalledWith(
        'No se pudo enviar a revisión',
        'El documento ya no está en borrador. La pantalla se actualizó con su estado actual.',
      );
      expect(close).toHaveBeenCalledWith({ kind: 'conflict' });
    });

    it('403: explica la falta de permisos y bloquea la acción', async () => {
      submitForReview = vi.fn(() => httpError(403));
      const { confirm, confirmButton, alert } = await render();

      await confirm();

      expect(alert()).toContain('No tiene permisos para enviar este documento.');
      expect(confirmButton().disabled).toBe(true);
      expect(close).not.toHaveBeenCalled();
      expect(dialogRef.disableClose).toBe(false);
    });

    it('404: informa que el documento ya no existe y bloquea la acción', async () => {
      submitForReview = vi.fn(() => httpError(404));
      const { confirm, confirmButton, alert } = await render();

      await confirm();

      expect(alert()).toContain(
        'El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla.',
      );
      expect(confirmButton().disabled).toBe(true);
    });

    it.each([500, 0])('%i: mensaje genérico, conserva la nota y permite reintentar', async (s) => {
      submitForReview = vi.fn(() => httpError(s));
      const { confirm, confirmButton, alert, textarea, type } = await render();
      await type('Revisar la página 2');

      await confirm();

      expect(alert()).toContain(
        'No fue posible enviar el documento a revisión. Intente nuevamente.',
      );
      expect(textarea.value).toBe('Revisar la página 2');
      expect(confirmButton().disabled).toBe(false);
      expect(dialogRef.disableClose).toBe(false);

      submitForReview.mockReturnValue(of(response));
      await confirm();
      expect(submitForReview).toHaveBeenCalledTimes(2);
      expect(close).toHaveBeenCalledWith({ kind: 'submitted', response });
    });

    it('401: no muestra mensaje propio (lo gestiona el interceptor)', async () => {
      submitForReview = vi.fn(() => httpError(401));
      const { confirm, alert } = await render();

      await confirm();

      expect(alert()).toBeNull();
      expect(notifications.error).not.toHaveBeenCalled();
    });
  });
});
