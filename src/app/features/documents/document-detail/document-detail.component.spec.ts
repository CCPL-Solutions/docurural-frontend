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
import { MatDialog } from '@angular/material/dialog';
import { Role } from '@core/models/role.model';
import { DIALOG_MD } from '@shared/ui/dialog-sizes';
import {
  SubmitForReviewDialogComponent,
  SubmitForReviewDialogResult,
} from '../dialogs/submit-for-review-dialog/submit-for-review-dialog.component';
import {
  ApproveDocumentDialogComponent,
  ApproveDocumentDialogResult,
} from '../dialogs/approve-document-dialog/approve-document-dialog.component';
import {
  ReturnDocumentDialogComponent,
  ReturnDocumentDialogResult,
} from '../dialogs/return-document-dialog/return-document-dialog.component';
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

describe('DocumentDetailComponent: envío a revisión (HU-35)', () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const submitted: SubmitForReviewDialogResult = {
    kind: 'submitted',
    response: {
      id: 5,
      workflowStatus: 'IN_REVIEW',
      cycleNumber: 1,
      submittedAt: '2026-11-29T10:15:30',
      message: 'Documento enviado a revisión',
    },
  };

  let getById: ReturnType<typeof vi.fn>;
  let getViewBlob: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    getViewBlob = vi.fn(() => of(new Blob(['x'])));
    open = vi.fn(() => ({ afterClosed: () => of(undefined) }));
  });

  afterEach(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  async function render(
    doc: DocumentDetailResponse,
    currentUser: { id: number; fullName: string; role: Role } = user,
  ) {
    getById = vi.fn(() => of(doc));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DocumentsService, useValue: { getById, getViewBlob } },
        { provide: AuthService, useValue: { currentUser: signal(currentUser) } },
        {
          provide: NotificationService,
          useValue: { error: vi.fn(), success: vi.fn(), httpError: vi.fn() },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } },
        },
      ],
    });
    // El componente importa MatDialogModule, cuyo MatDialog tapa al de TestBed: se sustituye en el
    // inyector del propio componente.
    TestBed.overrideComponent(DocumentDetailComponent, {
      add: { providers: [{ provide: MatDialog, useValue: { open } }] },
    });
    const fixture = TestBed.createComponent(DocumentDetailComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const headerButtons = () =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('app-page-header .header-actions button'));
    const submitButton = () =>
      headerButtons().find((b) => b.textContent?.includes('Enviar a revisión'));
    const downloadButton = () => headerButtons().find((b) => b.textContent?.includes('Descargar'));
    const metaText = () => el.querySelector('.meta-list')?.textContent ?? '';
    return { fixture, el, submitButton, downloadButton, metaText };
  }

  const editor = { id: 1, fullName: 'Ana Pérez', role: 'EDITOR' as const };
  const reader = { id: 1, fullName: 'Ana Pérez', role: 'READER' as const };
  const withUploader = (doc: DocumentDetailResponse, id: number, fullName = 'Ana Pérez') => ({
    ...doc,
    uploadedBy: { id, fullName },
  });

  describe('acción en la cabecera (US1)', () => {
    it('ADMIN ve "Enviar a revisión" en un borrador y Descargar pasa a secundario', async () => {
      const { submitButton, downloadButton } = await render(detail('DRAFT'));

      expect(submitButton()).toBeDefined();
      expect(submitButton()?.className).toContain('btn--primary');
      expect(downloadButton()?.className).toContain('btn--secondary');
    });

    it('sin flujo no hay acción y Descargar sigue siendo primario', async () => {
      const { submitButton, downloadButton } = await render(detail('NOT_REQUIRED'));

      expect(submitButton()).toBeUndefined();
      expect(downloadButton()?.className).toContain('btn--primary');
    });

    it('abre el diálogo con los datos mínimos del documento', async () => {
      const { fixture, submitButton } = await render(detail('DRAFT'));

      submitButton()!.click();
      await fixture.whenStable();

      expect(open).toHaveBeenCalledWith(
        SubmitForReviewDialogComponent,
        expect.objectContaining({
          ...DIALOG_MD,
          data: {
            document: {
              id: 5,
              title: 'Acta de consejo',
              fileFormat: 'PNG',
              fileSizeBytes: 100,
              uploadedByName: 'Ana Pérez',
            },
          },
        }),
      );
    });

    it('tras el envío muestra En revisión y la fecha, sin recargar el archivo', async () => {
      open = vi.fn(() => ({ afterClosed: () => of(submitted) }));
      const { fixture, el, submitButton, metaText } = await render(detail('DRAFT'));

      submitButton()!.click();
      await fixture.whenStable();

      expect(el.querySelector('app-workflow-status-badge')?.textContent).toContain('En revisión');
      expect(metaText()).toContain('Enviado a revisión');
      expect(metaText()).toContain('29/11/2026');
      expect(submitButton()).toBeUndefined();
      expect(getById).toHaveBeenCalledTimes(1);
      expect(getViewBlob).toHaveBeenCalledTimes(1);
    });

    it('al cancelar no cambia nada', async () => {
      const { fixture, submitButton } = await render(detail('DRAFT'));

      submitButton()!.click();
      await fixture.whenStable();

      expect(getById).toHaveBeenCalledTimes(1);
      expect(submitButton()).toBeDefined();
    });
  });

  describe('fecha de envío en la ficha (US1)', () => {
    it('En revisión con fecha muestra "Enviado a revisión"', async () => {
      const { metaText } = await render({
        ...detail('IN_REVIEW'),
        submittedAt: '2026-11-29T10:15:30',
      });
      expect(metaText()).toContain('Enviado a revisión');
    });

    it('sin fecha (servidor anterior o null) no muestra el dato', async () => {
      const { metaText } = await render({ ...detail('IN_REVIEW'), submittedAt: null });
      expect(metaText()).not.toContain('Enviado a revisión');
    });

    it('fuera de En revisión no muestra el dato aunque venga informado', async () => {
      const { metaText } = await render({
        ...detail('DRAFT'),
        submittedAt: '2026-11-29T10:15:30',
      });
      expect(metaText()).not.toContain('Enviado a revisión');
    });
  });

  describe('quién ve la acción (US3)', () => {
    it('EDITOR autor la ve', async () => {
      const { submitButton } = await render(detail('DRAFT'), editor);
      expect(submitButton()).toBeDefined();
    });

    it('EDITOR no autor no la ve, aunque se llame igual que el autor', async () => {
      const { submitButton } = await render(withUploader(detail('DRAFT'), 2), editor);
      expect(submitButton()).toBeUndefined();
    });

    it('ADMIN no autor la ve', async () => {
      const { submitButton } = await render(withUploader(detail('DRAFT'), 2, 'Otro'));
      expect(submitButton()).toBeDefined();
    });

    it('READER no la ve', async () => {
      const { submitButton } = await render(detail('DRAFT'), reader);
      expect(submitButton()).toBeUndefined();
    });

    it.each(['IN_REVIEW', 'APPROVED', 'ARCHIVED'] as const)('ADMIN no la ve en %s', async (s) => {
      const { submitButton } = await render(detail(s));
      expect(submitButton()).toBeUndefined();
    });
  });

  describe('conflicto (US4)', () => {
    it('si el documento ya no está en borrador recarga la ficha con su estado real', async () => {
      open = vi.fn(() => ({ afterClosed: () => of({ kind: 'conflict' }) }));
      const { fixture, el, submitButton } = await render(detail('DRAFT'));
      getById.mockReturnValue(of(detail('IN_REVIEW')));

      submitButton()!.click();
      await fixture.whenStable();

      expect(getById).toHaveBeenCalledTimes(2);
      expect(el.querySelector('app-workflow-status-badge')?.textContent).toContain('En revisión');
      expect(submitButton()).toBeUndefined();
    });
  });
});

