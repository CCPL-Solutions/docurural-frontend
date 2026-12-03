import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import {
  MAX_RETURN_COMMENT_LENGTH,
  MIN_RETURN_COMMENT_LENGTH,
  ReturnDocumentRequest,
  ReturnDocumentResponse,
} from '@core/models/return-document.model';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { applyFieldErrors } from '@shared/forms/apply-field-errors';
import { FieldErrorComponent } from '@shared/forms/field-error.component';
import { trimmedMinLength, trimmedRequired } from '@shared/forms/validators';
import {
  DialogDocumentCardComponent,
  DialogDocumentSummary,
} from '../dialog-document-card/dialog-document-card.component';
import { RETURN_DOCUMENT_MESSAGES } from '../return-document.messages';

export interface ReturnDocumentDialogData {
  document: DialogDocumentSummary;
}

/** `undefined` al cancelar. Con `conflict` la ficha recarga para mostrar el estado real. */
export type ReturnDocumentDialogResult =
  | { kind: 'returned'; response: ReturnDocumentResponse }
  | { kind: 'conflict' };

/**
 * Devolución de un documento En revisión con observaciones obligatorias (HU-38). Los errores de
 * las observaciones se muestran al salir del campo o al confirmar; la invalidez no deshabilita el
 * botón (research R4).
 */
@Component({
  selector: 'app-return-document-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatIconModule,
    AlertComponent,
    ButtonComponent,
    FieldErrorComponent,
    DialogDocumentCardComponent,
  ],
  templateUrl: './return-document-dialog.component.html',
  styleUrl: './return-document-dialog.component.scss',
})
export class ReturnDocumentDialogComponent {
  protected readonly data = inject<ReturnDocumentDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<ReturnDocumentDialogComponent, ReturnDocumentDialogResult | undefined>>(
      MatDialogRef,
    );
  private readonly documentsService = inject(DocumentsService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly messages = RETURN_DOCUMENT_MESSAGES;
  protected readonly maxCommentLength = MAX_RETURN_COMMENT_LENGTH;

  protected readonly form = inject(NonNullableFormBuilder).group({
    comment: [
      '',
      [
        trimmedRequired(),
        trimmedMinLength(MIN_RETURN_COMMENT_LENGTH),
        Validators.maxLength(MAX_RETURN_COMMENT_LENGTH),
      ],
    ],
  });

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly errorBlocksAction = signal(false);

  private readonly commentValue = toSignal(this.form.controls.comment.valueChanges, {
    initialValue: '',
  });
  protected readonly commentLength = computed(() => this.commentValue().length);
  protected readonly actionDisabled = computed(() => this.loading() || this.errorBlocksAction());

  protected confirm(): void {
    if (this.actionDisabled()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const comment = this.form.controls.comment.value.trim();
    this.loading.set(true);
    this.errorMessage.set(null);
    this.dialogRef.disableClose = true;
    this.form.disable();

    const { id, title } = this.data.document;
    const body = { comment } satisfies ReturnDocumentRequest;

    this.documentsService
      .returnDocument(id, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.notifications.success(
            $localize`:@@documents.return.toast.successTitle:Documento devuelto al autor con sus observaciones`,
            $localize`:@@documents.return.toast.successDescription:“${title}:title:” volvió a borrador.`,
          );
          this.dialogRef.close({ kind: 'returned', response });
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.dialogRef.disableClose = false;
          this.form.enable();
          this.handleError(err);
        },
      });
  }

  protected cancel(): void {
    this.dialogRef.close(undefined);
  }

  /** Las observaciones no se limpian en ningún caso, para poder reintentar (FR-010). */
  private handleError(err: HttpErrorResponse): void {
    switch (err.status) {
      case HttpStatusCode.Conflict:
        this.notifications.error(
          $localize`:@@documents.return.toast.conflictTitle:No se pudo devolver el documento`,
          $localize`:@@documents.return.toast.conflictDescription:El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual.`,
        );
        this.dialogRef.close({ kind: 'conflict' });
        break;
      case HttpStatusCode.BadRequest:
        // Errores de las observaciones: bajo el campo, con el texto del servidor (API-03, R5).
        if (applyFieldErrors(this.form, err)) break;
        this.showGenericError();
        break;
      case HttpStatusCode.Forbidden:
        // Sin permiso de aprobar, autor del documento o sin acceso: un único texto (research R5).
        this.errorMessage.set(
          $localize`:@@documents.return.error.forbidden:No tiene permisos para devolver este documento.`,
        );
        this.errorBlocksAction.set(true);
        break;
      case HttpStatusCode.NotFound:
        this.errorMessage.set(
          $localize`:@@documents.return.error.notFound:El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla.`,
        );
        this.errorBlocksAction.set(true);
        break;
      case HttpStatusCode.Unauthorized:
        // Lo gestiona el interceptor (API-02).
        break;
      default:
        this.showGenericError();
    }
  }

  private showGenericError(): void {
    this.errorMessage.set(
      $localize`:@@documents.return.error.generic:No fue posible devolver el documento. Intente nuevamente.`,
    );
    this.errorBlocksAction.set(false);
  }
}
