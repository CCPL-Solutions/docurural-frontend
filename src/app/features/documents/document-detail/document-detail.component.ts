import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { EMPTY, Observable, Subject, catchError, switchMap, tap } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '@core/services/auth.service';
import { DocumentDownloadService } from '@core/services/document-download.service';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import { DocumentDetailResponse, isPreviewableFormat } from '@core/models/document-detail.model';
import { DOCUMENT_FORMAT_LABELS } from '@core/models/document-format.model';
import { formatFileSize } from '@shared/utils/file-size';
import {
  canApproveDocument,
  canEditDocumentMetadata,
  canSubmitForReview,
  isAdmin,
} from '@core/auth/permissions';
import { isEditLockedStatus } from '@core/models/workflow-status.model';
import { ButtonVariant } from '@shared/components/button/button.component';
import { DATE_FORMAT, DATE_TIME_FORMAT } from '@shared/utils/date-formats';
import { userInitials } from '@shared/utils/user-initials';
import {
  EditDocumentMetadataDialogComponent,
  EditDocumentMetadataDialogData,
  EditDocumentMetadataDialogResult,
} from '../dialogs/edit-document-metadata-dialog/edit-document-metadata-dialog.component';
import {
  SubmitForReviewDialogComponent,
  SubmitForReviewDialogData,
  SubmitForReviewDialogResult,
} from '../dialogs/submit-for-review-dialog/submit-for-review-dialog.component';
import {
  ApproveDocumentDialogComponent,
  ApproveDocumentDialogData,
  ApproveDocumentDialogResult,
} from '../dialogs/approve-document-dialog/approve-document-dialog.component';
import {
  ReturnDocumentDialogComponent,
  ReturnDocumentDialogData,
  ReturnDocumentDialogResult,
} from '../dialogs/return-document-dialog/return-document-dialog.component';
import { DialogDocumentSummary } from '../dialogs/dialog-document-card/dialog-document-card.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { AlertComponent } from '@shared/components/alert/alert.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconButtonComponent } from '@shared/components/icon-button/icon-button.component';
import { DocumentFormatIconComponent } from '@shared/components/document-format-icon/document-format-icon.component';
import { CategoryPillComponent } from '@shared/components/category-pill/category-pill.component';
import { SensitivityBadgeComponent } from '@shared/sensitivity/sensitivity-badge.component';
import { WorkflowStatusBadgeComponent } from '@shared/workflow/workflow-status-badge.component';
import { DatePipe } from '@angular/common';
import { DIALOG_LG, DIALOG_MD } from '@shared/ui/dialog-sizes';

type ErrorKind = 'not-found' | 'forbidden' | 'file-missing' | 'network';

/** Aviso de la ficha cuando el estado del flujo bloquea la edición (HU-40). */
interface LockNotice {
  title: string;
  message: string;
}