describe('DocumentDetailComponent: aprobación (HU-37)', () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const approved: ApproveDocumentDialogResult = {
    kind: 'approved',
    response: {
      id: 5,
      workflowStatus: 'APPROVED',
      cycleNumber: 1,
      approvedBy: 9,
      approvedAt: '2026-12-02T09:40:12',
      comment: null,
      fileHash: null,
      fileHashNote: 'Sin hash disponible',
      message: 'Documento aprobado',
    },
  };

  let getById: ReturnType<typeof vi.fn>;
  let getViewBlob: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    getViewBlob = vi.fn(() => of(new Blob(['x'])));
    open = vi.fn(() => ({ afterClosed: () => of(undefined) }));
  });

  afterEach(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  /** Documento de otro autor (id 2): el usuario de sesión (id 1) no es el autor. */
  const reviewable = (
    workflowStatus: WorkflowStatus = 'IN_REVIEW',
    canApprove = true,
  ): DocumentDetailResponse => ({
    ...detail(workflowStatus),
    uploadedBy: { id: 2, fullName: 'Luis Rojas' },
    submittedAt: workflowStatus === 'IN_REVIEW' ? '2026-11-29T10:15:30' : null,
    canApprove,
  });

  async function render(doc: DocumentDetailResponse) {
    getById = vi.fn(() => of(doc));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DocumentsService, useValue: { getById, getViewBlob } },
        { provide: AuthService, useValue: { currentUser: signal(user) } },
        {
          provide: NotificationService,
          useValue: { error: vi.fn(), success: vi.fn(), httpError: vi.fn() },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } },
        },
      ],
    });
    TestBed.overrideComponent(DocumentDetailComponent, {
      add: { providers: [{ provide: MatDialog, useValue: { open } }] },
    });
    const fixture = TestBed.createComponent(DocumentDetailComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const headerButtons = () =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('app-page-header .header-actions button'));
    const approveButton = () => headerButtons().find((b) => b.textContent?.includes('Aprobar'));
    const downloadButton = () => headerButtons().find((b) => b.textContent?.includes('Descargar'));
    const badge = () => el.querySelector('app-workflow-status-badge')?.textContent ?? '';
    const metaText = () => el.querySelector('.meta-list')?.textContent ?? '';
    return { fixture, headerButtons, approveButton, downloadButton, badge, metaText };
  }

  describe('acción en la cabecera (US1)', () => {
    it('con la indicación del servidor muestra "Aprobar" después de Descargar', async () => {
      const { headerButtons, approveButton, downloadButton } = await render(reviewable());

      expect(approveButton()?.className).toContain('btn--primary');
      expect(approveButton()?.querySelector('mat-icon')?.textContent).toBe('task_alt');
      expect(downloadButton()?.className).toContain('btn--secondary');
      const buttons = headerButtons();
      expect(buttons.indexOf(approveButton()!)).toBeGreaterThan(buttons.indexOf(downloadButton()!));
    });

    it('abre el diálogo con los datos mínimos del documento', async () => {
      const { fixture, approveButton } = await render(reviewable());

      approveButton()!.click();
      await fixture.whenStable();

      expect(open).toHaveBeenCalledWith(
        ApproveDocumentDialogComponent,
        expect.objectContaining({
          ...DIALOG_MD,
          data: {
            document: {
              id: 5,
              title: 'Acta de consejo',
              fileFormat: 'PNG',
              fileSizeBytes: 100,
              uploadedByName: 'Luis Rojas',
            },
          },
        }),
      );
    });

    it('tras aprobar muestra Aprobado y oculta la acción y la fecha, sin recargar', async () => {
      open = vi.fn(() => ({ afterClosed: () => of(approved) }));
      const { fixture, approveButton, downloadButton, badge, metaText } =
        await render(reviewable());
      expect(metaText()).toContain('Enviado a revisión');

      approveButton()!.click();
      await fixture.whenStable();

      expect(badge()).toContain('Aprobado');
      expect(approveButton()).toBeUndefined();
      expect(downloadButton()?.className).toContain('btn--primary');
      expect(metaText()).not.toContain('Enviado a revisión');
      expect(getById).toHaveBeenCalledTimes(1);
      expect(getViewBlob).toHaveBeenCalledTimes(1);
    });

    it('al cancelar no cambia nada', async () => {
      const { fixture, approveButton, badge } = await render(reviewable());

      approveButton()!.click();
      await fixture.whenStable();

      expect(getById).toHaveBeenCalledTimes(1);
      expect(approveButton()).toBeDefined();
      expect(badge()).toContain('En revisión');
    });
  });

  describe('quién ve la acción (US2)', () => {
    it('En revisión sin permiso según el servidor no la ve, aunque sea ADMIN', async () => {
      const { approveButton, downloadButton } = await render(reviewable('IN_REVIEW', false));
      expect(approveButton()).toBeUndefined();
      expect(downloadButton()?.className).toContain('btn--primary');
    });

    it('sin la indicación (servidor anterior) no la ve', async () => {
      const { approveButton } = await render({ ...reviewable(), canApprove: undefined });
      expect(approveButton()).toBeUndefined();
    });

    it.each(['NOT_REQUIRED', 'APPROVED', 'ARCHIVED'] as const)(
      'en %s no la ve aunque el servidor la indique',
      async (status) => {
        const { approveButton, downloadButton } = await render(reviewable(status, true));
        expect(approveButton()).toBeUndefined();
        expect(downloadButton()?.className).toContain('btn--primary');
      },
    );

    it('en Borrador solo se ofrece el envío a revisión', async () => {
      const { approveButton, headerButtons } = await render(reviewable('DRAFT', true));
      expect(approveButton()).toBeUndefined();
      expect(headerButtons().some((b) => b.textContent?.includes('Enviar a revisión'))).toBe(true);
    });

    it('un documento Sin flujo conserva la cabecera de siempre', async () => {
      const { headerButtons } = await render(detail('NOT_REQUIRED'));
      // "Volver" es un enlace, no un botón.
      expect(headerButtons().map((b) => b.textContent?.replace(/\s+/g, '').trim())).toEqual([
        'editEditarmetadatos',
        'downloadDescargar',
      ]);
    });
  });

  describe('conflicto (US3)', () => {
    it('si otro usuario ya lo procesó recarga la ficha con su estado real', async () => {
      open = vi.fn(() => ({ afterClosed: () => of({ kind: 'conflict' }) }));
      const { fixture, approveButton, badge } = await render(reviewable());
      getById.mockReturnValue(of(reviewable('APPROVED', false)));

      approveButton()!.click();
      await fixture.whenStable();

      expect(getById).toHaveBeenCalledTimes(2);
      expect(getById).toHaveBeenLastCalledWith(5);
      expect(badge()).toContain('Aprobado');
      expect(approveButton()).toBeUndefined();
    });
  });
});

