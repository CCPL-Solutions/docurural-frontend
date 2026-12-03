import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Aviso de los formularios de carga cuando la categoría requiere aprobación (HU-33, criterio 1).
 * No es una alerta (`role="alert"`): aparece por una acción del propio usuario y se lee al recorrer
 * el formulario (research R2).
 */
@Component({
  selector: 'app-approval-required-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="approval-banner">
      <mat-icon class="approval-banner__icon" aria-hidden="true">info</mat-icon>
      <p class="approval-banner__text" i18n="@@workflow.approvalRequired.banner">
        Los documentos de esta categoría requieren aprobación. Se guardará como borrador y deberá
        enviarlo a revisión.
      </p>
    </div>
  `,
  styleUrl: './approval-required-banner.component.scss',
})
export class ApprovalRequiredBannerComponent {}
