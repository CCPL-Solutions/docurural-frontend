import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DocumentFormat } from '@core/models/document-format.model';
import { formatFileSize } from '@shared/utils/file-size';

/**
 * Datos mínimos del documento que muestran los diálogos del flujo: la ficha y el listado tienen
 * modelos distintos y cada uno construye este objeto (HU-35, HU-37).
 */
export interface DialogDocumentSummary {
  id: number;
  title: string;
  fileFormat: DocumentFormat;
  fileSizeBytes: number;
  uploadedByName: string;
}

/** Tarjeta del documento de los diálogos del flujo de aprobación (HU-37, research R3). */
@Component({
  selector: 'app-dialog-document-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="doc-card">
      <div class="doc-card__icon" aria-hidden="true">
        <mat-icon>description</mat-icon>
        <span class="doc-card__badge">{{ document().fileFormat }}</span>
      </div>
      <div class="doc-card__copy">
        <div class="doc-card__title">{{ document().title }}</div>
        <div class="doc-card__meta" i18n="@@documents.dialog.docMeta">
          {{ document().fileFormat }} · {{ size() }} · subido por {{ document().uploadedByName }}
        </div>
      </div>
    </div>
  `,
  styleUrl: './dialog-document-card.component.scss',
})
export class DialogDocumentCardComponent {
  readonly document = input.required<DialogDocumentSummary>();

  protected readonly size = computed(() => formatFileSize(this.document().fileSizeBytes));
}