describe('DocumentDetailComponent: devolución con observaciones (HU-38)', () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const returned: ReturnDocumentDialogResult = {
    kind: 'returned',
    response: {
      id: 5,
      workflowStatus: 'DRAFT',
      cycleNumber: 1,
      returnedBy: 1,
      returnedAt: '2026-12-03T10:15:42',
      comment: 'Falta la firma del rector.',
      message: 'Documento devuelto al autor con sus observaciones',
    },
  };

  let getById: ReturnType<typeof vi.fn>;
  let getViewBlob: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    getViewBlob = vi.fn(() => of(new Blob(['x'])));
    open = vi.fn(() => ({ afterClosed: () => of(undefined) }));
  });

  afterEach(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  /** Documento de otro autor (id 2): el usuario de sesión (id 1) no es el autor. */
  const reviewable = (
    workflowStatus: WorkflowStatus = 'IN_REVIEW',
    canApprove = true,
  ): DocumentDetailResponse => ({
    ...detail(workflowStatus),
    uploadedBy: { id: 2, fullName: 'Luis Rojas' },
    submittedAt: workflowStatus === 'IN_REVIEW' ? '2026-11-29T10:15:30' : null,
    canApprove,
  });

  async function render(doc: DocumentDetailResponse, role: Role = 'ADMIN') {
    getById = vi.fn(() => of(doc));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DocumentsService, useValue: { getById, getViewBlob } },
        { provide: AuthService, useValue: { currentUser: signal({ ...user, role }) } },
        {
          provide: NotificationService,
          useValue: { error: vi.fn(), success: vi.fn(), httpError: vi.fn() },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } },
        },
      ],
    });
    TestBed.overrideComponent(DocumentDetailComponent, {
      add: { providers: [{ provide: MatDialog, useValue: { open } }] },
    });
    const fixture = TestBed.createComponent(DocumentDetailComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const headerButtons = () =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('app-page-header .header-actions button'));
    const find = (text: string) => headerButtons().find((b) => b.textContent?.includes(text));
    const returnButton = () => find('Devolver con observaciones');
    const approveButton = () => find('Aprobar');
    const downloadButton = () => find('Descargar');
    const submitButton = () => find('Enviar a revisión');
    const badge = () => el.querySelector('app-workflow-status-badge')?.textContent ?? '';
    const metaText = () => el.querySelector('.meta-list')?.textContent ?? '';
    return {
      fixture,
      headerButtons,
      returnButton,
      approveButton,
      downloadButton,
      submitButton,
      badge,
      metaText,
    };
  }

  describe('acción en la cabecera (US1)', () => {
    it('muestra "Devolver con observaciones" en secundario, entre Descargar y Aprobar', async () => {
      const { headerButtons, returnButton, approveButton, downloadButton } =
        await render(reviewable());

      expect(returnButton()?.className).toContain('btn--secondary');
      expect(returnButton()?.querySelector('mat-icon')?.textContent).toBe('undo');
      expect(downloadButton()?.className).toContain('btn--secondary');
      const buttons = headerButtons();
      const index = buttons.indexOf(returnButton()!);
      expect(index).toBeGreaterThan(buttons.indexOf(downloadButton()!));
      expect(buttons.indexOf(approveButton()!)).toBe(index + 1);
    });

    it('abre el diálogo con los datos mínimos del documento', async () => {
      const { fixture, returnButton } = await render(reviewable());

      returnButton()!.click();
      await fixture.whenStable();

      expect(open).toHaveBeenCalledWith(
        ReturnDocumentDialogComponent,
        expect.objectContaining({
          ...DIALOG_MD,
          data: {
            document: {
              id: 5,
              title: 'Acta de consejo',
              fileFormat: 'PNG',
              fileSizeBytes: 100,
              uploadedByName: 'Luis Rojas',
            },
          },
        }),
      );
    });

    it('tras devolver muestra Borrador y oculta las acciones y la fecha, sin recargar', async () => {
      open = vi.fn(() => ({ afterClosed: () => of(returned) }));
      const { fixture, returnButton, approveButton, badge, metaText } = await render(reviewable());
      expect(metaText()).toContain('Enviado a revisión');

      returnButton()!.click();
      await fixture.whenStable();

      expect(badge()).toContain('Borrador');
      expect(returnButton()).toBeUndefined();
      expect(approveButton()).toBeUndefined();
      expect(metaText()).not.toContain('Enviado a revisión');
      expect(getById).toHaveBeenCalledTimes(1);
      expect(getViewBlob).toHaveBeenCalledTimes(1);
    });

    it('al cancelar no cambia nada', async () => {
      const { fixture, returnButton, badge } = await render(reviewable());

      returnButton()!.click();
      await fixture.whenStable();

      expect(getById).toHaveBeenCalledTimes(1);
      expect(returnButton()).toBeDefined();
      expect(badge()).toContain('En revisión');
    });
  });

  describe('quién ve la acción (US3)', () => {
    it('En revisión sin permiso según el servidor no la ve, aunque sea ADMIN', async () => {
      const { returnButton, approveButton } = await render(reviewable('IN_REVIEW', false));
      expect(returnButton()).toBeUndefined();
      expect(approveButton()).toBeUndefined();
    });

    it('sin la indicación (servidor anterior) no la ve', async () => {
      const { returnButton } = await render({ ...reviewable(), canApprove: undefined });
      expect(returnButton()).toBeUndefined();
    });

    it.each(['NOT_REQUIRED', 'DRAFT', 'APPROVED', 'ARCHIVED'] as const)(
      'en %s no la ve aunque el servidor la indique',
      async (status) => {
        const { returnButton, approveButton } = await render(reviewable(status, true));
        expect(returnButton()).toBeUndefined();
        expect(approveButton()).toBeUndefined();
      },
    );

    it('un EDITOR aprobador la ve junto con "Aprobar"', async () => {
      const { returnButton, approveButton } = await render(reviewable(), 'EDITOR');
      expect(returnButton()).toBeDefined();
      expect(approveButton()).toBeDefined();
    });

    it('tras devolver, un ADMIN puede volver a enviarlo a revisión (regla de HU-35)', async () => {
      open = vi.fn(() => ({ afterClosed: () => of(returned) }));
      const { fixture, returnButton, submitButton } = await render(reviewable());

      returnButton()!.click();
      await fixture.whenStable();

      expect(submitButton()).toBeDefined();
    });

    it('tras devolver, un EDITOR que no es el autor no ve "Enviar a revisión"', async () => {
      open = vi.fn(() => ({ afterClosed: () => of(returned) }));
      const { fixture, returnButton, submitButton } = await render(reviewable(), 'EDITOR');

      returnButton()!.click();
      await fixture.whenStable();

      expect(submitButton()).toBeUndefined();
    });
  });

  describe('conflicto (US4)', () => {
    it('si otro usuario ya lo procesó recarga la ficha con su estado real', async () => {
      open = vi.fn(() => ({ afterClosed: () => of({ kind: 'conflict' }) }));
      const { fixture, returnButton, approveButton, badge } = await render(reviewable());
      getById.mockReturnValue(of(reviewable('APPROVED', false)));

      returnButton()!.click();
      await fixture.whenStable();

      expect(getById).toHaveBeenCalledTimes(2);
      expect(getById).toHaveBeenLastCalledWith(5);
      expect(badge()).toContain('Aprobado');
      expect(returnButton()).toBeUndefined();
      expect(approveButton()).toBeUndefined();
    });
  });
});

