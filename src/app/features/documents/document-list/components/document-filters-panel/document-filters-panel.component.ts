import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatDatepickerModule, MatDatepickerInputEvent } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { ButtonComponent } from '@shared/components/button/button.component';
import { MatSelectModule } from '@angular/material/select';
import { DocumentFilters, EMPTY_FILTERS } from '../../document-filters.model';
import { FilterOptionsResponse } from '@core/models/filter-options.model';
import {
  WORKFLOW_STATUSES,
  WORKFLOW_STATUS_LABELS,
  WorkflowStatus,
} from '@core/models/workflow-status.model';
import { formatYmd } from '@shared/utils/format-ymd';
import { parseYmd } from '@shared/utils/parse-date';

@Component({
  selector: 'app-document-filters-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatDatepickerModule,
  ],
  templateUrl: './document-filters-panel.component.html',
  styleUrl: './document-filters-panel.component.scss',
})
export class DocumentFiltersPanelComponent {
  readonly draft = input<DocumentFilters>(EMPTY_FILTERS);
  protected readonly parseYmd = parseYmd;
  readonly options = input<FilterOptionsResponse | null>(null);
  readonly canSeeUploadedBy = input(false);
  readonly dateError = input<string | null>(null);
  readonly loadingOptions = input(false);

  readonly draftChange = output<DocumentFilters>();
  readonly apply = output<DocumentFilters>();
  readonly resetFilters = output<void>();
  readonly closePanel = output<void>();

  /** Estados que ofrece el servidor, en el orden canónico y sin valores desconocidos (FR-004). */
  protected readonly workflowStatusOptions = computed(() => {
    const offered = this.options()?.workflowStatuses ?? [];
    return WORKFLOW_STATUSES.filter((status) => offered.includes(status));
  });
  /** Sin opciones de estado (servidor anterior a HU-42), el filtro no se muestra (FR-007). */
  protected readonly showWorkflowStatus = computed(() => this.workflowStatusOptions().length > 0);
  /**
   * Columnas del grid de escritorio: 4 campos fijos + estado del flujo + subido por. Con 5 o 6
   * campos, a 1280 px con el menú lateral los desplegables cortan su texto: pasan a dos filas de
   * 3 (research R7).
   */
  protected readonly gridColumns = computed(() => {
    const fields = 4 + (this.showWorkflowStatus() ? 1 : 0) + (this.canSeeUploadedBy() ? 1 : 0);
    return fields >= 5 ? 3 : fields;
  });
  protected readonly workflowStatusLabels = WORKFLOW_STATUS_LABELS;

  onCategoryChange(value: number | null): void {
    this.draftChange.emit({ ...this.draft(), categoryId: value });
  }

  onWorkflowStatusChange(value: WorkflowStatus | null): void {
    this.draftChange.emit({ ...this.draft(), workflowStatus: value });
  }

  onResponsibleAreaInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.draftChange.emit({ ...this.draft(), responsibleArea: input.value.trim() || null });
  }

  onDateFromChange(event: MatDatepickerInputEvent<Date>): void {
    this.draftChange.emit({
      ...this.draft(),
      dateFrom: event.value ? formatYmd(event.value) : null,
    });
  }

  onDateToChange(event: MatDatepickerInputEvent<Date>): void {
    this.draftChange.emit({ ...this.draft(), dateTo: event.value ? formatYmd(event.value) : null });
  }

  onUploadedByChange(value: number | null): void {
    this.draftChange.emit({ ...this.draft(), uploadedBy: value });
  }

  onApply(): void {
    this.apply.emit(this.draft());
  }

  onReset(): void {
    this.resetFilters.emit();
  }

  onClose(): void {
    this.closePanel.emit();
  }
}
