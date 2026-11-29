import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PageHeaderComponent } from './page-header.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent],
  template: `
    <app-page-header title="Documentos">
      <span titleAddon class="addon">Insignia</span>
      <button actions type="button">Acción</button>
    </app-page-header>
  `,
})
class HostWithAddonComponent {}

describe('PageHeaderComponent', () => {
  it('proyecta [titleAddon] junto al título', async () => {
    const fixture = TestBed.createComponent(HostWithAddonComponent);
    await fixture.whenStable();
    const row = (fixture.nativeElement as HTMLElement).querySelector('.page-header__title-row');
    expect(row?.querySelector('h1')?.textContent).toBe('Documentos');
    expect(row?.querySelector('.addon')?.textContent).toBe('Insignia');
    expect(row?.querySelector('button')).toBeNull();
  });

  it('sin [titleAddon] solo muestra el título en la fila', async () => {
    const fixture = TestBed.createComponent(PageHeaderComponent);
    fixture.componentRef.setInput('title', 'Usuarios');
    await fixture.whenStable();
    const row = (fixture.nativeElement as HTMLElement).querySelector('.page-header__title-row');
    expect(row?.children.length).toBe(1);
    expect(row?.querySelector('h1')?.textContent).toBe('Usuarios');
  });
});
