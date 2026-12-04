import type { Page } from '@playwright/test';
import { DOCUMENTS, expect, test } from './support/fixtures';

test.describe('Documentos', () => {
  test.beforeEach(async ({ page, loginAs }) => {
    await loginAs('ADMIN');
    await page.goto('/documents');
    await expect(page.getByText('Mostrando 1–10 de 12 documentos')).toBeVisible();
  });

  test('lista la primera página', async ({ page }) => {
    await expect(page.locator('table').getByText('Documento 1', { exact: true })).toBeVisible();
    await expect(page.locator('table').getByText('Documento 11', { exact: true })).toHaveCount(0);
  });

  test('busca por texto', async ({ page }) => {
    const request = page.waitForRequest((r) => new URL(r.url()).searchParams.get('q') === 'acta');
    await page.getByLabel('Campo de búsqueda de documentos').fill('acta');
    await page.getByLabel('Campo de búsqueda de documentos').press('Enter');
    await request;

    await expect(page.getByText('Se encontró 1 documento para "acta"')).toBeVisible();
    await expect(page.locator('table').getByText('Acta de consejo directivo')).toBeVisible();
  });

  test('pagina a la segunda página', async ({ page }) => {
    await page.getByRole('button', { name: 'Página 2' }).click();

    await expect(page.getByText('Mostrando 11–12 de 12 documentos')).toBeVisible();
    await expect(page.locator('table').getByText('Documento 11', { exact: true })).toBeVisible();
  });

  // D35: el título es un enlace (se puede abrir en otra pestaña), no un botón con router.navigate.
  test('abre el detalle de un documento desde el título', async ({ page }) => {
    const title = page.locator('table').getByRole('link', { name: 'Documento 1', exact: true });
    await expect(title).toHaveAttribute('href', '/documents/1');
    await title.click();

    await expect(page).toHaveURL(/\/documents\/1$/);
    await expect(page.getByRole('heading', { name: 'Documento 1', level: 1 })).toBeVisible();
  });

  // El snackbar y el toast se cargan con el primer aviso (Fase 4, tarea 4.10): este flujo comprueba
  // que el toast se sigue mostrando.
  test('muestra un toast si falla la descarga', async ({ page }) => {
    await page.route('**/api/documents/*/download', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Error de almacenamiento' }),
      }),
    );

    await page
      .locator('table')
      .getByRole('button', { name: 'Descargar documento Documento 1', exact: true })
      .click();

    const toast = page.locator('app-toast');
    await expect(toast.getByText('No se pudo descargar el documento')).toBeVisible();
    await expect(toast.getByText('Error de almacenamiento')).toBeVisible();
  });

  test('el diálogo de subida valida los campos obligatorios', async ({ page }) => {
    await page.getByRole('button', { name: 'Subir documento' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Subir documento' })).toBeVisible();

    await dialog.getByRole('button', { name: 'Cargar documento' }).click();

    await expect(dialog.getByText('Seleccione un archivo para continuar.')).toBeVisible();
    await expect(dialog.getByText('El título es obligatorio.')).toBeVisible();
  });

  // HU-33: los fixtures tienen Actas con "Requiere aprobación" y Matrículas sin ella.
  test('el diálogo de subida avisa si la categoría requiere aprobación', async ({ page }) => {
    await page.getByRole('button', { name: 'Subir documento' }).click();
    const dialog = page.getByRole('dialog');
    const notice = dialog.getByText(
      'Los documentos de esta categoría requieren aprobación. Se guardará como borrador y deberá enviarlo a revisión.',
    );
    const category = dialog.getByRole('combobox', { name: 'Categoría' });

    await category.click();
    await page.getByRole('option', { name: 'Actas' }).click();
    await expect(notice).toBeVisible();

    await category.click();
    await page.getByRole('option', { name: 'Matrículas' }).click();
    await expect(notice).toBeHidden();
  });

  // R11 (corregido en la Fase 3, tarea 3.6): `new Date('YYYY-MM-DD')` se interpretaba en UTC y, en
  // Colombia (UTC-5), la fecha del documento se mostraba un día antes. El pipe `date` la interpreta
  // como fecha local.
  test('R11: muestra la fecha del documento sin desfase horario', async ({ page }) => {
    await page.locator('table').getByRole('link', { name: 'Ver documento' }).first().click();
    // Esperar a la ficha: el listado muestra la misma fecha en todas sus filas y el `getByText`
    // fallaba por modo estricto si se evaluaba antes de navegar (test intermitente).
    await expect(page).toHaveURL(/\/documents\/\d+$/);
    await expect(page.getByText('01/03/2026')).toBeVisible({ timeout: 2000 });
  });
});