@Component({
  selector: 'app-document-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    MatDialogModule,
    MatIconModule,
    MatProgressSpinnerModule,
    PageHeaderComponent,
    AlertComponent,
    EmptyStateComponent,
    ButtonComponent,
    IconButtonComponent,
    DocumentFormatIconComponent,
    CategoryPillComponent,
    SensitivityBadgeComponent,
    WorkflowStatusBadgeComponent,
  ],
  templateUrl: './document-detail.component.html',
  styleUrl: './document-detail.component.scss',
})
export class DocumentDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly docService = inject(DocumentsService);
  private readonly notifications = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly downloads = inject(DocumentDownloadService);
  private readonly destroyRef = inject(DestroyRef);

  private docId = NaN;

  /**
   * Cada emisión carga los metadatos y, si se puede previsualizar, el archivo. `switchMap` cancela
   * la carga anterior (al recargar tras editar) y `takeUntilDestroyed`, la pendiente al salir: una
   * respuesta tardía ya no crea un object URL que nadie revoca (R3).
   */
  private readonly load$ = new Subject<number>();

  protected readonly imageContainer = viewChild<ElementRef<HTMLElement>>('imageContainer');

  protected readonly loadingMetadata = signal(true);
  protected readonly loadingBlob = signal(false);
  protected readonly metadata = signal<DocumentDetailResponse | null>(null);
  protected readonly objectUrl = signal<string | null>(null);
  protected readonly errorKind = signal<ErrorKind | null>(null);
  protected readonly zoomLevel = signal(1);

  protected readonly safeUrl = computed(() => {
    const url = this.objectUrl();
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });

  protected readonly formatLabel = computed(() => {
    const meta = this.metadata();
    return meta ? DOCUMENT_FORMAT_LABELS[meta.fileFormat] : '';
  });

  protected readonly noPreviewDescription = computed(
    () =>
      $localize`:@@documents.detail.noPreview.description:Los archivos ${this.formatLabel()}:format: se pueden descargar pero no se previsualizan en el navegador.`,
  );

  protected readonly loadingTitle = $localize`:@@documents.detail.loading:Cargando documento…`;

  /** Título de la cabecera: el del documento o, si no se puede ver, "Acceso denegado" (HU-42). */
  protected readonly headerTitle = computed(() => {
    const title = this.metadata()?.title;
    if (title) return title;
    return this.errorKind() === 'forbidden'
      ? $localize`:@@documents.detail.forbidden.title:Acceso denegado`
      : this.loadingTitle;
  });

  protected readonly downloading = computed(() => {
    const meta = this.metadata();
    return meta !== null && this.downloads.isDownloading(meta.id);
  });

  protected readonly zoomPercent = computed(() => Math.round(this.zoomLevel() * 100));

  /** Regla de HU-13 más el estado del flujo: nadie en revisión ni archivado, solo ADMIN aprobado (HU-40). */
  protected readonly canEdit = computed(() => {
    const meta = this.metadata();
    const user = this.auth.currentUser();
    if (!meta || !user) return false;
    return canEditDocumentMetadata(user.role, user.id, meta.uploadedBy.id, meta.workflowStatus);
  });

  /** El autor (ADMIN o EDITOR) o un ADMIN envían el borrador a revisión (HU-35). */
  protected readonly canSubmit = computed(() => {
    const meta = this.metadata();
    const user = this.auth.currentUser();
    if (!meta || !user) return false;
    return canSubmitForReview(user.role, user.id, meta.uploadedBy.id, meta.workflowStatus);
  });

  /**
   * Lo decide el servidor (`canApprove`); la ficha solo lo obedece. Controla "Aprobar" (HU-37) y
   * "Devolver con observaciones" (HU-38): una sola condición para que nunca aparezca una sin la otra.
   */
  protected readonly canApprove = computed(() => {
    const meta = this.metadata();
    return meta !== null && canApproveDocument(meta);
  });

  /**
   * Mientras se ofrece enviar o aprobar (nunca a la vez), esa es la acción principal y Descargar
   * pasa a secundario.
   */
  protected readonly downloadVariant = computed<ButtonVariant>(() =>
    this.canSubmit() || this.canApprove() ? 'secondary' : 'primary',
  );

  /**
   * Aviso "Bloqueado" con el motivo según el estado (HU-40, criterio 9). En Aprobado, el ADMIN ve
   * en cambio que puede corregir los metadatos con un motivo. Sin flujo y Borrador: sin aviso. Al
   * derivar de `metadata()`, cambia solo tras enviar, aprobar o devolver.
   */
  protected readonly lockNotice = computed<LockNotice | null>(() => {
    const status = this.metadata()?.workflowStatus;
    if (!isEditLockedStatus(status)) return null;
    if (status === 'APPROVED' && isAdmin(this.auth.currentUser()?.role)) {
      return {
        title: $localize`:@@documents.lock.approvedAdmin.title:Documento aprobado`,
        message: $localize`:@@documents.lock.approvedAdmin:El archivo no puede modificarse. Puede corregir sus metadatos indicando un motivo del cambio.`,
      };
    }
    const title = $localize`:@@documents.lock.title:Bloqueado`;
    switch (status) {
      case 'IN_REVIEW':
        return {
          title,
          message: $localize`:@@documents.lock.inReview:El documento está en revisión y no puede modificarse.`,
        };
      case 'APPROVED':
        return {
          title,
          message: $localize`:@@documents.lock.approved:El documento está aprobado y no puede modificarse. Solo un administrador puede corregir sus metadatos indicando un motivo.`,
        };
      default:
        return {
          title,
          message: $localize`:@@documents.lock.archived:El documento está archivado y no puede modificarse.`,
        };
    }
  });

  /** Fecha del envío del ciclo en curso; solo En revisión y si el servidor la informa (FR-006). */
  protected readonly submittedAt = computed(() => {
    const meta = this.metadata();
    return meta?.workflowStatus === 'IN_REVIEW' ? (meta.submittedAt ?? null) : null;
  });

  protected readonly formatFileSize = formatFileSize;
  protected readonly userInitials = userInitials;
  protected readonly dateFormat = DATE_FORMAT;
  protected readonly dateTimeFormat = DATE_TIME_FORMAT;

  constructor() {
    this.destroyRef.onDestroy(() => this.revokeObjectUrl());
  }

  ngOnInit(): void {
    const raw = this.route.snapshot.paramMap.get('id');
    const id = raw ? parseInt(raw, 10) : NaN;

    if (Number.isNaN(id)) {
      this.notifications.error(
        $localize`:@@documents.detail.invalidId.title:Documento inválido`,
        $localize`:@@documents.detail.invalidId.description:El identificador del documento no es válido.`,
      );
      this.router.navigate(['/documents']);
      return;
    }

    this.docId = id;
    this.load$
      .pipe(
        switchMap((docId) =>
          this.fetchMetadata(docId).pipe(
            switchMap((meta) =>
              isPreviewableFormat(meta.fileFormat) ? this.fetchBlob(docId) : EMPTY,
            ),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((blob) => {
        this.revokeObjectUrl();
        this.objectUrl.set(URL.createObjectURL(blob));
        this.loadingBlob.set(false);
      });
    this.load$.next(id);
  }

  protected onEdit(): void {
    const meta = this.metadata();
    if (!meta) return;
    const ref = this.dialog.open<
      EditDocumentMetadataDialogComponent,
      EditDocumentMetadataDialogData,
      EditDocumentMetadataDialogResult
    >(EditDocumentMetadataDialogComponent, {
      data: { document: meta },
      ...DIALOG_LG,
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        // Tras guardar, o si el estado ya no permitía la edición (HU-40), se recarga la ficha.
        if (result?.kind === 'updated' || result?.kind === 'conflict') {
          this.load$.next(this.docId);
        }
      });
  }

  /**
   * Tras el envío, la ficha toma el estado y la fecha de la respuesta sin volver a pedir el archivo
   * (el visor no parpadea). Ante el conflicto se recarga entera: el documento pudo cambiar de
   * estado, dejar de ser visible o eliminarse (HU-35, research R6).
   */
  protected onSendToReview(): void {
    const meta = this.metadata();
    if (!meta) return;
    const ref = this.dialog.open<
      SubmitForReviewDialogComponent,
      SubmitForReviewDialogData,
      SubmitForReviewDialogResult
    >(SubmitForReviewDialogComponent, {
      ...DIALOG_MD,
      data: { document: this.dialogSummary(meta) },
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result?.kind === 'submitted') {
          const { workflowStatus, submittedAt } = result.response;
          this.metadata.update((m) => m && { ...m, workflowStatus, submittedAt });
        } else if (result?.kind === 'conflict') {
          this.load$.next(this.docId);
        }
      });
  }

  /**
   * Tras aprobar, la ficha toma el estado de la respuesta y apaga `canApprove` (la regla del
   * servidor ya no puede cumplirse fuera de En revisión) sin volver a pedir el archivo. Ante el
   * conflicto se recarga entera: otro usuario lo aprobó o lo devolvió (HU-37, research R6).
   */
  protected onApprove(): void {
    const meta = this.metadata();
    if (!meta) return;
    const ref = this.dialog.open<
      ApproveDocumentDialogComponent,
      ApproveDocumentDialogData,
      ApproveDocumentDialogResult
    >(ApproveDocumentDialogComponent, {
      ...DIALOG_MD,
      data: { document: this.dialogSummary(meta) },
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result?.kind === 'approved') {
          const { workflowStatus } = result.response;
          this.metadata.update((m) => m && { ...m, workflowStatus, canApprove: false });
        } else if (result?.kind === 'conflict') {
          this.load$.next(this.docId);
        }
      });
  }

  /**
   * Tras devolver, la ficha toma el estado de la respuesta (Borrador) y apaga `canApprove` sin
   * volver a pedir el archivo. Ante el conflicto se recarga entera: otro usuario lo aprobó o lo
   * devolvió (HU-38, research R6).
   */
  protected onReturn(): void {
    const meta = this.metadata();
    if (!meta) return;
    const ref = this.dialog.open<
      ReturnDocumentDialogComponent,
      ReturnDocumentDialogData,
      ReturnDocumentDialogResult
    >(ReturnDocumentDialogComponent, {
      ...DIALOG_MD,
      data: { document: this.dialogSummary(meta) },
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result?.kind === 'returned') {
          const { workflowStatus } = result.response;
          this.metadata.update((m) => m && { ...m, workflowStatus, canApprove: false });
        } else if (result?.kind === 'conflict') {
          this.load$.next(this.docId);
        }
      });
  }

  protected onDownload(): void {
    const meta = this.metadata();
    if (meta) this.downloads.download(meta);
  }

  protected zoomIn(): void {
    this.zoomLevel.update((z) => Math.min(+(z + 0.25).toFixed(2), 4));
  }

  protected zoomOut(): void {
    this.zoomLevel.update((z) => Math.max(+(z - 0.25).toFixed(2), 0.25));
  }

  protected onFullscreen(): void {
    const el = this.imageContainer()?.nativeElement;
    if (!el) return;
    el.requestFullscreen?.().catch(() => {});
  }

  /** Datos mínimos que muestran los diálogos del flujo (tarjeta del documento). */
  private dialogSummary(meta: DocumentDetailResponse): DialogDocumentSummary {
    return {
      id: meta.id,
      title: meta.title,
      fileFormat: meta.fileFormat,
      fileSizeBytes: meta.fileSizeBytes,
      uploadedByName: meta.uploadedBy.fullName,
    };
  }

  private fetchMetadata(id: number): Observable<DocumentDetailResponse> {
    this.loadingMetadata.set(true);
    this.errorKind.set(null);

    return this.docService.getById(id).pipe(
      tap((res) => {
        this.metadata.set(res);
        this.loadingMetadata.set(false);
      }),
      catchError((err: HttpErrorResponse) => {
        this.loadingMetadata.set(false);
        if (err.status === HttpStatusCode.Forbidden) {
          this.showForbidden();
          return EMPTY;
        }
        if (err.status === HttpStatusCode.NotFound) {
          this.errorKind.set('not-found');
          return EMPTY;
        }
        this.errorKind.set('network');
        this.notifications.httpError(
          err,
          $localize`:@@documents.detail.loadError.title:No se pudo cargar el documento`,
          $localize`:@@common.error.checkConnection:Verifique su conexión e intente nuevamente.`,
        );
        return EMPTY;
      }),
    );
  }

  private fetchBlob(id: number): Observable<Blob> {
    this.loadingBlob.set(true);

    return this.docService.getViewBlob(id).pipe(
      catchError((err: HttpErrorResponse) => {
        this.loadingBlob.set(false);
        if (err.status === HttpStatusCode.Forbidden) {
          this.showForbidden();
          return EMPTY;
        }
        if (err.status === HttpStatusCode.NotFound) {
          this.errorKind.set('file-missing');
          return EMPTY;
        }
        this.errorKind.set('network');
        this.notifications.httpError(
          err,
          $localize`:@@documents.detail.fileLoadError.title:No se pudo cargar el archivo`,
          $localize`:@@common.error.checkConnection:Verifique su conexión e intente nuevamente.`,
        );
        return EMPTY;
      }),
    );
  }

  /**
   * El servidor ya no deja ver el documento (sensibilidad o estado del flujo, HU-42): se ocultan
   * los datos ya cargados y la ficha muestra la pantalla de acceso denegado, sin toast (como el
   * 404, es un estado de negocio y no un fallo de carga).
   */
  private showForbidden(): void {
    this.revokeObjectUrl();
    this.metadata.set(null);
    this.loadingBlob.set(false);
    this.errorKind.set('forbidden');
  }

  private revokeObjectUrl(): void {
    const url = this.objectUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.objectUrl.set(null);
    }
  }
}
