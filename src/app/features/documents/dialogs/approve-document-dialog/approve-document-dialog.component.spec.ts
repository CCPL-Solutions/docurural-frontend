import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ApproveDocumentResponse } from '@core/models/approve-document.model';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import {
  ApproveDocumentDialogComponent,
  ApproveDocumentDialogData,
} from './approve-document-dialog.component';

const data: ApproveDocumentDialogData = {
  document: {
    id: 48,
    title: 'Acta 12',
    fileFormat: 'PDF',
    fileSizeBytes: 1200000,
    uploadedByName: 'Ana Pérez',
  },
};

const response: ApproveDocumentResponse = {
  id: 48,
  workflowStatus: 'APPROVED',
  cycleNumber: 1,
  approvedBy: 7,
  approvedAt: '2026-12-02T09:40:12',
  comment: 'Conforme',
  fileHash: 'abc123',
  fileHashNote: null,
  message: 'Documento aprobado',
};

const httpError = (status: number) => throwError(() => new HttpErrorResponse({ status }));

describe('ApproveDocumentDialogComponent (HU-37)', () => {
  let approve: ReturnType<typeof vi.fn>;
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
        { provide: DocumentsService, useValue: { approve } },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    const fixture = TestBed.createComponent(ApproveDocumentDialogComponent);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const textarea = host.querySelector<HTMLTextAreaElement>('#approve-comment')!;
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
    approve = vi.fn(() => of(response));
    notifications.success.mockReset();
    notifications.error.mockReset();
  });

  describe('confirmación y aprobación (US1)', () => {
    it('muestra el título, el aviso de bloqueo y la tarjeta del documento', async () => {
      const { host } = await render();

      expect(host.querySelector('.dialog__title')?.textContent).toContain('¿Aprobar el documento?');
      expect(host.querySelector('.dialog__message')?.textContent).toContain(
        'Al aprobar, el documento quedará bloqueado y no podrá modificarse.',
      );
      expect(
        host.querySelector('app-dialog-document-card .doc-card__title')?.textContent,
      ).toContain('Acta 12');
      expect(host.querySelector('label[for="approve-comment"]')?.textContent).toContain(
        'Comentario',
      );
    });

    it('el contador empieza en 0/1000 y el campo limita a 1000 caracteres', async () => {
      const { textarea, counter, type } = await render();

      expect(counter()).toBe('0/1000');
      expect(textarea.getAttribute('maxlength')).toBe('1000');

      await type('Conforme');
      expect(counter()).toBe('8/1000');
    });

    it('sin comentario envía null', async () => {
      const { confirm } = await render();

      await confirm();

      expect(approve).toHaveBeenCalledWith(48, { comment: null });
    });

    it('envía el comentario recortado', async () => {
      const { type, confirm } = await render();
      await type('  Conforme  ');

      await confirm();

      expect(approve).toHaveBeenCalledWith(48, { comment: 'Conforme' });
    });

    it('un comentario de solo espacios se envía como null', async () => {
      const { type, confirm } = await render();
      await type('   ');

      await confirm();

      expect(approve).toHaveBeenCalledWith(48, { comment: null });
    });

    it('acepta 1000 caracteres y bloquea 1001', async () => {
      const { confirmButton, type } = await render();

      await type('a'.repeat(1000));
      expect(confirmButton().disabled).toBe(false);

      // `maxlength` lo impide al teclear; se fuerza por si llega pegado sin el límite.
      await type('a'.repeat(1001));
      expect(confirmButton().disabled).toBe(true);
    });

    it('mientras aprueba bloquea los botones, el cierre y una segunda confirmación', async () => {
      const pending = new Subject<ApproveDocumentResponse>();
      approve = vi.fn((): Observable<ApproveDocumentResponse> => pending);
      const { fixture, confirmButton, cancelButton, confirm } = await render();

      await confirm();
      confirmButton().click();
      await fixture.whenStable();

      expect(approve).toHaveBeenCalledTimes(1);
      expect(confirmButton().disabled).toBe(true);
      expect(cancelButton().disabled).toBe(true);
      expect(dialogRef.disableClose).toBe(true);
    });

    it('al terminar avisa y cierra con el resultado del servidor', async () => {
      const { confirm } = await render();

      await confirm();

      expect(notifications.success).toHaveBeenCalledWith(
        'Documento aprobado',
        '“Acta 12” quedó aprobado.',
      );
      expect(close).toHaveBeenCalledWith({ kind: 'approved', response });
    });

    it('Cancelar cierra sin aprobar', async () => {
      const { cancelButton } = await render();

      cancelButton().click();

      expect(close).toHaveBeenCalledWith(undefined);
      expect(approve).not.toHaveBeenCalled();
    });
  });

  describe('errores (US3)', () => {
    it('409: avisa del conflicto y cierra para que la ficha recargue', async () => {
      approve = vi.fn(() => httpError(409));
      const { confirm } = await render();

      await confirm();

      expect(notifications.error).toHaveBeenCalledWith(
        'No se pudo aprobar el documento',
        'El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual.',
      );
      expect(close).toHaveBeenCalledWith({ kind: 'conflict' });
    });

    it('403: explica la falta de permisos y bloquea la acción', async () => {
      approve = vi.fn(() => httpError(403));
      const { confirm, confirmButton, alert } = await render();

      await confirm();

      expect(alert()).toContain('No tiene permisos para aprobar este documento.');
      expect(confirmButton().disabled).toBe(true);
      expect(close).not.toHaveBeenCalled();
      expect(dialogRef.disableClose).toBe(false);
    });

    it('404: informa que el documento ya no existe y bloquea la acción', async () => {
      approve = vi.fn(() => httpError(404));
      const { confirm, confirmButton, alert } = await render();

      await confirm();

      expect(alert()).toContain(
        'El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla.',
      );
      expect(confirmButton().disabled).toBe(true);
      expect(dialogRef.disableClose).toBe(false);
    });

    it.each([400, 500, 0])(
      '%i: mensaje genérico, conserva el comentario y permite reintentar',
      async (status) => {
        approve = vi.fn(() => httpError(status));
        const { confirm, confirmButton, alert, textarea, type } = await render();
        await type('Conforme con el acta');

        await confirm();

        expect(alert()).toContain('No fue posible aprobar el documento. Intente nuevamente.');
        expect(textarea.value).toBe('Conforme con el acta');
        expect(confirmButton().disabled).toBe(false);
        expect(dialogRef.disableClose).toBe(false);

        approve.mockReturnValue(of(response));
        await confirm();
        expect(approve).toHaveBeenCalledTimes(2);
        expect(close).toHaveBeenCalledWith({ kind: 'approved', response });
      },
    );

    it('401: no muestra mensaje propio (lo gestiona el interceptor)', async () => {
      approve = vi.fn(() => httpError(401));
      const { confirm, confirmButton, alert } = await render();

      await confirm();

      expect(alert()).toBeNull();
      expect(notifications.error).not.toHaveBeenCalled();
      expect(confirmButton().disabled).toBe(false);
      expect(dialogRef.disableClose).toBe(false);
    });
  });
});
