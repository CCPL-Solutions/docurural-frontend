import {
  MAX_RETURN_COMMENT_LENGTH,
  MIN_RETURN_COMMENT_LENGTH,
} from '@core/models/return-document.model';
import { FieldErrorMessages } from '@shared/forms/field-error';

/**
 * Mensajes de error de las observaciones de la devolución (FRM-03, HU-38). El orden es la
 * prioridad: `required` va antes de `minlength` para que un campo vacío no muestre el mínimo.
 */
export const RETURN_DOCUMENT_MESSAGES = {
  comment: {
    required: $localize`:@@documents.return.form.comment.required:Debe indicar el motivo de la devolución.`,
    minlength: $localize`:@@documents.return.form.comment.minLength:Las observaciones deben tener al menos ${MIN_RETURN_COMMENT_LENGTH}:min: caracteres.`,
    maxlength: $localize`:@@documents.return.form.comment.maxLength:Las observaciones no pueden superar los ${MAX_RETURN_COMMENT_LENGTH}:max: caracteres.`,
  },
} satisfies Record<string, FieldErrorMessages>;
