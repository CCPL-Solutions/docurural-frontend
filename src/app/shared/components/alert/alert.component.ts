import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type AlertVariant = 'error' | 'warning' | 'success' | 'info';

@Component({
  selector: 'app-alert',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="alert" [class]="'alert--' + variant()" [class.alert--body]="body()" role="alert">
      <mat-icon class="alert__icon" aria-hidden="true">{{ iconName() }}</mat-icon>
      <div class="alert__content">
        @if (title()) {
          <strong class="alert__title">{{ title() }}</strong>
        }
        <ng-content />
      </div>
    </div>
  `,
  styleUrl: './alert.component.scss',
})
export class AlertComponent {
  readonly variant = input<AlertVariant>('error');
  readonly title = input('');
  /** Icono de Material que sustituye al de la variante (p. ej. `lock` en el aviso de bloqueo). */
  readonly icon = input<string | null>(null);
  /** Texto de cuerpo (`--text-base`) para avisos de página, como el de bloqueo de la ficha (UI-08). */
  readonly body = input(false);

  protected readonly iconName = computed(() => {
    const custom = this.icon();
    if (custom) return custom;
    switch (this.variant()) {
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'success':
        return 'check_circle';
      case 'info':
        return 'info';
    }
  });
}