describe('DocumentDetailComponent: restricciones por estado (HU-40)', () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;

  let getById: ReturnType<typeof vi.fn>;
  let getViewBlob: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    getViewBlob = vi.fn(() => of(new Blob(['x'])));
    open = vi.fn(() => ({ afterClosed: () => of(undefined) }));
  });

  afterEach(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  const admin = { id: 1, fullName: 'Ana Pérez', role: 'ADMIN' as const };
  const author = { id: 1, fullName: 'Ana Pérez', role: 'EDITOR' as const };
  const reader = { id: 3, fullName: 'Rosa Díaz', role: 'READER' as const };

  async function render(
    doc: DocumentDetailResponse,
    currentUser: { id: number; fullName: string; role: Role } = admin,
  ) {
    getById = vi.fn(() => of(doc));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DocumentsService, useValue: { getById, getViewBlob } },
        { provide: AuthService, useValue: { currentUser: signal(currentUser) } },
        {
          provide: NotificationService,
          useValue: { error: vi.fn(), success: vi.fn(), httpError: vi.fn() },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } },
        },
      ],
    });
    TestBed.overrideComponent(DocumentDetailComponent, {
      add: { providers: [{ provide: MatDialog, useValue: { open } }] },
    });
    const fixture = TestBed.createComponent(DocumentDetailComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const headerButtons = () =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('app-page-header .header-actions button'));
    const button = (text: string) => headerButtons().find((b) => b.textContent?.includes(text));
    const editButton = () => button('Editar metadatos');
    const notice = () => el.querySelector('app-alert.doc-detail__lock');
    return { fixture, el, button, editButton, notice };
  }

  describe('"Editar metadatos" según el estado (US1)', () => {
    it.each([
      ['NOT_REQUIRED', true],
      ['DRAFT', true],
      ['IN_REVIEW', false],
      ['APPROVED', true],
      ['ARCHIVED', false],
    ] as const)('ADMIN en %s: %s', async (status, visible) => {
      const { editButton } = await render(detail(status));
      expect(editButton() !== undefined).toBe(visible);
    });

    it.each([
      ['NOT_REQUIRED', true],
      ['DRAFT', true],
      ['IN_REVIEW', false],
      ['APPROVED', false],
      ['ARCHIVED', false],
    ] as const)('EDITOR autor en %s: %s', async (status, visible) => {
      const { editButton } = await render(detail(status), author);
      expect(editButton() !== undefined).toBe(visible);
    });

    it('tras enviar a revisión deja de ofrecerse, sin recargar', async () => {
      open = vi.fn(() => ({
        afterClosed: () =>
          of({
            kind: 'submitted',
            response: {
              id: 5,
              workflowStatus: 'IN_REVIEW',
              cycleNumber: 1,
              submittedAt: '2026-11-29T10:15:30',
              message: 'Documento enviado a revisión',
            },
          } satisfies SubmitForReviewDialogResult),
      }));
      const { fixture, button, editButton } = await render(detail('DRAFT'), author);
      expect(editButton()).toBeDefined();

      button('Enviar a revisión')!.click();
      await fixture.whenStable();

      expect(editButton()).toBeUndefined();
      expect(getById).toHaveBeenCalledTimes(1);
    });
  });

  describe('aviso de bloqueo (US2)', () => {
    it.each(['NOT_REQUIRED', 'DRAFT'] as const)('sin aviso en %s', async (status) => {
      const { notice } = await render(detail(status));
      expect(notice()).toBeNull();
    });

    it.each([
      ['IN_REVIEW', 'El documento está en revisión y no puede modificarse.'],
      [
        'APPROVED',
        'El documento está aprobado y no puede modificarse. Solo un administrador puede corregir sus metadatos indicando un motivo.',
      ],
      ['ARCHIVED', 'El documento está archivado y no puede modificarse.'],
    ] as const)('EDITOR en %s ve "Bloqueado" y el motivo', async (status, message) => {
      const { notice } = await render(detail(status), author);
      expect(notice()?.querySelector('.alert__title')?.textContent).toBe('Bloqueado');
      expect(notice()?.textContent).toContain(message);
      expect(notice()?.querySelector('.alert__icon')?.textContent?.trim()).toBe('lock');
    });

    it('un READER también ve el aviso', async () => {
      const { notice } = await render(detail('ARCHIVED'), reader);
      expect(notice()?.textContent).toContain('Bloqueado');
    });

    it('ADMIN en Aprobado ve el texto adaptado, sin "Bloqueado"', async () => {
      const { notice, editButton } = await render(detail('APPROVED'));
      expect(notice()?.querySelector('.alert__title')?.textContent).toBe('Documento aprobado');
      expect(notice()?.textContent).toContain(
        'El archivo no puede modificarse. Puede corregir sus metadatos indicando un motivo del cambio.',
      );
      expect(notice()?.textContent).not.toContain('Bloqueado');
      expect(editButton()).toBeDefined();
    });

    it('ADMIN en revisión ve "Bloqueado"', async () => {
      const { notice } = await render(detail('IN_REVIEW'));
      expect(notice()?.querySelector('.alert__title')?.textContent).toBe('Bloqueado');
    });

    it('el aviso aparece tras enviar y cambia tras aprobar, sin recargar (US2-7)', async () => {
      const results: unknown[] = [
        {
          kind: 'submitted',
          response: {
            id: 5,
            workflowStatus: 'IN_REVIEW',
            cycleNumber: 1,
            submittedAt: '2026-11-29T10:15:30',
            message: 'Documento enviado a revisión',
          },
        } satisfies SubmitForReviewDialogResult,
      ];
      open = vi.fn(() => ({ afterClosed: () => of(results.shift()) }));
      const { fixture, notice, button } = await render(detail('DRAFT'), author);
      expect(notice()).toBeNull();

      button('Enviar a revisión')!.click();
      await fixture.whenStable();
      expect(notice()?.textContent).toContain('en revisión');

      // Un aprobador (otra sesión) lo aprueba: la ficha recibe el estado por la respuesta del diálogo.
      fixture.componentInstance['metadata'].update(
        (m) => m && { ...m, workflowStatus: 'APPROVED' as const },
      );
      await fixture.whenStable();
      expect(notice()?.textContent).toContain('aprobado');
      expect(getById).toHaveBeenCalledTimes(1);
    });
  });
});

