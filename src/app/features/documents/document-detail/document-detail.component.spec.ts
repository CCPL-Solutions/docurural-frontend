import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { DocumentDetailResponse } from '@core/models/document-detail.model';
import { WorkflowStatus } from '@core/models/workflow-status.model';
import { AuthService } from '@core/services/auth.service';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import { DocumentDetailComponent } from './document-detail.component';

const user = { id: 1, fullName: 'Ana Pérez', email: 'a@b.co', role: 'ADMIN' as const };

const detail = (workflowStatus: WorkflowStatus = 'NOT_REQUIRED'): DocumentDetailResponse => ({
  id: 5,
  title: 'Acta de consejo',
  description: null,
  category: { id: 1, name: 'Actas' },
  responsibleArea: 'Rectoría',
  documentDate: '2026-01-01',
  // PNG: se pide la vista previa, para poder simular su 403.
  fileFormat: 'PNG',
  fileSizeBytes: 100,
  originalFileName: 'acta.png',
  uploadedBy: { id: 1, fullName: 'Ana Pérez' },
  createdAt: '2026-01-01T00:00:00Z',
  sensitivityLevel: 'INTERNAL',
  workflowStatus,
});

const forbidden = () => throwError(() => new HttpErrorResponse({ status: 403 }));

describe('DocumentDetailComponent (HU-42)', () => {
  const notifications = { error: vi.fn(), success: vi.fn(), httpError: vi.fn() };
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;

  beforeEach(() => {
    notifications.error.mockReset();
    notifications.httpError.mockReset();
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  async function render(
    getById: () => Observable<DocumentDetailResponse>,
    getViewBlob: () => Observable<Blob> = () => new Subject<Blob>(),
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DocumentsService, useValue: { getById, getViewBlob } },
        { provide: AuthService, useValue: { currentUser: signal(user) } },
        { provide: NotificationService, useValue: notifications },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(DocumentDetailComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const heading = (el: HTMLElement) => el.querySelector('h1')?.textContent?.trim();

  function expectForbidden(el: HTMLElement) {
    expect(heading(el)).toBe('Acceso denegado');
    expect(el.textContent).toContain('No tiene permisos para acceder a este documento.');
    expect(el.querySelector('app-empty-state mat-icon')?.textContent?.trim()).toBe('lock');
    const back = el.querySelector<HTMLAnchorElement>('app-empty-state a');
    expect(back?.textContent).toContain('Volver a documentos');
    expect(back?.getAttribute('href')).toBe('/documents');
    expect(el.querySelector('.doc-detail')).toBeNull();
    expect(el.textContent).not.toContain('Descargar');
    expect(el.textContent).not.toContain('Editar metadatos');
    expect(notifications.error).not.toHaveBeenCalled();
    expect(notifications.httpError).not.toHaveBeenCalled();
  }

  it('con 403 en los metadatos muestra la pantalla de acceso denegado, sin toast', async () => {
    expectForbidden(await render(forbidden));
  });

  it('con 403 en la vista previa oculta los datos ya cargados', async () => {
    const el = await render(() => of(detail()), forbidden);
    expectForbidden(el);
  });

  it('con 404 sigue mostrando "Documento no encontrado"', async () => {
    const el = await render(() => throwError(() => new HttpErrorResponse({ status: 404 })));
    expect(el.textContent).toContain('Documento no encontrado');
    expect(el.textContent).not.toContain('Acceso denegado');
  });

  it('muestra la insignia de estado en la cabecera', async () => {
    const el = await render(() => of(detail('APPROVED')));
    const badge = el.querySelector('app-page-header app-workflow-status-badge');
    expect(badge?.textContent).toContain('Aprobado');
    expect(el.textContent).not.toContain('Visto bueno');
    expect(el.textContent).not.toContain('Historial del flujo');
  });

  it('no muestra insignia de estado en documentos Sin flujo', async () => {
    const el = await render(() => of(detail('NOT_REQUIRED')));
    expect(el.querySelector('app-page-header .workflow-badge')).toBeNull();
    expect(heading(el)).toBe('Acta de consejo');
  });
});
