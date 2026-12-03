import { TestBed } from '@angular/core/testing';
import { ApprovalRequiredBannerComponent } from './approval-required-banner.component';

describe('ApprovalRequiredBannerComponent', () => {
  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(ApprovalRequiredBannerComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra el aviso de que el documento se guardará como borrador', async () => {
    const el = await render();
    expect(el.textContent).toContain(
      'Los documentos de esta categoría requieren aprobación. Se guardará como borrador y deberá enviarlo a revisión.',
    );
  });

  it('oculta el icono a las tecnologías de apoyo', async () => {
    const icon = (await render()).querySelector('mat-icon');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });

  it('no interrumpe al lector de pantalla: no es una alerta', async () => {
    const el = await render();
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });
});