describe('DocumentDetailComponent: conflicto al editar (HU-40)', () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;

  afterEach(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  it('si la edición se rechaza por el estado, recarga la ficha con su estado real', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    const getById = vi.fn(() => of(detail('DRAFT')));
    const open = vi.fn(() => ({ afterClosed: () => of({ kind: 'conflict' }) }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: DocumentsService,
          useValue: { getById, getViewBlob: () => of(new Blob(['x'])) },
        },
        { provide: AuthService, useValue: { currentUser: signal(user) } },
        {
          provide: NotificationService,
          useValue: { error: vi.fn(), success: vi.fn(), httpError: vi.fn() },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } },
        },
      ],
    });
    TestBed.overrideComponent(DocumentDetailComponent, {
      add: { providers: [{ provide: MatDialog, useValue: { open } }] },
    });
    const fixture = TestBed.createComponent(DocumentDetailComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    getById.mockReturnValue(of(detail('IN_REVIEW')));

    Array.from(el.querySelectorAll<HTMLButtonElement>('.header-actions button'))
      .find((b) => b.textContent?.includes('Editar metadatos'))!
      .click();
    await fixture.whenStable();

    expect(getById).toHaveBeenCalledTimes(2);
    expect(el.querySelector('app-alert.doc-detail__lock')?.textContent).toContain('en revisión');
    expect(el.textContent).not.toContain('Editar metadatos');
  });
});
