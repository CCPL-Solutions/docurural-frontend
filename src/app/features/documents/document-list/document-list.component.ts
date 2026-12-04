import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  LOCALE_ID,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { EMPTY, Subject, catchError, switchMap } from 'rxjs';
import { RouterLink } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { BreakpointObserver } from '@angular/cdk/layout';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DocumentsService } from '@core/services/documents.service';
import { NotificationService } from '@core/services/notification.service';
import { AuthService } from '@core/services/auth.service';
import { DocumentDownloadService } from '@core/services/document-download.service';
import { Document } from '@core/models/document.model';
import {
  ActiveFiltersDto,
  DocumentSortBy,
  DocumentSortDir,
} from '@core/models/document-list.model';
import {
  DocumentFilters,
  EMPTY_FILTERS,
  FilterChipDescriptor,
  countActiveFilters,
  hasAnyFilter,
} from './document-filters.model';
import { FilterOptionsResponse } from '@core/models/filter-options.model';
import { WORKFLOW_STATUS_LABELS } from '@core/models/workflow-status.model';
import {
  canDeleteDocument,
  canEditDocumentMetadata,
  canSeeUploadedByFilter,
  canSubmitForReview,
  canUploadDocument,
} from '@core/auth/permissions';
import { DATE_FORMAT, DATE_TIME_FORMAT } from '@shared/utils/date-formats';
import { downloadAriaLabel, downloadTooltip } from '@shared/i18n/download-labels';
import { userInitials } from '@shared/utils/user-initials';
import { formatFileSize } from '@shared/utils/file-size';
import {
  UploadDocumentDialogComponent,
  UploadDocumentDialogData,
  UploadDocumentDialogResult,
} from '../dialogs/upload-document-dialog/upload-document-dialog.component';
import {
  UploadDocumentsBatchDialogComponent,
  UploadDocumentsBatchDialogData,
  UploadDocumentsBatchDialogResult,
} from './components/upload-documents-batch-dialog/upload-documents-batch-dialog.component';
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
import { sendToReviewAriaLabel } from '../dialogs/submit-for-review-dialog/submit-for-review-labels';
import {
  DeleteDocumentDialogComponent,
  DeleteDocumentDialogData,
  DeleteDocumentDialogResult,
} from './components/delete-document-dialog/delete-document-dialog.component';
import { DocumentFormatIconComponent } from '@shared/components/document-format-icon/document-format-icon.component';
import { CategoryPillComponent } from '@shared/components/category-pill/category-pill.component';
import { DocumentRowActionsComponent } from './components/document-row-actions.component';
import { DocumentSearchBarComponent } from './components/document-search-bar/document-search-bar.component';
import { DocumentFiltersPanelComponent } from './components/document-filters-panel/document-filters-panel.component';
import { DocumentFilterChipsComponent } from './components/document-filter-chips/document-filter-chips.component';
import { DocumentEmptyResultsComponent } from './components/document-empty-results/document-empty-results.component';
import {
  DocumentFiltersBottomSheetComponent,
  FiltersBottomSheetResult,
} from './components/document-filters-bottom-sheet/document-filters-bottom-sheet.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '@shared/components/button/button.component';
import { IconButtonComponent } from '@shared/components/icon-button/icon-button.component';
import { SortTriggerComponent } from '@shared/components/sort-trigger/sort-trigger.component';
import { SensitivityBadgeComponent } from '@shared/sensitivity/sensitivity-badge.component';
import { WorkflowStatusBadgeComponent } from '@shared/workflow/workflow-status-badge.component';
import { DatePipe, formatDate } from '@angular/common';
import { BREAKPOINT_MD } from '@shared/ui/breakpoints';
import { DIALOG_LG, DIALOG_MD, DIALOG_XL } from '@shared/ui/dialog-sizes';

type SortOption =
  | 'createdAtDesc'
  | 'createdAtAsc'
  | 'titleAsc'
  | 'titleDesc'
  | 'documentDateDesc'
  | 'documentDateAsc';

interface SortOptionConfig {
  value: SortOption;
  label: string;
  sortBy: DocumentSortBy;
  sortDir: DocumentSortDir;
}

