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
import {
  ApproveDocumentRequest,
  ApproveDocumentResponse,
  MAX_APPROVE_COMMENT_LENGTH,
} from '@core/models/approve-document.model';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import {
  DialogDocumentCardComponent,
  DialogDocumentSummary,
} from '../dialog-document-card/dialog-document-card.component';

export interface ApproveDocumentDialogData {
  document: DialogDocumentSummary;
}

/** `undefined` al cancelar. Con `conflict` la ficha recarga para mostrar el estado real. */
export type ApproveDocumentDialogResult =
  | { kind: 'approved'; response: ApproveDocumentResponse }
  | { kind: 'conflict' };

/** Confirmación de la aprobación (visto bueno) con un comentario opcional (HU-37). */
@Component({
  selector: 'app-approve-document-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatDialogModule,
    MatIconModule,
    AlertComponent,
    ButtonComponent,
    DialogDocumentCardComponent,
  ],
  templateUrl: './approve-document-dialog.component.html',
  styleUrl: './approve-document-dialog.component.scss',
})
export class ApproveDocumentDialogComponent {
  protected readonly data = inject<ApproveDocumentDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<ApproveDocumentDialogComponent, ApproveDocumentDialogResult | undefined>>(
      MatDialogRef,
    );
  private readonly documentsService = inject(DocumentsService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly maxCommentLength = MAX_APPROVE_COMMENT_LENGTH;

  protected readonly comment = signal('');
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly errorBlocksAction = signal(false);

  protected readonly commentLength = computed(() => this.comment().length);
  protected readonly commentTooLong = computed(
    () => this.comment().trim().length > MAX_APPROVE_COMMENT_LENGTH,
  );
  protected readonly actionDisabled = computed(
    () => this.loading() || this.errorBlocksAction() || this.commentTooLong(),
  );

  protected onCommentInput(value: string): void {
    this.comment.set(value);
  }

  protected confirm(): void {
    if (this.actionDisabled()) return;
    this.loading.set(true);
    this.errorMessage.set(null);
    this.dialogRef.disableClose = true;

    const { id, title } = this.data.document;
    const body = { comment: this.comment().trim() || null } satisfies ApproveDocumentRequest;

    this.documentsService
      .approve(id, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.notifications.success(
            $localize`:@@documents.approve.toast.successTitle:Documento aprobado`,
            $localize`:@@documents.approve.toast.successDescription:“${title}:title:” quedó aprobado.`,
          );
          this.dialogRef.close({ kind: 'approved', response });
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

  /** El comentario no se limpia en ningún caso, para poder reintentar (FR-008). */
  private handleError(err: HttpErrorResponse): void {
    switch (err.status) {
      case HttpStatusCode.Conflict:
        this.notifications.error(
          $localize`:@@documents.approve.toast.conflictTitle:No se pudo aprobar el documento`,
          $localize`:@@documents.approve.toast.conflictDescription:El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual.`,
        );
        this.dialogRef.close({ kind: 'conflict' });
        break;
      case HttpStatusCode.Forbidden:
        // Sin permiso de aprobar, autor del documento o sin acceso: un único texto (research R5).
        this.errorMessage.set(
          $localize`:@@documents.approve.error.forbidden:No tiene permisos para aprobar este documento.`,
        );
        this.errorBlocksAction.set(true);
        break;
      case HttpStatusCode.NotFound:
        this.errorMessage.set(
          $localize`:@@documents.approve.error.notFound:El documento ya no existe o fue eliminado. Cierre este diálogo y actualice la pantalla.`,
        );
        this.errorBlocksAction.set(true);
        break;
      case HttpStatusCode.Unauthorized:
        // Lo gestiona el interceptor (API-02).
        break;
      default:
        this.errorMessage.set(
          $localize`:@@documents.approve.error.generic:No fue posible aprobar el documento. Intente nuevamente.`,
        );
        this.errorBlocksAction.set(false);
    }
  }
}
