# Feature Specification: Carga de documento en estado Borrador (HU-33)

**Feature Branch**: `feature/hu-33`

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "Con base en @docs/DocuRural_HU_v2.0_FlujoAprobacion_v1_1.md, implementa
la HU-33. El back ya está implementado, puede ver dicha implementación en el proyecto
docurural-backend que está en la misma ruta de este proyecto. NO tenemos diseños, por lo que, si es
necesario, debes validar cualquier decisión conmigo."

## Clarifications

### Session 2026-12-02

- Q: ¿Dónde y cómo se muestra el aviso de "Requiere aprobación" en el formulario de carga? → A:
  Banner informativo a todo el ancho, justo debajo de la fila Categoría / Área responsable, con el
  mismo estilo que el banner de sensibilidad heredada. Aparece y desaparece al cambiar de categoría.
  Igual en la carga individual y en la múltiple.
- Q: ¿Qué aviso emergente se muestra tras una carga individual que queda en Borrador? → A: Título
  propio "Documento cargado como borrador" y descripción "“[título]” quedó como borrador. Envíelo a
  revisión cuando esté listo.". Las cargas Sin flujo conservan el aviso actual.
- Q: En la carga múltiple, ¿cómo se informa que los documentos quedaron como borrador? → A: En la
  fila y en el resumen: cada archivo cargado en Borrador muestra "Borrador" en lugar de "Cargado", y
  la tarjeta de resumen y el aviso emergente dicen "cargados como borrador".

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Aviso al elegir una categoría que requiere aprobación (Priority: P1)

Un administrador o editor abre el formulario de carga (individual o múltiple) y elige una categoría
marcada como "Requiere aprobación" (HU-31), por ejemplo Actas. Antes de guardar, el formulario le
avisa que el documento quedará como borrador y que deberá enviarlo a revisión, para que no lo
confunda con un documento oficial.

**Why this priority**: es el único criterio de la HU que depende por completo de la interfaz
(criterio 1); sin él, el autor no sabe que su documento no es oficial hasta encontrarlo en el
listado con la etiqueta de Borrador.

**Independent Test**: con una categoría con aprobación y otra sin ella, abrir cada formulario de
carga, alternar entre ambas categorías y comprobar que el aviso aparece solo con la primera.

**Acceptance Scenarios**:

1. **Given** el formulario de carga individual, **When** el usuario elige una categoría que requiere
   aprobación, **Then** aparece, debajo de la fila Categoría / Área responsable, un banner
   informativo con el texto "Los documentos de esta categoría requieren aprobación. Se guardará como
   borrador y deberá enviarlo a revisión."
2. **Given** el aviso visible, **When** el usuario cambia a una categoría que no requiere
   aprobación, **Then** el aviso desaparece.
3. **Given** ninguna categoría elegida, **When** se abre el formulario, **Then** no se muestra el
   aviso.
4. **Given** el formulario de carga múltiple, **When** el usuario elige una categoría que requiere
   aprobación, **Then** aparece el mismo aviso en la misma posición relativa.
5. **Given** un usuario de tecnologías de apoyo, **When** aparece el aviso, **Then** su texto es
   legible como texto (no depende solo de un icono o color).

---

### User Story 2 - Confirmación de la carga individual según el estado resultante (Priority: P1)

Tras guardar un documento, el aviso emergente de confirmación indica si quedó como borrador. Si la
categoría no requiere aprobación, la confirmación es la de siempre.

**Why this priority**: criterio 5 de la HU; el autor sabe, sin abrir la ficha, si el documento ya es
oficial o si aún debe enviarlo a revisión.

**Independent Test**: cargar un documento en una categoría con aprobación y otro en una sin ella, y
comprobar el texto de cada confirmación.

**Acceptance Scenarios**:

1. **Given** una carga individual que el servidor deja en Borrador, **When** termina con éxito,
   **Then** se muestra el aviso emergente con el título "Documento cargado como borrador" y la
   descripción "“[título]” quedó como borrador. Envíelo a revisión cuando esté listo.".
2. **Given** una carga individual que el servidor deja Sin flujo, **When** termina con éxito,
   **Then** se muestra el aviso actual ("Documento cargado" / "“[título]” se subió correctamente.").
3. **Given** que la categoría cambió su indicador entre la apertura del formulario y el guardado,
   **When** termina la carga, **Then** la confirmación corresponde al estado que devolvió el
   servidor, no al aviso mostrado en el formulario.

---

### User Story 3 - Resultado de la carga múltiple en Borrador (Priority: P2)

En la carga múltiple, al terminar, cada archivo cargado con éxito indica si quedó como borrador, y
el resumen y el aviso emergente lo dicen expresamente.

**Why this priority**: criterio 4 de la HU; la carga múltiple es la otra vía de entrada al flujo.

**Independent Test**: cargar un lote de tres archivos (uno inválido) en una categoría con aprobación
y comprobar las filas, la tarjeta de resumen y el aviso emergente.

**Acceptance Scenarios**:

1. **Given** un lote en una categoría con aprobación, **When** termina, **Then** cada archivo
   cargado con éxito muestra en su fila el estado "Borrador" en lugar de "Cargado"; los fallidos
   siguen mostrando "Error" y su mensaje.
2. **Given** un lote en el que todos los archivos cargados con éxito quedaron en Borrador, **When**
   termina, **Then** la tarjeta de resumen y el aviso emergente dicen "[n] de [total] archivos
   cargados como borrador" (con la mención de los fallidos, si los hay, como hoy).