const SORT_OPTIONS: SortOptionConfig[] = [
  {
    value: 'createdAtDesc',
    label: $localize`:@@sort.newest:Más recientes`,
    sortBy: 'createdAt',
    sortDir: 'desc',
  },
  {
    value: 'createdAtAsc',
    label: $localize`:@@sort.oldest:Más antiguos`,
    sortBy: 'createdAt',
    sortDir: 'asc',
  },
  {
    value: 'titleAsc',
    label: $localize`:@@sort.titleAsc:Título A–Z`,
    sortBy: 'title',
    sortDir: 'asc',
  },
  {
    value: 'titleDesc',
    label: $localize`:@@sort.titleDesc:Título Z–A`,
    sortBy: 'title',
    sortDir: 'desc',
  },
  {
    value: 'documentDateDesc',
    label: $localize`:@@sort.documentDateDesc:Fecha doc. más reciente`,
    sortBy: 'documentDate',
    sortDir: 'desc',
  },
  {
    value: 'documentDateAsc',
    label: $localize`:@@sort.documentDateAsc:Fecha doc. más antigua`,
    sortBy: 'documentDate',
    sortDir: 'asc',
  },
];

const PAGE_SIZE = 10;

@Component({
  selector: 'app-document-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    MatDialogModule,
    MatBottomSheetModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    DocumentFormatIconComponent,
    CategoryPillComponent,
    DocumentRowActionsComponent,
    DocumentSearchBarComponent,
    DocumentFiltersPanelComponent,
    DocumentFilterChipsComponent,
    DocumentEmptyResultsComponent,
    PageHeaderComponent,
    EmptyStateComponent,
    ButtonComponent,
    IconButtonComponent,
    SortTriggerComponent,
    SensitivityBadgeComponent,
    WorkflowStatusBadgeComponent,
    RouterLink,
  ],
  templateUrl: './document-list.component.html',
  styleUrl: './document-list.component.scss',
})
export class DocumentListComponent implements OnInit {
  private readonly documentsService = inject(DocumentsService);
  private readonly notifications = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly downloads = inject(DocumentDownloadService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly localeId = inject(LOCALE_ID);

  /**
   * Cada emisión pide el listado con el estado actual. `switchMap` cancela la petición anterior:
   * si se pagina, ordena o busca rápido, solo cuenta la última respuesta (R2).
   */
  private readonly reload$ = new Subject<void>();

  // ── Signals existentes ──────────────────────────────────────────────
  protected readonly loading = signal(false);
  protected readonly documents = signal<Document[]>([]);
  protected readonly totalDocuments = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly selectedSort = signal<SortOption>('createdAtDesc');
  protected readonly downloadingIds = this.downloads.downloadingIds;

  // ── Signals de búsqueda y filtros (RF-03) ───────────────────────────
  protected readonly searchInput = signal('');
  protected readonly appliedSearchTerm = signal<string | null>(null);
  protected readonly searchError = signal<string | null>(null);
  protected readonly filtersDraft = signal<DocumentFilters>({ ...EMPTY_FILTERS });
  protected readonly appliedFilters = signal<DocumentFilters>({ ...EMPTY_FILTERS });
  protected readonly activeFiltersMeta = signal<ActiveFiltersDto | null>(null);
  protected readonly filtersPanelOpen = signal(false);
  protected readonly filterOptions = signal<FilterOptionsResponse | null>(null);
  protected readonly loadingFilterOptions = signal(false);
  protected readonly dateRangeError = signal<string | null>(null);

  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly currentSortLabel = computed(() => this.currentSortConfig().label);

  protected readonly currentUser = computed(() => this.auth.currentUser());
  protected readonly role = computed(() => this.auth.currentUser()?.role ?? 'READER');

  protected readonly canUpload = computed(() => canUploadDocument(this.role()));
  protected readonly canSeeUploadedByFilter = computed(() => canSeeUploadedByFilter(this.role()));
  protected readonly dateFormat = DATE_FORMAT;
  protected readonly dateTimeFormat = DATE_TIME_FORMAT;
  protected readonly userInitials = userInitials;
  protected readonly downloadTooltip = downloadTooltip;
  protected readonly downloadAriaLabel = downloadAriaLabel;
  protected readonly isEmpty = computed(() => !this.loading() && this.totalDocuments() === 0);

  protected readonly appliedFilterCount = computed(() => countActiveFilters(this.appliedFilters()));

  protected readonly chips = computed<FilterChipDescriptor[]>(() =>
    this.buildChips(this.appliedSearchTerm(), this.activeFiltersMeta(), this.appliedFilters()),
  );

  protected readonly showClearAll = computed(() => this.chips().length >= 2);

  protected readonly hasActiveSearch = computed(
    () => this.appliedSearchTerm() !== null || hasAnyFilter(this.appliedFilters()),
  );

  protected readonly emptyVariant = computed<'search' | 'filters' | 'combined' | null>(() => {
    if (this.loading() || this.totalDocuments() > 0) return null;
    const hasTerm = this.appliedSearchTerm() !== null;
    const hasFilter = hasAnyFilter(this.appliedFilters());
    if (hasTerm && hasFilter) return 'combined';
    if (hasTerm) return 'search';
    if (hasFilter) return 'filters';
    return null;
  });

  protected readonly searchResultLabel = computed(() => {
    const total = this.totalDocuments();
    const term = this.appliedSearchTerm();
    const hasFilter = hasAnyFilter(this.appliedFilters());
    const one = total === 1;
    if (term && hasFilter) {
      return one
        ? $localize`:@@documents.list.result.termAndFilters.one:Se encontró 1 documento para "${term}:term:" con los filtros aplicados`
        : $localize`:@@documents.list.result.termAndFilters.other:Se encontraron ${total}:count: documentos para "${term}:term:" con los filtros aplicados`;
    }
    if (term) {
      return one
        ? $localize`:@@documents.list.result.term.one:Se encontró 1 documento para "${term}:term:"`
        : $localize`:@@documents.list.result.term.other:Se encontraron ${total}:count: documentos para "${term}:term:"`;
    }
    if (hasFilter) {
      return one
        ? $localize`:@@documents.list.result.filters.one:Se encontró 1 documento con los filtros aplicados`
        : $localize`:@@documents.list.result.filters.other:Se encontraron ${total}:count: documentos con los filtros aplicados`;
    }
    return null;
  });

  protected readonly pageRangeLabel = computed(() => {
    const page = this.currentPage();
    const total = this.totalDocuments();
    const from = (page - 1) * PAGE_SIZE + 1;
    const to = Math.min(page * PAGE_SIZE, total);
    return $localize`:@@pagination.range:Mostrando ${from}:from:–${to}:to: de ${total}:total: documentos`;
  });

  protected readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const delta = 2;
    const range: number[] = [];
    for (let i = Math.max(2, current - delta); i <= Math.min(total - 1, current + delta); i++) {
      range.push(i);
    }
    const pages: (number | null)[] = [1];
    if (range[0] > 2) pages.push(null);
    pages.push(...range);
    if (range[range.length - 1] < total - 1) pages.push(null);
    pages.push(total);
    return pages;
  });

  ngOnInit(): void {
    this.reload$
      .pipe(
        switchMap(() => this.fetchDocuments()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        this.documents.set(res.documents);
        this.totalDocuments.set(res.totalDocuments);
        this.totalPages.set(res.totalPages);
        this.activeFiltersMeta.set(res.activeFilters ?? null);
        this.loading.set(false);
      });
    this.loadDocuments();
    this.loadFilterOptions();
  }

  // ── Carga de datos ──────────────────────────────────────────────────

  protected loadDocuments(): void {
    this.reload$.next();
  }

  /** Petición del listado con el estado actual. Un error se notifica y no corta `reload$`. */
  private fetchDocuments() {
    const opt = this.currentSortConfig();
    const filters = this.appliedFilters();
    this.loading.set(true);

    const uploadedBy = this.canSeeUploadedByFilter()
      ? (filters.uploadedBy ?? undefined)
      : undefined;

    return this.documentsService
      .list({
        page: this.currentPage(),
        size: PAGE_SIZE,
        sortBy: opt.sortBy,
        sortDir: opt.sortDir,
        q: this.appliedSearchTerm() ?? undefined,
        categoryId: filters.categoryId ?? undefined,
        workflowStatus: filters.workflowStatus ?? undefined,
        responsibleArea: filters.responsibleArea ?? undefined,
        dateFrom: filters.dateFrom ?? undefined,
        dateTo: filters.dateTo ?? undefined,
        uploadedBy,
      })
      .pipe(
        catchError((err: unknown) => {
          this.loading.set(false);
          this.notifications.httpError(
            err,
            $localize`:@@common.error.listLoad:No se pudo cargar el listado`,
            $localize`:@@common.error.checkConnection:Verifique su conexión e intente nuevamente.`,
          );
          return EMPTY;
        }),
      );
  }

  private loadFilterOptions(): void {
    this.loadingFilterOptions.set(true);
    this.documentsService
      .filterOptions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (opts) => {
          this.filterOptions.set(opts);
          this.loadingFilterOptions.set(false);
        },
        error: () => {
          this.loadingFilterOptions.set(false);
        },
      });
  }

  // ── Búsqueda (HU-20) ────────────────────────────────────────────────

  protected onSearchInputChange(value: string): void {
    this.searchInput.set(value);
    if (value) this.searchError.set(null);
  }

  protected onSearchSubmit(): void {
    const term = this.searchInput().trim();
    if (term.length > 0 && term.length < 2) {
      this.searchError.set(
        $localize`:@@documents.search.error.minLength:Ingrese al menos 2 caracteres para buscar.`,
      );
      return;
    }
    if (term.length > 100) {
      this.searchError.set(
        $localize`:@@documents.search.error.maxLength:El texto de búsqueda no puede superar los 100 caracteres.`,
      );
      return;
    }
    this.searchError.set(null);
    this.appliedSearchTerm.set(term.length > 0 ? term : null);
    this.currentPage.set(1);
    this.loadDocuments();
  }

  protected onSearchClear(): void {
    this.searchInput.set('');
    this.searchError.set(null);
    this.appliedSearchTerm.set(null);
    this.currentPage.set(1);
    this.loadDocuments();
  }

  // ── Filtros (HU-21, HU-22) ──────────────────────────────────────────

  protected onToggleFiltersPanel(): void {
    if (this.breakpointObserver.isMatched(BREAKPOINT_MD)) {
      const ref = this.bottomSheet.open(DocumentFiltersBottomSheetComponent, {
        data: {
          draft: { ...this.appliedFilters() },
          options: this.filterOptions(),
          canSeeUploadedBy: this.canSeeUploadedByFilter(),
          loadingOptions: this.loadingFilterOptions(),
        },
        panelClass: 'filters-bottom-sheet',
      });
      ref
        .afterDismissed()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((result: FiltersBottomSheetResult) => {
          if (result?.action === 'apply') {
            this.onFiltersApply(result.draft);
          }
        });
    } else {
      const willOpen = !this.filtersPanelOpen();
      if (willOpen) {
        this.filtersDraft.set({ ...this.appliedFilters() });
        this.dateRangeError.set(null);
      }
      this.filtersPanelOpen.set(willOpen);
    }
  }

  protected onDraftChange(draft: DocumentFilters): void {
    this.filtersDraft.set(draft);
    if (draft.dateFrom && draft.dateTo) {
      this.dateRangeError.set(this.validateDateRange(draft.dateFrom, draft.dateTo));
    } else {
      this.dateRangeError.set(null);
    }
  }

  protected onFiltersApply(draft: DocumentFilters): void {
    const rangeError = this.validateDateRange(draft.dateFrom, draft.dateTo);
    if (rangeError) {
      this.dateRangeError.set(rangeError);
      return;
    }
    this.dateRangeError.set(null);
    this.appliedFilters.set({ ...draft });
    this.currentPage.set(1);
    this.filtersPanelOpen.set(false);
    this.loadDocuments();
  }

  protected onFiltersReset(): void {
    this.filtersDraft.set({ ...EMPTY_FILTERS });
    this.dateRangeError.set(null);
  }

  protected onFiltersClose(): void {
    this.filtersPanelOpen.set(false);
    this.dateRangeError.set(null);
  }

  // ── Chips de filtros activos (HU-23) ────────────────────────────────

  protected onRemoveChip(key: FilterChipDescriptor['key']): void {
    if (key === 'q') {
      this.appliedSearchTerm.set(null);
      this.searchInput.set('');
    } else {
      this.appliedFilters.update((f) => ({ ...f, [key]: null }));
    }
    this.currentPage.set(1);
    this.loadDocuments();
  }

  protected onClearAll(): void {
    this.appliedSearchTerm.set(null);
    this.searchInput.set('');
    this.searchError.set(null);
    this.appliedFilters.set({ ...EMPTY_FILTERS });
    this.filtersDraft.set({ ...EMPTY_FILTERS });
    this.filtersPanelOpen.set(false);
    this.currentPage.set(1);
    this.loadDocuments();
  }

  // ── Ordenamiento y paginación ────────────────────────────────────────

  protected onSortChange(value: SortOption): void {
    this.selectedSort.set(value);
    this.currentPage.set(1);
    this.loadDocuments();
  }

  protected goToFirst(): void {
    if (this.currentPage() === 1) return;
    this.currentPage.set(1);
    this.loadDocuments();
  }

  protected goToPrev(): void {
    if (this.currentPage() <= 1) return;
    this.currentPage.update((p) => p - 1);
    this.loadDocuments();
  }

  protected goToNext(): void {
    if (this.currentPage() >= this.totalPages()) return;
    this.currentPage.update((p) => p + 1);
    this.loadDocuments();
  }

  protected goToLast(): void {
    if (this.currentPage() === this.totalPages()) return;
    this.currentPage.set(this.totalPages());
    this.loadDocuments();
  }

  protected goToPage(page: number): void {
    if (page === this.currentPage()) return;
    this.currentPage.set(page);
    this.loadDocuments();
  }

  protected onDownload(doc: Document): void {
    this.downloads.download(doc);
  }

  protected onEdit(doc: Document): void {
    this.documentsService
      .getById(doc.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          const ref = this.dialog.open<
            EditDocumentMetadataDialogComponent,
            EditDocumentMetadataDialogData,
            EditDocumentMetadataDialogResult
          >(EditDocumentMetadataDialogComponent, {
            data: { document: detail },
            ...DIALOG_LG,
          });
          ref
            .afterClosed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((result) => {
              // Tras guardar, o si el estado ya no permitía la edición (HU-40), se recarga.
              if (result?.kind === 'updated' || result?.kind === 'conflict') {
                this.loadDocuments();
              }
            });
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === HttpStatusCode.NotFound) {
            this.notifications.error(
              $localize`:@@documents.detail.notFound.title:Documento no encontrado`,
              $localize`:@@documents.list.error.editNotFound:El documento ya no existe o fue eliminado.`,
            );
            return;
          }
          this.notifications.httpError(
            err,
            $localize`:@@documents.list.error.openEditor.title:Error al abrir el editor`,
            $localize`:@@documents.list.error.openEditor.description:No fue posible cargar los datos del documento. Intente nuevamente.`,
          );
        },
      });
  }

  protected onDelete(doc: Document): void {
    const ref = this.dialog.open<
      DeleteDocumentDialogComponent,
      DeleteDocumentDialogData,
      DeleteDocumentDialogResult
    >(DeleteDocumentDialogComponent, {
      data: { document: doc },
      ...DIALOG_MD,
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result?.kind === 'deleted') {
          this.notifications.success(
            $localize`:@@documents.delete.toast.title:Documento eliminado`,
            result.message,
          );
          this.reloadAfterRemoval();
        } else if (result?.kind === 'conflict') {
          // El documento sigue existiendo con otro estado (HU-40): se recarga sin retroceder página.
          this.loadDocuments();
        }
      });
  }

  /**
   * Envío a revisión (HU-35). Con cualquier resultado (enviado o conflicto) se recarga el listado
   * conservando página, búsqueda y filtros; el diálogo ya mostró el aviso.
   */
  protected onSendToReview(doc: Document): void {
    const ref = this.dialog.open<
      SubmitForReviewDialogComponent,
      SubmitForReviewDialogData,
      SubmitForReviewDialogResult
    >(SubmitForReviewDialogComponent, {
      ...DIALOG_MD,
      data: {
        document: {
          id: doc.id,
          title: doc.title,
          fileFormat: doc.fileFormat,
          fileSizeBytes: doc.fileSizeBytes,
          uploadedByName: doc.uploadedBy,
        },
      },
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result) this.reloadAfterSubmit();
      });
  }

  protected onUploadSingle(): void {
    if (!this.canUpload()) return;
    const ref = this.dialog.open<
      UploadDocumentDialogComponent,
      UploadDocumentDialogData,
      UploadDocumentDialogResult
    >(UploadDocumentDialogComponent, {
      data: {},
      ...DIALOG_LG,
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result?.kind === 'uploaded') {
          this.selectedSort.set('createdAtDesc');
          this.currentPage.set(1);
          this.loadDocuments();
        }
      });
  }

  protected onUploadBatch(): void {
    if (!this.canUpload()) return;
    const ref = this.dialog.open<
      UploadDocumentsBatchDialogComponent,
      UploadDocumentsBatchDialogData,
      UploadDocumentsBatchDialogResult
    >(UploadDocumentsBatchDialogComponent, {
      data: {},
      ...DIALOG_XL,
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result?.kind === 'uploaded' && result.uploadedCount > 0) {
          this.selectedSort.set('createdAtDesc');
          this.currentPage.set(1);
          this.loadDocuments();
        }
      });
  }

  /** Regla de HU-13 más el estado del flujo (HU-40). */
  protected canEdit(doc: Document): boolean {
    return canEditDocumentMetadata(
      this.role(),
      this.currentUser()?.id,
      doc.uploadedById,
      doc.workflowStatus,
    );
  }

  /** Solo ADMIN, y solo en Borrador o Sin flujo (HU-40). */
  protected canDelete(doc: Document): boolean {
    return canDeleteDocument(this.role(), doc.workflowStatus);
  }

  protected canSubmit(doc: Document): boolean {
    return canSubmitForReview(
      this.role(),
      this.currentUser()?.id,
      doc.uploadedById,
      doc.workflowStatus,
    );
  }

  protected readonly sendToReviewAriaLabel = sendToReviewAriaLabel;

  protected pageAriaLabel(page: number): string {
    return $localize`:@@pagination.pageAriaLabel:Página ${page}:page:`;
  }

  protected formatSize(bytes: number): string {
    return formatFileSize(bytes);
  }

  private currentSortConfig(): SortOptionConfig {
    return SORT_OPTIONS.find((o) => o.value === this.selectedSort()) ?? SORT_OPTIONS[0];
  }

  /**
   * Tras un envío, el documento pasa a En revisión. Si el filtro de estado aplicado lo excluye
   * (p. ej. Borrador), sale del resultado como tras eliminarlo (HU-35, research R8).
   */
  private reloadAfterSubmit(): void {
    const status = this.appliedFilters().workflowStatus;
    if (status !== null && status !== 'IN_REVIEW') {
      this.reloadAfterRemoval();
    } else {
      this.loadDocuments();
    }
  }

  /** Recarga tras quitar un documento del resultado: si era el único de la página, retrocede. */
  private reloadAfterRemoval(): void {
    const isLastItemOnPage = this.documents().length === 1;
    if (isLastItemOnPage && this.currentPage() > 1) {
      this.currentPage.update((page) => page - 1);
    }
    this.loadDocuments();
  }

  private validateDateRange(from: string | null, to: string | null): string | null {
    if (!from || !to) return null;
    return from > to
      ? $localize`:@@documents.filters.error.dateRange:La fecha de inicio no puede ser posterior a la fecha de fin.`
      : null;
  }

  private formatChipDate(ymd: string): string {
    return formatDate(ymd, DATE_FORMAT, this.localeId);
  }

  private buildChips(
    term: string | null,
    meta: ActiveFiltersDto | null,
    filters: DocumentFilters,
  ): FilterChipDescriptor[] {
    const chips: FilterChipDescriptor[] = [];
    if (term) {
      chips.push({
        key: 'q',
        label: $localize`:@@documents.chips.search:Búsqueda`,
        value: `"${term}"`,
        kind: 'search',
      });
    }
    if (filters.categoryId !== null) {
      chips.push({
        key: 'categoryId',
        label: $localize`:@@document.field.category:Categoría`,
        value: meta?.categoryName ?? `#${filters.categoryId}`,
      });
    }
    if (filters.workflowStatus !== null) {
      chips.push({
        key: 'workflowStatus',
        label: $localize`:@@document.field.workflowStatus:Estado del flujo`,
        value: WORKFLOW_STATUS_LABELS[filters.workflowStatus],
      });
    }
    if (filters.responsibleArea) {
      chips.push({
        key: 'responsibleArea',
        label: $localize`:@@documents.chips.area:Área`,
        value: filters.responsibleArea,
      });
    }
    if (filters.dateFrom) {
      chips.push({
        key: 'dateFrom',
        label: $localize`:@@documents.chips.from:Desde`,
        value: this.formatChipDate(filters.dateFrom),
      });
    }
    if (filters.dateTo) {
      chips.push({
        key: 'dateTo',
        label: $localize`:@@documents.chips.to:Hasta`,
        value: this.formatChipDate(filters.dateTo),
      });
    }
    if (filters.uploadedBy !== null) {
      chips.push({
        key: 'uploadedBy',
        label: $localize`:@@document.field.uploadedBy:Subido por`,
        value: meta?.uploadedByName ?? `#${filters.uploadedBy}`,
      });
    }
    return chips;
  }
}
