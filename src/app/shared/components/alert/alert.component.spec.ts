import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AlertComponent } from './alert.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AlertComponent],
  template: `<app-alert variant="info" icon="lock" title="Bloqueado">Texto del aviso.</app-alert>`,
})
class HostComponent {}

function render(variant: 'error' | 'warning' | 'success' | 'info', icon: string | null = null) {
  const fixture = TestBed.createComponent(AlertComponent);
  fixture.componentRef.setInput('variant', variant);
  fixture.componentRef.setInput('icon', icon);
  return fixture;
}

describe('AlertComponent', () => {
  it.each([
    ['error', 'error'],
    ['warning', 'warning'],
    ['success', 'check_circle'],
    ['info', 'info'],
  ] as const)('la variante %s usa su icono por defecto', async (variant, expected) => {
    const fixture = render(variant);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.alert__icon')?.textContent?.trim()).toBe(expected);
    expect(el.querySelector('.alert')?.classList).toContain(`alert--${variant}`);
  });

  it('un icono personalizado sustituye al de la variante (HU-40)', async () => {
    const fixture = render('info', 'lock');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.alert__icon')?.textContent?.trim()).toBe('lock');
  });

  it('sin título no muestra el encabezado', async () => {
    const fixture = render('error');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.alert__title')).toBeNull();
  });

  it('muestra el título y proyecta el contenido, anunciable con role="alert"', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.alert')?.getAttribute('role')).toBe('alert');
    expect(el.querySelector('.alert__title')?.textContent).toBe('Bloqueado');
    expect(el.querySelector('.alert__content')?.textContent).toContain('Texto del aviso.');
    expect(el.querySelector('.alert__icon')?.textContent?.trim()).toBe('lock');
  });

  it('con body usa el tamaño de cuerpo; sin él, el de siempre', async () => {
    const fixture = render('info');
    await fixture.whenStable();
    const alert = () => (fixture.nativeElement as HTMLElement).querySelector('.alert')!;
    expect(alert().classList).not.toContain('alert--body');

    fixture.componentRef.setInput('body', true);
    await fixture.whenStable();
    expect(alert().classList).toContain('alert--body');
    expect(alert().classList).toContain('alert--info');
  });
});
