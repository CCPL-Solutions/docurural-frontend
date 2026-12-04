import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Document } from '@core/models/document.model';
import { Role } from '@core/models/role.model';
import { IconButtonComponent } from '@shared/components/icon-button/icon-button.component';
import {
  canDeleteDocument,
  canEditDocumentMetadata,
  canSubmitForReview,
} from '@core/auth/permissions';
import { downloadAriaLabel, downloadTooltip } from '@shared/i18n/download-labels';
import { sendToReviewAriaLabel } from '../../dialogs/submit-for-review-dialog/submit-for-review-labels';

@Component({
  selector: 'app-document-row-actions',
  imports: [MatIconModule, MatProgressSpinnerModule, IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './document-row-actions.component.html',
  styleUrl: './document-row-actions.component.scss',
})
export class DocumentRowActionsComponent {
  readonly doc = input.required<Document>();
  readonly role = input.required<Role>();
  readonly currentUserId = input.required<number | null>();
  readonly downloading = input(false);

  readonly download = output<Document>();
  /** Envío a revisión (HU-35). No se llama `submit` para no chocar con el evento DOM (CMP-03). */
  readonly sendToReview = output<Document>();
  readonly edit = output<Document>();
  readonly delete = output<Document>();

  /** Regla de HU-13 más el estado del flujo (HU-40). */
  protected readonly canEdit = computed(() =>
    canEditDocumentMetadata(
      this.role(),
      this.currentUserId(),
      this.doc().uploadedById,
      this.doc().workflowStatus,
    ),
  );
  protected readonly canSubmit = computed(() =>
    canSubmitForReview(
      this.role(),
      this.currentUserId(),
      this.doc().uploadedById,
      this.doc().workflowStatus,
    ),
  );
  protected readonly sendToReviewAriaLabel = computed(() =>
    sendToReviewAriaLabel(this.doc().title),
  );
  protected readonly canDelete = computed(() =>
    canDeleteDocument(this.role(), this.doc().workflowStatus),
  );
  protected readonly downloadTooltip = downloadTooltip;
  protected readonly downloadAriaLabel = downloadAriaLabel;
}
