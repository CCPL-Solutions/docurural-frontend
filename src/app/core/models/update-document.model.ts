import { SensitivityLevel } from './sensitivity-level.model';

/** Límites del motivo del cambio al corregir un documento Aprobado (HU-40); iguales al backend. */
export const MIN_CHANGE_REASON_LENGTH = 10;
export const MAX_CHANGE_REASON_LENGTH = 500;

export interface UpdateDocumentMetadataRequest {
  title: string;
  categoryId: number;
  responsibleArea: string;
  documentDate: string;
  description?: string;
  sensitivityLevel: SensitivityLevel;
  /** Solo si el documento está Aprobado (HU-40); recortado. */
  changeReason?: string;
}

export interface UpdateDocumentMetadataResponse {
  id: number;
  title: string;
  category: string;
  responsibleArea: string;
  documentDate: string;
  description: string | null;
  message: string;
  sensitivityLevel: SensitivityLevel;
}