// HU-42: estado del flujo en el listado, filtro y acceso denegado. Las respuestas que difieren del
// simulador general se registran en cada test con `page.route` (gana la última ruta registrada).
test.describe('Documentos: estado del flujo (HU-42)', () => {
  test.beforeEach(async ({ loginAs }) => {
    await loginAs('ADMIN');
  });

  test('muestra la etiqueta de estado del flujo', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('/api/documents'),
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            totalDocuments: 2,
            totalPages: 1,
            currentPage: 1,
            pageSize: 10,
            searchTerm: null,
            activeFilters: null,
            documents: [
              { ...DOCUMENTS[0], workflowStatus: 'IN_REVIEW' },
              { ...DOCUMENTS[1], workflowStatus: 'NOT_REQUIRED' },
            ],
          }),
        }),
    );
    await page.goto('/documents');

    const rows = page.locator('table tbody tr');
    await expect(rows.nth(0).getByText('En revisión')).toBeVisible();
    await expect(rows.nth(1).locator('app-workflow-status-badge .workflow-badge')).toHaveCount(0);
  });

  test('filtra por estado del flujo', async ({ page }) => {
    await page.goto('/documents');
    await expect(page.getByText('Mostrando 1–10 de 12 documentos')).toBeVisible();

    await page.getByRole('button', { name: /Filtros/ }).click();
    await page.getByRole('combobox', { name: 'Estado del flujo' }).click();
    await page.getByRole('option', { name: 'En revisión' }).click();

    const filtered = page.waitForRequest(
      (r) => new URL(r.url()).searchParams.get('workflowStatus') === 'IN_REVIEW',
    );
    await page.getByRole('button', { name: 'Aplicar filtros' }).click();
    await filtered;

    const chips = page.getByRole('region', { name: 'Filtros activos' });
    await expect(chips.getByText('Estado del flujo:')).toBeVisible();
    await expect(chips.getByText('En revisión')).toBeVisible();

    const unfiltered = page.waitForRequest(
      (r) =>
        new URL(r.url()).pathname.endsWith('/api/documents') &&
        !new URL(r.url()).searchParams.has('workflowStatus'),
    );
    await chips.getByRole('button', { name: 'Eliminar filtro Estado del flujo' }).click();
    await unfiltered;
  });

  test('muestra acceso denegado al abrir un documento sin permiso', async ({ page }) => {
    await page.route('**/api/documents/3', (route) =>
      route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'No tiene permisos para acceder a este documento' }),
      }),
    );
    await page.goto('/documents/3');

    await expect(page.getByRole('heading', { name: 'Acceso denegado', level: 1 })).toBeVisible();
    await expect(page.getByText('No tiene permisos para acceder a este documento.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver a documentos' })).toHaveAttribute(
      'href',
      '/documents',
    );
    await expect(page.getByText('Verifique su conexión')).toHaveCount(0);
  });

  test('avisa si la descarga se rechaza por permisos', async ({ page }) => {
    await page.route('**/api/documents/*/download', (route) =>
      route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'No tiene permisos para acceder a este documento' }),
      }),
    );
    await page.goto('/documents');
    await page
      .locator('table')
      .getByRole('button', { name: 'Descargar documento Documento 1', exact: true })
      .click();

    const toast = page.locator('app-toast');
    await expect(toast.getByText('No se pudo descargar el documento')).toBeVisible();
    await expect(toast.getByText('No tiene permisos para acceder a este documento.')).toBeVisible();
  });
});

