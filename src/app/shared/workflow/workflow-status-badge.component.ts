import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  WORKFLOW_STATUS_ICONS,
  WORKFLOW_STATUS_LABELS,
  WorkflowStatus,
  hasWorkflowBadge,
} from '@core/models/workflow-status.model';

/**
 * Insignia del estado del flujo de aprobación (HU-42). No muestra nada para los documentos Sin
 * flujo ni para estados desconocidos. El icono es decorativo: el estado se anuncia por su texto.
 */
@Component({
  selector: 'app-workflow-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    @let badged = badgedStatus();
    @if (badged) {
      <span
        class="workflow-badge"
        [class]="'workflow-badge--' + badged + ' workflow-badge--' + size()"
      >
        <mat-icon class="workflow-badge__icon" aria-hidden="true">{{ icons[badged] }}</mat-icon>
        {{ labels[badged] }}
      </span>
    }
  `,
  styleUrl: './workflow-status-badge.component.scss',
})
export class WorkflowStatusBadgeComponent {
  readonly status = input.required<WorkflowStatus | null | undefined>();
  readonly size = input<'sm' | 'md'>('md');

  protected readonly badgedStatus = computed(() => {
    const status = this.status();
    return hasWorkflowBadge(status) ? status : null;
  });
  protected readonly icons = WORKFLOW_STATUS_ICONS;
  protected readonly labels = WORKFLOW_STATUS_LABELS;
}
