import { MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH } from '@core/models/upload-document.model';
import {
  MAX_CHANGE_REASON_LENGTH,
  MIN_CHANGE_REASON_LENGTH,
} from '@core/models/update-document.model';
import { FieldErrorMessages } from '@shared/forms/field-error';

/**
 * Mensajes de error de los campos de metadatos de documento (FRM-03). Los comparten los diálogos
 * de subida, subida en lote y edición.
 */
export const DOCUMENT_FORM_MESSAGES = {
  title: {
    required: $localize`:@@documents.form.title.required:El título es obligatorio.`,
    maxlength: $localize`:@@documents.form.title.maxLength:El título no puede superar los ${MAX_TITLE_LENGTH}:max: caracteres.`,
  },
  categoryId: {
    required: $localize`:@@documents.form.category.required:Seleccione una categoría.`,
  },
  responsibleArea: {
    required: $localize`:@@documents.form.area.required:El área responsable es obligatoria.`,
  },
  documentDate: {
    required: $localize`:@@documents.form.date.required:La fecha del documento es obligatoria.`,
  },
  description: {
    maxlength: $localize`:@@documents.form.description.maxLength:La descripción no puede superar los ${MAX_DESCRIPTION_LENGTH}:max: caracteres.`,
  },
  sensitivityLevel: {
    required: $localize`:@@documents.form.sensitivity.required:Debe seleccionar el nivel de sensibilidad del documento.`,
  },
  // Motivo del cambio de un documento Aprobado (HU-40). `required` va antes de `minlength`.
  changeReason: {
    required: $localize`:@@documents.form.changeReason.required:Debe indicar el motivo del cambio.`,
    minlength: $localize`:@@documents.form.changeReason.minLength:El motivo del cambio debe tener al menos ${MIN_CHANGE_REASON_LENGTH}:min: caracteres.`,
    maxlength: $localize`:@@documents.form.changeReason.maxLength:El motivo del cambio no puede superar los ${MAX_CHANGE_REASON_LENGTH}:max: caracteres.`,
  },
} satisfies Record<string, FieldErrorMessages>;

/** Textos de los selectores de los diálogos de documentos que dependen del estado. */
export const DOCUMENT_FORM_LABELS = {
  loadingCategories: $localize`:@@documents.form.category.loading:Cargando categorías…`,
  selectCategory: $localize`:@@documents.form.category.placeholder:Seleccione una categoría`,
};
