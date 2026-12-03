import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { DocumentFormat } from '@core/models/document-format.model';
import {
  MAX_SUBMIT_NOTE_LENGTH,
  SubmitDocumentRequest,
  SubmitDocumentResponse,
} from '@core/models/submit-document.model';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { formatFileSize } from '@shared/utils/file-size';

/**
 * Datos mínimos del documento: la ficha y el listado tienen modelos distintos y cada uno construye
 * este objeto (HU-35, research R2).
 */
export interface SubmitForReviewDialogData {
  document: {
    id: number;
    title: string;
    fileFormat: DocumentFormat;
    fileSizeBytes: number;
    uploadedByName: string;
  };
}

/** `undefined` al cancelar. Con `conflict` la vista recarga para mostrar el estado real. */
export type SubmitForReviewDialogResult =
  | { kind: 'submitted'; response: SubmitDocumentResponse }
  | { kind: 'conflict' };

/** Confirmación del envío a revisión con una nota opcional para el revisor (HU-35). */
@Component({
  selector: 'app-submit-for-review-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, MatIconModule, AlertComponent, ButtonComponent],
  templateUrl: './submit-for-review-dialog.component.html',
  styleUrl: './submit-for-review-dialog.component.scss',
})
export class SubmitForReviewDialogComponent {
  protected readonly data = inject<SubmitForReviewDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<SubmitForReviewDialogComponent, SubmitForReviewDialogResult | undefined>>(
      MatDialogRef,
    );
  private readonly documentsService = inject(DocumentsService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly maxNoteLength = MAX_SUBMIT_NOTE_LENGTH;

  protected readonly note = signal('');
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly errorBlocksAction = signal(false);

  protected readonly noteLength = computed(() => this.note().length);
  protected readonly noteTooLong = computed(
    () => this.note().trim().length > MAX_SUBMIT_NOTE_LENGTH,
  );
  protected readonly actionDisabled = computed(
    () => this.loading() || this.errorBlocksAction() || this.noteTooLong(),
  );

  protected onNoteInput(value: string): void {
    this.note.set(value);
  }

  protected formatSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  protected confirm(): void {
    if (this.actionDisabled()) return;
    this.loading.set(true);
    this.errorMessage.set(null);
    this.dialogRef.disableClose = true;

    const { id, title } = this.data.document;
    const body = { note: this.note().trim() || null } satisfies SubmitDocumentRequest;

    this.documentsService
      .submitForReview(id, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.notifications.success(
            $localize`:@@documents.submit.toast.successTitle:Documento enviado a revisión`,
            $localize`:@@documents.submit.toast.successDescription:“${title}:title:” quedó en revisión.`,
          );
          this.dialogRef.close({ kind: 'submitted', response });
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.dialogRef.disableClose = false;
          this.handleError(err);
        },
      });
  }

  protected cancel(): void {
    this.dialogRef.close(undefined);
  }

  /** La nota no se limpia en ningún caso, para poder reintentar (FR-009). */
  private handleError(err: HttpErrorResponse): void {
    switch (err.status) {
      case HttpStatusCode.Conflict:
        this.notifications.error(
          $localize`:@@documents.submit.toast.conflictTitle:No se pudo enviar a revisión`,
          $localize`:@@documents.submit.toast.conflictDescription:El documento ya no está en borrador. La pantalla se actualizó con su estado actual.`,
        );
        this.dialogRef.close({ kind: 'conflict' });
        break;
      case HttpStatusCode.Forbidden:
        this.errorMessage.set(
          $localize`:@@documents.submit.error.forbidden:No tiene permisos para enviar este documento.`,
        );
        this.errorBlocksAction.set(true);
        break;
      case HttpStatusCode.NotFound:
        this.errorMessage.set(
          $localize`:@@documents.submit.error.notFound:El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla.`,
        );
        this.errorBlocksAction.set(true);
        break;
      case HttpStatusCode.Unauthorized:
        // Lo gestiona el interceptor (API-02).
        break;
      default:
        this.errorMessage.set(
          $localize`:@@documents.submit.error.generic:No fue posible enviar el documento a revisión. Intente nuevamente.`,
        );
        this.errorBlocksAction.set(false);
    }
  }
}
