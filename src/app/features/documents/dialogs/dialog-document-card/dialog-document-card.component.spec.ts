import { TestBed } from '@angular/core/testing';
import { formatFileSize } from '@shared/utils/file-size';
import { DialogDocumentCardComponent } from './dialog-document-card.component';

describe('DialogDocumentCardComponent (HU-37)', () => {
  it('muestra el título, la insignia del formato y la línea de metadatos', async () => {
    const fixture = TestBed.createComponent(DialogDocumentCardComponent);
    fixture.componentRef.setInput('document', {
      id: 5,
      title: 'Acta 12',
      fileFormat: 'PDF',
      fileSizeBytes: 1200000,
      uploadedByName: 'Ana Pérez',
    });
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('.doc-card__title')?.textContent).toContain('Acta 12');
    expect(host.querySelector('.doc-card__badge')?.textContent?.trim()).toBe('PDF');
    expect(host.querySelector('.doc-card__meta')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      `PDF · ${formatFileSize(1200000)} · subido por Ana Pérez`,
    );
  });
});
