/**
 * Nombre accesible de la acción "Enviar a revisión" en filas y tarjetas: incluye el título para
 * distinguir un botón de otro (HU-35, FR-011). Un solo `$localize` para el listado de escritorio y
 * el móvil.
 */
export function sendToReviewAriaLabel(title: string): string {
  return $localize`:@@documents.submit.actionAriaLabel:Enviar a revisión: ${title}:title:`;
}