// HU-35: envío a revisión desde la ficha y el listado. El documento 3 (Acta de consejo directivo)
// lo subió el usuario de la sesión (id 1); cada test simula su estado y el POST de envío.
test.describe('Documentos: envío a revisión (HU-35)', () => {
  const doc = DOCUMENTS[2];
  const detailBody = (workflowStatus: string, submittedAt: string | null = null) => ({
    ...doc,
    workflowStatus,
    submittedAt,
    description: 'Documento de prueba',
    category: { id: 1, name: doc.category },
    originalFileName: `${doc.title}.png`,
    uploadedBy: { id: doc.uploadedById, fullName: doc.uploadedBy },
  });
  const submitted = {
    id: doc.id,
    workflowStatus: 'IN_REVIEW',
    cycleNumber: 1,
    submittedAt: '2026-09-23T10:15:30',
    message: 'Documento enviado a revisión',
  };

  test.beforeEach(async ({ loginAs }) => {
    await loginAs('ADMIN');
  });

  test('envía un borrador a revisión desde la ficha', async ({ page }) => {
    await page.route(`**/api/documents/${doc.id}`, (route) =>
      route.fulfill({ json: detailBody('DRAFT') }),
    );
    let body: unknown;
    await page.route(`**/api/documents/${doc.id}/submit`, (route) => {
      body = route.request().postDataJSON();
      return route.fulfill({ json: submitted });
    });
    await page.goto(`/documents/${doc.id}`);

    await page.getByRole('button', { name: 'Enviar a revisión' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('¿Enviar a revisión?')).toBeVisible();
    await dialog.getByLabel(/Nota para el revisor/).fill('Revisar la lista de asistentes.');
    await dialog.getByRole('button', { name: 'Enviar a revisión' }).click();

    await expect(page.locator('app-toast').getByText('Documento enviado a revisión')).toBeVisible();
    await expect(page.locator('app-page-header').getByText('En revisión')).toBeVisible();
    await expect(page.locator('.meta-list').getByText('Enviado a revisión')).toBeVisible();
    await expect(page.locator('.meta-list').getByText('23/09/2026, 10:15 a. m.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enviar a revisión' })).toHaveCount(0);
    expect(body).toEqual({ note: 'Revisar la lista de asistentes.' });
  });

  test('envía un borrador a revisión desde el listado', async ({ page }) => {
    let status = 'DRAFT';
    const listRequests: URL[] = [];
    await page.route(
      (url) => url.pathname.endsWith('/api/documents'),
      (route) => {
        listRequests.push(new URL(route.request().url()));
        return route.fulfill({
          json: {
            totalDocuments: 1,
            totalPages: 1,
            currentPage: 1,
            pageSize: 10,
            searchTerm: 'acta',
            activeFilters: null,
            documents: [{ ...doc, workflowStatus: status }],
          },
        });
      },
    );
    let body: unknown;
    await page.route(`**/api/documents/${doc.id}/submit`, (route) => {
      body = route.request().postDataJSON();
      status = 'IN_REVIEW';
      return route.fulfill({ json: submitted });
    });
    await page.goto('/documents');
    await page.getByLabel('Campo de búsqueda de documentos').fill('acta');
    await page.getByLabel('Campo de búsqueda de documentos').press('Enter');
    await expect.poll(() => listRequests.at(-1)?.searchParams.get('q')).toBe('acta');

    const sendButton = page
      .locator('table')
      .getByRole('button', { name: `Enviar a revisión: ${doc.title}` });
    await sendButton.click();
    await page.getByRole('dialog').getByRole('button', { name: 'Enviar a revisión' }).click();

    await expect(page.locator('app-toast').getByText('Documento enviado a revisión')).toBeVisible();
    await expect(page.locator('table tbody tr').getByText('En revisión')).toBeVisible();
    await expect(sendButton).toHaveCount(0);
    expect(body).toEqual({ note: null });
    expect(listRequests.at(-1)?.searchParams.get('q')).toBe('acta');
  });

  test('recarga la ficha si el documento ya no está en borrador', async ({ page }) => {
    let status = 'DRAFT';
    await page.route(`**/api/documents/${doc.id}`, (route) =>
      route.fulfill({
        json: detailBody(status, status === 'IN_REVIEW' ? submitted.submittedAt : null),
      }),
    );
    await page.route(`**/api/documents/${doc.id}/submit`, (route) => {
      status = 'IN_REVIEW';
      return route.fulfill({
        status: 409,
        json: { message: 'El documento ya no está en borrador. Actualice la pantalla' },
      });
    });
    await page.goto(`/documents/${doc.id}`);

    await page.getByRole('button', { name: 'Enviar a revisión' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Enviar a revisión' }).click();

    const toast = page.locator('app-toast');
    await expect(toast.getByText('No se pudo enviar a revisión')).toBeVisible();
    await expect(
      toast.getByText(
        'El documento ya no está en borrador. La pantalla se actualizó con su estado actual.',
      ),
    ).toBeVisible();
    await expect(page.locator('app-page-header').getByText('En revisión')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enviar a revisión' })).toHaveCount(0);
  });
});

// HU-37: aprobación desde la ficha. El servidor indica con `canApprove` si el usuario de la sesión
// puede aprobar; cada test simula el estado del documento y el POST de aprobación.
test.describe('Documentos: aprobación (HU-37)', () => {
  const doc = DOCUMENTS[2];
  const detailBody = (workflowStatus: string, canApprove: boolean) => ({
    ...doc,
    workflowStatus,
    canApprove,
    submittedAt: workflowStatus === 'IN_REVIEW' ? '2026-09-23T10:15:30' : null,
    description: 'Documento de prueba',
    category: { id: 1, name: doc.category },
    originalFileName: `${doc.title}.png`,
    uploadedBy: { id: 99, fullName: 'Luis Rojas' },
  });
  const approved = {
    id: doc.id,
    workflowStatus: 'APPROVED',
    cycleNumber: 1,
    approvedBy: 1,
    approvedAt: '2026-09-24T09:40:12',
    comment: 'Conforme con el acta física.',
    fileHash: null,
    fileHashNote: 'Sin hash disponible',
    message: 'Documento aprobado',
  };
  const approveButton = (page: Page) => page.getByRole('button', { name: 'Aprobar', exact: true });

  test.beforeEach(async ({ loginAs }) => {
    await loginAs('ADMIN');
  });

  test('aprueba un documento en revisión desde la ficha', async ({ page }) => {
    await page.route(`**/api/documents/${doc.id}`, (route) =>
      route.fulfill({ json: detailBody('IN_REVIEW', true) }),
    );
    let body: unknown;
    await page.route(`**/api/documents/${doc.id}/approve`, (route) => {
      body = route.request().postDataJSON();
      return route.fulfill({ json: approved });
    });
    await page.goto(`/documents/${doc.id}`);

    await approveButton(page).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('¿Aprobar el documento?')).toBeVisible();
    await dialog.getByLabel(/Comentario/).fill('Conforme con el acta física.');
    await dialog.getByRole('button', { name: 'Aprobar', exact: true }).click();

    await expect(page.locator('app-toast').getByText('Documento aprobado')).toBeVisible();
    await expect(page.locator('app-page-header').getByText('Aprobado')).toBeVisible();
    await expect(approveButton(page)).toHaveCount(0);
    expect(body).toEqual({ comment: 'Conforme con el acta física.' });
  });

  test('recarga la ficha si otro usuario ya procesó el documento', async ({ page }) => {
    let status = 'IN_REVIEW';
    await page.route(`**/api/documents/${doc.id}`, (route) =>
      route.fulfill({ json: detailBody(status, status === 'IN_REVIEW') }),
    );
    await page.route(`**/api/documents/${doc.id}/approve`, (route) => {
      status = 'APPROVED';
      return route.fulfill({
        status: 409,
        json: { message: 'El documento ya fue procesado por otro usuario. Actualice la pantalla' },
      });
    });
    await page.goto(`/documents/${doc.id}`);

    await approveButton(page).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Aprobar', exact: true }).click();

    const toast = page.locator('app-toast');
    await expect(toast.getByText('No se pudo aprobar el documento')).toBeVisible();
    await expect(
      toast.getByText(
        'El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual.',
      ),
    ).toBeVisible();
    await expect(page.locator('app-page-header').getByText('Aprobado')).toBeVisible();
    await expect(approveButton(page)).toHaveCount(0);
  });
});

test.describe('Documentos: devolución con observaciones (HU-38)', () => {
  const doc = DOCUMENTS[2];
  const detailBody = (workflowStatus: string, canApprove: boolean) => ({
    ...doc,
    workflowStatus,
    canApprove,
    submittedAt: workflowStatus === 'IN_REVIEW' ? '2026-09-23T10:15:30' : null,
    description: 'Documento de prueba',
    category: { id: 1, name: doc.category },
    originalFileName: `${doc.title}.png`,
    uploadedBy: { id: 99, fullName: 'Luis Rojas' },
  });
  const COMMENT = 'Falta la firma del rector en la página 2.';
  const returned = {
    id: doc.id,
    workflowStatus: 'DRAFT',
    cycleNumber: 1,
    returnedBy: 1,
    returnedAt: '2026-09-24T09:40:12',
    comment: COMMENT,
    message: 'Documento devuelto al autor con sus observaciones',
  };
  const returnButton = (page: Page) =>
    page.getByRole('button', { name: 'Devolver con observaciones', exact: true });

  test.beforeEach(async ({ loginAs }) => {
    await loginAs('ADMIN');
  });

  test('devuelve un documento en revisión desde la ficha', async ({ page }) => {
    await page.route(`**/api/documents/${doc.id}`, (route) =>
      route.fulfill({ json: detailBody('IN_REVIEW', true) }),
    );
    const bodies: unknown[] = [];
    await page.route(`**/api/documents/${doc.id}/return`, (route) => {
      bodies.push(route.request().postDataJSON());
      return route.fulfill({ json: returned });
    });
    await page.goto(`/documents/${doc.id}`);

    await returnButton(page).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('¿Devolver el documento?')).toBeVisible();
    const field = dialog.getByLabel(/Observaciones/);
    const confirm = dialog.getByRole('button', { name: 'Devolver', exact: true });

    await field.fill('Revisar');
    await confirm.click();
    await expect(
      dialog.getByText('Las observaciones deben tener al menos 10 caracteres.'),
    ).toBeVisible();
    expect(bodies).toHaveLength(0);

    await field.fill(`  ${COMMENT}  `);
    await confirm.click();

    await expect(
      page.locator('app-toast').getByText('Documento devuelto al autor con sus observaciones'),
    ).toBeVisible();
    await expect(page.locator('app-page-header').getByText('Borrador')).toBeVisible();
    await expect(returnButton(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Aprobar', exact: true })).toHaveCount(0);
    expect(bodies).toEqual([{ comment: COMMENT }]);
  });

  test('recarga la ficha si otro usuario ya procesó el documento', async ({ page }) => {
    let status = 'IN_REVIEW';
    await page.route(`**/api/documents/${doc.id}`, (route) =>
      route.fulfill({ json: detailBody(status, status === 'IN_REVIEW') }),
    );
    await page.route(`**/api/documents/${doc.id}/return`, (route) => {
      status = 'APPROVED';
      return route.fulfill({
        status: 409,
        json: { message: 'El documento ya fue procesado por otro usuario. Actualice la pantalla' },
      });
    });
    await page.goto(`/documents/${doc.id}`);

    await returnButton(page).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/Observaciones/).fill(COMMENT);
    await dialog.getByRole('button', { name: 'Devolver', exact: true }).click();

    const toast = page.locator('app-toast');
    await expect(toast.getByText('No se pudo devolver el documento')).toBeVisible();
    await expect(
      toast.getByText(
        'El documento ya fue procesado por otro usuario. La pantalla se actualizó con su estado actual.',
      ),
    ).toBeVisible();
    await expect(page.locator('app-page-header').getByText('Aprobado')).toBeVisible();
    await expect(returnButton(page)).toHaveCount(0);
  });
});

test.describe('Documentos: restricciones por estado (HU-40)', () => {
  const doc = DOCUMENTS[2];
  const detailBody = (workflowStatus: string) => ({
    ...doc,
    workflowStatus,
    description: 'Documento de prueba',
    category: { id: 1, name: doc.category },
    originalFileName: `${doc.title}.png`,
    uploadedBy: { id: doc.uploadedById, fullName: doc.uploadedBy },
  });
  const REASON = 'Se corrige el título digitado mal.';
  const lockNotice = (page: Page) => page.locator('app-alert.doc-detail__lock');
  const editButton = (page: Page) => page.getByRole('button', { name: 'Editar metadatos' });

  /** Listado con un único documento en el estado que devuelva `status()`. */
  const routeList = (page: Page, status: () => string) =>
    page.route(
      (url) => url.pathname.endsWith('/api/documents'),
      (route) =>
        route.fulfill({
          json: {
            totalDocuments: 1,
            totalPages: 1,
            currentPage: 1,
            pageSize: 10,
            searchTerm: null,
            activeFilters: null,
            documents: [{ ...doc, workflowStatus: status() }],
          },
        }),
    );

  test.beforeEach(async ({ loginAs }) => {
    await loginAs('ADMIN');
  });

  test('un documento en revisión no ofrece editar ni eliminar y explica el bloqueo', async ({
    page,
  }) => {
    await page.route(`**/api/documents/${doc.id}`, (route) =>
      route.fulfill({ json: detailBody('IN_REVIEW') }),
    );
    await page.goto(`/documents/${doc.id}`);

    await expect(lockNotice(page).getByText('Bloqueado')).toBeVisible();
    await expect(
      lockNotice(page).getByText('El documento está en revisión y no puede modificarse.'),
    ).toBeVisible();
    await expect(editButton(page)).toHaveCount(0);

    await routeList(page, () => 'IN_REVIEW');
    await page.goto('/documents');
    const row = page.locator('table tbody tr').first();
    await expect(row.getByText('En revisión')).toBeVisible();
    await expect(row.getByRole('button', { name: 'Editar documento' })).toHaveCount(0);
    await expect(row.getByRole('button', { name: 'Eliminar documento' })).toHaveCount(0);
  });

  test('el ADMIN corrige un documento aprobado indicando el motivo', async ({ page }) => {
    const bodies: Record<string, unknown>[] = [];
    await page.route(`**/api/documents/${doc.id}`, (route) => {
      if (route.request().method() === 'PUT') {
        bodies.push(route.request().postDataJSON());
        return route.fulfill({
          json: {
            id: doc.id,
            title: 'Acta de consejo directivo revisada',
            category: doc.category,
            responsibleArea: doc.responsibleArea,
            documentDate: doc.documentDate,
            description: 'Documento de prueba',
            sensitivityLevel: 'INTERNAL',
            workflowStatus: 'APPROVED',
            message: 'Documento actualizado exitosamente',
          },
        });
      }
      return route.fulfill({ json: detailBody('APPROVED') });
    });
    await page.goto(`/documents/${doc.id}`);

    await expect(lockNotice(page).getByText('Documento aprobado')).toBeVisible();
    await editButton(page).click();
    const dialog = page.getByRole('dialog');
    await expect(
      dialog.getByText('Este documento está aprobado. El cambio quedará registrado', {
        exact: false,
      }),
    ).toBeVisible();
    await dialog.getByLabel('Título del documento').fill('Acta de consejo directivo revisada');
    const save = dialog.getByRole('button', { name: 'Guardar cambios' });

    await save.click();
    await expect(dialog.getByText('Debe indicar el motivo del cambio.')).toBeVisible();
    expect(bodies).toHaveLength(0);

    await dialog.getByLabel(/Motivo del cambio/).fill(`  ${REASON}  `);
    await save.click();

    await expect(page.locator('app-toast').getByText('Metadatos actualizados')).toBeVisible();
    expect(bodies).toHaveLength(1);
    expect(bodies[0].changeReason).toBe(REASON);
    expect(bodies[0].title).toBe('Acta de consejo directivo revisada');
  });

  test('recarga la ficha si el documento cambió de estado al editar', async ({ page }) => {
    let status = 'DRAFT';
    await page.route(`**/api/documents/${doc.id}`, (route) => {
      if (route.request().method() === 'PUT') {
        status = 'IN_REVIEW';
        return route.fulfill({
          status: 409,
          json: { message: 'El documento está en revisión y no puede modificarse' },
        });
      }
      return route.fulfill({ json: detailBody(status) });
    });
    await page.goto(`/documents/${doc.id}`);

    await editButton(page).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Guardar cambios' }).click();

    const toast = page.locator('app-toast');
    await expect(toast.getByText('No se pudieron guardar los cambios')).toBeVisible();
    await expect(
      toast.getByText(
        'El documento cambió de estado y ya no puede modificarse. La pantalla se actualizó con su estado actual.',
      ),
    ).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('app-page-header').getByText('En revisión')).toBeVisible();
    await expect(lockNotice(page).getByText('Bloqueado')).toBeVisible();
    await expect(editButton(page)).toHaveCount(0);
  });

  test('recarga el listado si el documento ya no se puede eliminar', async ({ page }) => {
    let status = 'DRAFT';
    await routeList(page, () => status);
    await page.route(`**/api/documents/${doc.id}`, (route) => {
      if (route.request().method() === 'DELETE') {
        status = 'IN_REVIEW';
        return route.fulfill({
          status: 409,
          json: {
            message: 'Solo se pueden eliminar documentos en borrador o sin flujo de aprobación',
          },
        });
      }
      return route.fallback();
    });
    await page.goto('/documents');

    const row = page.locator('table tbody tr').first();
    await row.getByRole('button', { name: 'Eliminar documento' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('#delete-confirmation-input').fill('ELIMINAR');
    await dialog.getByRole('button', { name: 'Sí, eliminar documento' }).click();

    const toast = page.locator('app-toast');
    await expect(toast.getByText('No se pudo eliminar el documento')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(row.getByText('En revisión')).toBeVisible();
    await expect(row.getByRole('button', { name: 'Eliminar documento' })).toHaveCount(0);
  });
});
