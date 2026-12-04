import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ReturnDocumentResponse } from '@core/models/return-document.model';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import {
  ReturnDocumentDialogComponent,
  ReturnDocumentDialogData,
} from './return-document-dialog.component';

const data: ReturnDocumentDialogData = {
  document: {
    id: 48,
    title: 'Acta 12',
    fileFormat: 'PDF',
    fileSizeBytes: 1200000,
    uploadedByName: 'Ana Pérez',
  },
};

const VALID = 'Falta la firma del rector.';

const response: ReturnDocumentResponse = {
  id: 48,
  workflowStatus: 'DRAFT',
  cycleNumber: 1,
  returnedBy: 7,
  returnedAt: '2026-12-03T10:15:42',
  comment: VALID,
  message: 'Documento devuelto al autor con sus observaciones',
};

const httpError = (status: number, error: unknown = null) =>
  throwError(() => new HttpErrorResponse({ status, error }));

const REQUIRED = 'Debe indicar el motivo de la devolución.';
const MIN_LENGTH = 'Las observaciones deben tener al menos 10 caracteres.';

describe('ReturnDocumentDialogComponent (HU-38)', () => {
  let returnDocument: ReturnType<typeof vi.fn>;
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
        { provide: DocumentsService, useValue: { returnDocument } },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    const fixture = TestBed.createComponent(ReturnDocumentDialogComponent);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const textarea = host.querySelector<HTMLTextAreaElement>('#return-comment')!;
    const buttons = () => host.querySelectorAll<HTMLButtonElement>('.dialog__actions button');
    const cancelButton = () => buttons()[0];
    const confirmButton = () => buttons()[1];
    const counter = () => host.querySelector('.field__counter')?.textContent?.trim();
    const alert = () => host.querySelector('app-alert')?.textContent?.trim() ?? null;
    // Sin el nombre del icono (`error`) que precede al mensaje.
    const fieldError = () => {
      const el = host.querySelector('.field__error');
      if (!el) return null;
      const icon = el.querySelector('mat-icon')?.textContent ?? '';
      return (el.textContent ?? '').replace(icon, '').trim();
    };
    const hint = () => host.querySelector('.field__hint')?.textContent?.trim() ?? null;
    const type = async (text: string) => {
      textarea.value = text;
      textarea.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const blur = async () => {
      textarea.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
    };
    const confirm = async () => {
      confirmButton().click();
      await fixture.whenStable();
    };
    return {
      fixture,
      host,
      textarea,
      cancelButton,
      confirmButton,
      counter,
      alert,
      fieldError,
      hint,
      type,
      blur,
      confirm,
    };
  }

  beforeEach(() => {
    returnDocument = vi.fn(() => of(response));
    notifications.success.mockReset();
    notifications.error.mockReset();
  });

  describe('devolución (US1)', () => {
    it('muestra el título, el mensaje, la tarjeta y el campo obligatorio', async () => {
      const { host, counter, hint } = await render();

      expect(host.querySelector('.dialog__title')?.textContent).toContain(
        '¿Devolver el documento?',
      );
      expect(host.querySelector('.dialog__message')?.textContent).toContain(
        'El documento volverá a borrador para que su autor lo corrija y lo envíe de nuevo.',
      );
      expect(
        host.querySelector('app-dialog-document-card .doc-card__title')?.textContent,
      ).toContain('Acta 12');
      expect(host.querySelector('label[for="return-comment"]')?.textContent).toContain(
        'Observaciones',
      );
      expect(counter()).toBe('0/1000');
      expect(hint()).toBe('Indique qué debe corregir el autor (mínimo 10 caracteres).');
    });

    it('envía las observaciones recortadas', async () => {
      const { type, confirm } = await render();
      await type(`  ${VALID}  `);

      await confirm();

      expect(returnDocument).toHaveBeenCalledWith(48, { comment: VALID });
    });

    it('mientras devuelve bloquea los botones, el campo, el cierre y una segunda confirmación', async () => {
      const pending = new Subject<ReturnDocumentResponse>();
      returnDocument = vi.fn((): Observable<ReturnDocumentResponse> => pending);
      const { fixture, textarea, confirmButton, cancelButton, type, confirm } = await render();
      await type(VALID);

      await confirm();
      confirmButton().click();
      await fixture.whenStable();

      expect(returnDocument).toHaveBeenCalledTimes(1);
      expect(confirmButton().disabled).toBe(true);
      expect(cancelButton().disabled).toBe(true);
      expect(textarea.disabled).toBe(true);
      expect(dialogRef.disableClose).toBe(true);
    });

    it('al terminar avisa y cierra con el resultado del servidor', async () => {
      const { type, confirm } = await render();
      await type(VALID);

      await confirm();

      expect(notifications.success).toHaveBeenCalledWith(
        'Documento devuelto al autor con sus observaciones',
        '“Acta 12” volvió a borrador.',
      );
      expect(close).toHaveBeenCalledWith({ kind: 'returned', response });
    });

    it('Cancelar cierra sin devolver', async () => {
      const { cancelButton } = await render();

      cancelButton().click();

      expect(close).toHaveBeenCalledWith(undefined);
      expect(returnDocument).not.toHaveBeenCalled();
    });
  });

  describe('observaciones obligatorias (US2)', () => {
    it('al abrir no muestra errores', async () => {
      const { fieldError, textarea } = await render();

      expect(fieldError()).toBeNull();
      expect(textarea.getAttribute('aria-invalid')).toBeNull();
      expect(textarea.getAttribute('aria-required')).toBe('true');
      expect(textarea.getAttribute('maxlength')).toBe('1000');
    });

    it('al salir del campo vacío pide el motivo', async () => {
      const { fieldError, textarea, blur } = await render();

      await blur();

      expect(fieldError()).toBe(REQUIRED);
      expect(textarea.getAttribute('aria-invalid')).toBe('true');
    });

    it('confirmar con solo espacios pide el motivo y no envía nada', async () => {
      const { fieldError, confirmButton, type, confirm } = await render();
      await type('     ');

      await confirm();

      expect(fieldError()).toBe(REQUIRED);
      expect(returnDocument).not.toHaveBeenCalled();
      expect(confirmButton().disabled).toBe(false);
    });

    it.each(['Revisar', '  123456789  '])(
      'confirmar con menos de 10 caracteres (%j) indica el mínimo y no envía nada',
      async (text) => {
        const { fieldError, type, confirm } = await render();
        await type(text);

        await confirm();

        expect(fieldError()).toBe(MIN_LENGTH);
        expect(returnDocument).not.toHaveBeenCalled();
      },
    );

    it('el mensaje desaparece al corregir el texto', async () => {
      const { fieldError, type, confirm, hint } = await render();
      await type('Revisar');
      await confirm();
      expect(fieldError()).toBe(MIN_LENGTH);

      await type('1234567890');

      expect(fieldError()).toBeNull();
      expect(hint()).not.toBeNull();
    });

    it.each([10, 1000])('acepta exactamente %i caracteres', async (length) => {
      const { type, confirm, counter } = await render();
      await type('a'.repeat(length));

      await confirm();

      expect(counter()).toBe(`${length}/1000`);
      expect(returnDocument).toHaveBeenCalledWith(48, { comment: 'a'.repeat(length) });
    });

    it('400 con errores de campo: los muestra bajo el campo y conserva el texto', async () => {
      const serverMessage = 'Las observaciones deben tener al menos 10 caracteres';
      returnDocument = vi.fn(() =>
        httpError(400, { status: 400, message: 'Error', fieldErrors: { comment: serverMessage } }),
      );
      const { fieldError, alert, textarea, type, confirm } = await render();
      await type(VALID);

      await confirm();

      expect(fieldError()).toBe(serverMessage);
      expect(alert()).toBeNull();
      expect(textarea.value).toBe(VALID);
      expect(close).not.toHaveBeenCalled();
    });
  });

  describe('errores (US4)', () => {
    it('409: avisa del conflicto y cierra para que la ficha recargue', async () => {
      returnDocument = vi.fn(() => httpError(409));
      const { type, confirm } = await render();
      await type(VALID);

      await confirm();

      expect(notifications.error).toHaveBeenCalledWith(
        'No se pudo devolver el documento',
        'El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual.',
      );
      expect(close).toHaveBeenCalledWith({ kind: 'conflict' });
    });

    it('403: explica la falta de permisos y bloquea la acción', async () => {
      returnDocument = vi.fn(() => httpError(403));
      const { type, confirm, confirmButton, alert } = await render();
      await type(VALID);

      await confirm();

      expect(alert()).toContain('No tiene permisos para devolver este documento.');
      expect(confirmButton().disabled).toBe(true);
      expect(close).not.toHaveBeenCalled();
      expect(dialogRef.disableClose).toBe(false);
    });

    it('404: informa que el documento ya no existe y bloquea la acción', async () => {
      returnDocument = vi.fn(() => httpError(404));
      const { type, confirm, confirmButton, alert } = await render();
      await type(VALID);

      await confirm();

      expect(alert()).toContain(
        'El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla.',
      );
      expect(confirmButton().disabled).toBe(true);
      expect(dialogRef.disableClose).toBe(false);
    });

    it.each([400, 500, 0])(
      '%i sin errores de campo: mensaje genérico, conserva el texto y permite reintentar',
      async (status) => {
        returnDocument = vi.fn(() => httpError(status));
        const { confirm, confirmButton, alert, textarea, type } = await render();
        await type(VALID);

        await confirm();

        expect(alert()).toContain('No fue posible devolver el documento. Intente nuevamente.');
        expect(textarea.value).toBe(VALID);
        expect(textarea.disabled).toBe(false);
        expect(confirmButton().disabled).toBe(false);
        expect(dialogRef.disableClose).toBe(false);

        returnDocument.mockReturnValue(of(response));
        await confirm();
        expect(returnDocument).toHaveBeenCalledTimes(2);
        expect(close).toHaveBeenCalledWith({ kind: 'returned', response });
      },
    );

    it('401: no muestra mensaje propio (lo gestiona el interceptor)', async () => {
      returnDocument = vi.fn(() => httpError(401));
      const { type, confirm, confirmButton, alert } = await render();
      await type(VALID);

      await confirm();

      expect(alert()).toBeNull();
      expect(notifications.error).not.toHaveBeenCalled();
      expect(confirmButton().disabled).toBe(false);
      expect(dialogRef.disableClose).toBe(false);
    });
  });
});