3. **Given** un lote en una categoría sin aprobación, **When** termina, **Then** las filas, el
   resumen y el aviso emergente son los actuales.
4. **Given** un lote con estados mixtos (la categoría cambió su indicador durante el lote), **When**
   termina, **Then** cada fila muestra su propio estado y el resumen y el aviso emergente usan los
   textos actuales.

---

### Edge Cases

- **Categoría sin el indicador**: si una categoría no informa si requiere aprobación, se trata como
  que no lo requiere (sin aviso).
- **Error al cargar categorías**: se mantiene el comportamiento actual (mensaje y "Reintentar"); no
  se muestra el aviso.
- **Respuesta sin estado del flujo** (servidor anterior a HU-33): la confirmación de la carga
  individual y del lote es la actual.
- **Carga fallida**: los mensajes de error no cambian.
- **Sensibilidad bloqueada o heredada**: el aviso de aprobación convive con los banners de
  sensibilidad sin sustituirlos.
- **Edición de metadatos**: el formulario de edición (HU-13) no muestra el aviso, porque cambiar la
  categoría no cambia el estado del flujo (criterio 8).
- **Pantalla estrecha**: el aviso ocupa todo el ancho y su texto se ajusta sin cortarse.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Los formularios de carga individual y múltiple DEBEN mostrar, mientras la categoría
  elegida requiera aprobación, un banner informativo con el texto "Los documentos de esta categoría
  requieren aprobación. Se guardará como borrador y deberá enviarlo a revisión.", ubicado a todo el
  ancho justo debajo de la fila Categoría / Área responsable y con el mismo estilo que el banner de
  sensibilidad heredada.
- **FR-002**: El banner NO DEBE mostrarse si no hay categoría elegida o si la categoría elegida no
  requiere aprobación, y DEBE actualizarse al cambiar de categoría sin recargar el formulario.
- **FR-003**: Tras una carga individual exitosa, la confirmación DEBE basarse en el estado del flujo
  que devuelve el servidor: si es Borrador, título "Documento cargado como borrador" y descripción
  "“[título]” quedó como borrador. Envíelo a revisión cuando esté listo."; en cualquier otro caso,
  la confirmación actual.
- **FR-004**: Tras una carga múltiple, cada archivo cargado con éxito en Borrador DEBE mostrar en su
  fila el estado "Borrador" en lugar de "Cargado".
- **FR-005**: Si todos los archivos cargados con éxito de un lote quedaron en Borrador, la tarjeta de
  resumen y el aviso emergente DEBEN decir que se cargaron "como borrador", conservando el recuento
  y la mención de los fallidos. En otro caso, DEBEN usarse los textos actuales.
- **FR-006**: La interfaz NO DEBE enviar ni elegir el estado del flujo: lo decide el servidor.
- **FR-007**: La carga en categorías sin aprobación DEBE verse y comportarse exactamente como hoy.
- **FR-008**: Todos los textos nuevos DEBEN estar en español y en inglés, tratar al usuario de usted
  y seguir la regla de punto final de oraciones completas; los recuentos, con formas de plural.

### Key Entities *(include if feature involves data)*

- **Categoría**: su indicador **Requiere aprobación** (HU-31) decide si se muestra el aviso.
- **Resultado de la carga individual**: gana el **estado del flujo** resultante.
- **Resultado por archivo de la carga múltiple**: gana el **estado del flujo** del documento creado
  (vacío en los fallidos).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En el 100 % de las cargas en una categoría con aprobación, el usuario ve el aviso de
  borrador antes de guardar.
- **SC-002**: El autor identifica, solo con la confirmación, si el documento quedó como borrador, en
  el 100 % de las cargas individuales y múltiples.
- **SC-003**: Las cargas en categorías sin aprobación no presentan ningún cambio visible.
- **SC-004**: Todos los textos nuevos aparecen traducidos en la versión en inglés.

## Assumptions

- **Alcance de este repositorio**: el estado inicial según la categoría (criterios 2, 3 y 4), el
  hash (criterio 6), la bitácora (criterio 7), no recalcular el estado al cambiar de categoría
  (criterio 8) e ignorar un estado enviado por el cliente son responsabilidad de
  `docurural-backend` (spec `003-draft-document-upload`, ya implementada). En el frontend quedan el
  criterio 1 (aviso) y la presentación de los criterios 4 y 5 (confirmaciones).
- **Dependencia del backend**: la carga individual devuelve `workflowStatus` (`DRAFT` o
  `NOT_REQUIRED`) y un `message` en español; cada resultado exitoso del lote devuelve
  `workflowStatus` (nulo en los fallidos). La consulta de categorías que usan los formularios ya
  incluye `requiresApproval` para ADMIN y EDITOR (HU-31).
- **Textos**: la interfaz usa sus propios textos traducibles y no muestra el `message` del servidor,
  como hoy.
- **Envío a revisión**: el aviso y la confirmación mencionan el envío a revisión, que llega con
  HU-35 en la misma entrega 1.2.0.
- **Etiqueta de estado**: el listado y la ficha ya muestran la etiqueta Borrador (HU-42); esta HU no
  los cambia.
- **Diseño**: no hay hand off de diseño; las decisiones visuales se validaron en las Clarifications
  del 2026-12-02 y siguen los patrones existentes (banner de sensibilidad heredada, estados de fila y
  tarjeta de resumen del lote).
- **Fuera de alcance**: envío a revisión (HU-35), reemplazo de archivo (HU-34), bloqueos (HU-40) y
  el formulario de edición de metadatos.
