# Feature Specification: Restricciones de edición y eliminación según el estado del flujo (HU-40)

**Feature Branch**: `feature/hu-40`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Con base en @docs/DocuRural_HU_v2.0_FlujoAprobacion_v1_1.md , implementa
la HU-40. El back ya está implementado, puede ver dicha implementación en el proyecto
docurural-backend que está en la misma ruta de este proyecto. La spec en la cual se trabajo esto en
el back fue en la 009-workflow-edit-restrictions (terminado pero pendiente de validación, lo haremos
junto con el front cuando esté implementado). NO tenemos diseños, por lo que si es necesario debes
validar cualquier decisión conmigo."

## Clarifications

### Session 2026-12-03

- Q: ¿Cómo muestra la ficha la etiqueta "Bloqueado" y su motivo (criterio 9)? → A: Con un aviso
  informativo con icono de candado sobre el visor y el panel de información, con la palabra
  "Bloqueado" y el motivo según el estado. Lo ve cualquier usuario que abra la ficha de un
  documento En revisión, Aprobado o Archivado. Es texto visible, no información emergente.
- Q: ¿Qué ve un ADMIN en la ficha de un documento Aprobado, que sí puede corregir? → A: El mismo
  aviso, con un texto adaptado: el archivo no puede modificarse y puede corregir los metadatos
  indicando un motivo del cambio. Conserva la acción "Editar metadatos". Los demás usuarios ven
  "Bloqueado".
- Q: ¿Dónde va el campo "Motivo del cambio" al editar un documento Aprobado? → A: Un aviso de
  advertencia al principio de la ventana de edición ("Este documento está aprobado. El cambio
  quedará registrado en su historial con el motivo.") y el campo obligatorio "Motivo del cambio" al
  final del formulario, antes de los botones, con contador y la validación de HU-38 (al salir del
  campo o al intentar guardar).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - La interfaz solo ofrece lo que el estado permite (Priority: P1)

La ficha y el listado dejan de ofrecer las acciones que el estado del documento no permite: nadie
ve "Editar metadatos" en un documento En revisión o Archivado; en uno Aprobado solo la ve un ADMIN;
y "Eliminar" solo aparece en documentos en Borrador o Sin flujo.

**Why this priority**: criterio 9 de la HU ("las acciones no disponibles se ocultan"). Ofrecer una
acción que el servidor va a rechazar genera errores evitables y sugiere que lo aprobado se puede
alterar.

**Independent Test**: con un documento en cada estado (Sin flujo, Borrador, En revisión, Aprobado y
Archivado), abrir la ficha y el listado como ADMIN, como EDITOR autor, como EDITOR no autor y como
READER, y comprobar qué acciones de edición y eliminación aparecen según la matriz de FR-001 y
FR-002.

**Acceptance Scenarios**:

1. **Given** un documento En revisión o Archivado, **When** lo abre cualquier usuario (incluido el
   ADMIN y el autor), **Then** ni la ficha ni su fila del listado ofrecen "Editar metadatos".
2. **Given** un documento Aprobado, **When** lo abre un ADMIN, **Then** la ficha y la fila ofrecen
   "Editar metadatos"; **When** lo abre su autor EDITOR, **Then** no la ofrecen.
3. **Given** un documento en Borrador o Sin flujo, **When** lo abre su autor EDITOR o un ADMIN,
   **Then** "Editar metadatos" se ofrece como hoy (HU-13).
4. **Given** un documento En revisión, Aprobado o Archivado, **When** un ADMIN ve su fila en el
   listado, **Then** no se ofrece "Eliminar".
5. **Given** un documento en Borrador o Sin flujo, **When** un ADMIN ve su fila, **Then**
   "Eliminar" se ofrece como hoy (HU-14).
6. **Given** un documento Sin flujo, **When** cualquier usuario lo ve en la ficha o en el listado,
   **Then** las acciones son exactamente las de hoy.

---

### User Story 2 - La ficha explica por qué el documento no se puede modificar (Priority: P1)

Al abrir la ficha de un documento En revisión, Aprobado o Archivado, el usuario ve un aviso con la
palabra "Bloqueado" y el motivo, para entender por qué no hay acción de edición. Un ADMIN que abre
un documento Aprobado ve en su lugar que puede corregir los metadatos indicando un motivo.

**Why this priority**: criterio 9 de la HU. Sin el aviso, la falta de "Editar metadatos" parece un
error, y en móvil no hay información emergente que lo explique.

**Independent Test**: abrir la ficha de documentos en cada estado como ADMIN y como EDITOR, y
comprobar la presencia y el texto del aviso, también en una pantalla estrecha.

**Acceptance Scenarios**:

1. **Given** un documento En revisión, **When** cualquier usuario abre su ficha, **Then** sobre el
   visor y el panel de información aparece un aviso con candado: "Bloqueado. El documento está en
   revisión y no puede modificarse."
2. **Given** un documento Archivado, **When** cualquier usuario abre su ficha, **Then** el aviso
   dice: "Bloqueado. El documento está archivado y no puede modificarse."
3. **Given** un documento Aprobado, **When** lo abre un usuario que no es ADMIN, **Then** el aviso
   dice: "Bloqueado. El documento está aprobado y no puede modificarse. Solo un administrador puede
   corregir sus metadatos indicando un motivo."
4. **Given** un documento Aprobado, **When** lo abre un ADMIN, **Then** el aviso dice: "Documento
   aprobado. El archivo no puede modificarse. Puede corregir sus metadatos indicando un motivo del
   cambio."
5. **Given** un documento Sin flujo o en Borrador, **When** cualquier usuario abre su ficha,
   **Then** no aparece ningún aviso de bloqueo.
6. **Given** una pantalla estrecha, **When** se abre la ficha de un documento bloqueado, **Then** el
   aviso se lee completo sin interacción adicional.
7. **Given** una acción de la ficha que cambia el estado (enviar, aprobar o devolver), **When**
   termina con éxito, **Then** el aviso aparece, cambia o desaparece según el nuevo estado sin
   recargar la página.

---

### User Story 3 - El ADMIN corrige un documento aprobado indicando el motivo (Priority: P1)

Un ADMIN abre "Editar metadatos" en un documento Aprobado. La ventana le advierte que el documento
está aprobado y que el cambio quedará registrado, y le exige un "Motivo del cambio" de 10 a 500
caracteres antes de guardar. El documento sigue Aprobado.

**Why this priority**: criterio 3 de la HU (D-04). Es la única forma de corregir un error de
digitación en un documento oficial sin volver a cargarlo, y el motivo es lo que deja constancia.

**Independent Test**: como ADMIN, editar el título de un documento Aprobado: intentar guardar sin
motivo, con solo espacios, con 9 caracteres y con 10; comprobar los mensajes y que solo con 10 se
guarda, que el aviso de éxito aparece y que la ficha sigue mostrando "Aprobado".

**Acceptance Scenarios**:

1. **Given** un documento Aprobado, **When** un ADMIN abre "Editar metadatos", **Then** la ventana
   muestra al principio el aviso de advertencia "Este documento está aprobado. El cambio quedará
   registrado en su historial con el motivo." y, al final del formulario, antes de los botones, el
   campo obligatorio "Motivo del cambio" con contador de 500 caracteres.
2. **Given** el campo vacío o con solo espacios, **When** el ADMIN sale del campo o pulsa "Guardar
   cambios", **Then** bajo el campo aparece "Debe indicar el motivo del cambio." y no se envía
   nada.
3. **Given** un motivo de 1 a 9 caracteres (sin contar espacios al inicio y al final), **When** el
   ADMIN sale del campo o pulsa "Guardar cambios", **Then** aparece "El motivo del cambio debe tener
   al menos 10 caracteres." y no se envía nada.
4. **Given** el campo, **When** el ADMIN escribe o pega texto, **Then** no puede superar 500
   caracteres y el contador muestra cuántos lleva.
5. **Given** la ventana recién abierta, **When** el ADMIN aún no ha interactuado con el motivo,
   **Then** no se muestra ningún mensaje de error.
6. **Given** un motivo válido y metadatos modificados, **When** el ADMIN guarda, **Then** el motivo
   se envía sin espacios al inicio y al final, la ventana se cierra, se muestra el aviso de éxito y
   la ficha muestra los metadatos nuevos con el estado "Aprobado".
7. **Given** un motivo válido sin ningún metadato modificado, **When** el ADMIN guarda, **Then** se
   informa que no hubo cambios, igual que hoy.
8. **Given** que el servidor rechaza el motivo por validación, **When** responde, **Then** el
   mensaje se muestra bajo el campo y la ventana sigue abierta con lo escrito.
9. **Given** un documento en Borrador o Sin flujo, **When** se abre "Editar metadatos", **Then** la
   ventana no muestra el aviso de advertencia ni el campo "Motivo del cambio" y se comporta como
   hoy.

---

### User Story 4 - Rechazos por cambio de estado mientras la pantalla estaba abierta (Priority: P2)

Si otra persona cambió el estado del documento después de que el usuario abrió la ficha o el
listado (por ejemplo, el autor lo envió a revisión mientras el ADMIN lo editaba), el servidor
rechaza la edición o la eliminación. El usuario recibe un mensaje que explica el motivo y la
pantalla se actualiza con el estado real.

**Why this priority**: criterios 7 y 8 de la HU. Varios usuarios trabajan a la vez y la interfaz no
debe quedar mostrando un estado ni unas acciones que ya no son reales.

**Independent Test**: simular cada rechazo por estado del servidor al guardar la edición y al
confirmar la eliminación, y comprobar el mensaje, el cierre de la ventana y la actualización de la
pantalla.

**Acceptance Scenarios**:

1. **Given** la ventana de edición abierta, **When** el servidor responde con conflicto de estado,
   **Then** la ventana se cierra, se informa "El documento cambió de estado y ya no puede
   modificarse. La pantalla se actualizó con su estado actual." y la ficha o el listado se recargan
   automáticamente.
2. **Given** la ventana de eliminación abierta, **When** el servidor responde con conflicto de
   estado, **Then** la ventana se cierra, se informa "Solo se pueden eliminar documentos en borrador
   o sin flujo de aprobación. El listado se actualizó con su estado actual." y el listado se
   recarga.
3. **Given** un documento Aprobado editado por un ADMIN, **When** el servidor exige el motivo
   porque la interfaz no lo envió (por ejemplo, el documento se aprobó con la ventana abierta),
   **Then** la ventana se cierra, se informa el cambio de estado como en el escenario 1 y la
   pantalla se recarga, para que el ADMIN vuelva a abrir la edición con el campo de motivo.
4. **Given** cualquiera de estos rechazos, **When** se recarga la pantalla, **Then** las acciones y
   el aviso de bloqueo corresponden al estado real.
5. **Given** los rechazos existentes (sin permisos, no encontrado, error de red, errores de campos),
   **When** ocurren, **Then** se tratan como hoy.

---

### Edge Cases

- **Doble clic al guardar**: mientras la edición está en curso no se puede guardar de nuevo ni
  cerrar la ventana, como hoy.
- **Motivo de exactamente 10 o 500 caracteres**: se acepta; la longitud se mide sobre el texto sin
  espacios al inicio y al final.
- **Motivo en Borrador o Sin flujo**: no se pide ni se envía.
- **Documento Aprobado con sensibilidad bloqueada por la categoría**: el campo de motivo convive
  con el banner de sensibilidad sin cambiar sus reglas (HU-28).
- **Documento RESTRICTED/CONFIDENTIAL**: solo un ADMIN lo ve (HU-29); el aviso y las acciones
  siguen las mismas reglas.
- **READER**: nunca tuvo acciones de edición ni eliminación; en documentos bloqueados ve el aviso
  "Bloqueado" con el motivo, porque explica que el documento es oficial o está en trámite.
- **Aprobador que abre un documento En revisión**: ve el aviso "Bloqueado" junto con "Aprobar" y
  "Devolver con observaciones"; el bloqueo se refiere a la edición, no a la revisión.
- **Respuesta del servidor sin estado del flujo** (servidor anterior): se trata como Sin flujo; la
  interfaz se comporta como hoy.
- **Reemplazo de archivo**: no existe todavía (HU-34); esta historia no añade ninguna acción sobre
  el archivo.
- **Listado**: no muestra el aviso "Bloqueado"; la etiqueta de estado de cada fila (HU-42) ya
  identifica el estado.
- **Pantalla estrecha**: el aviso, la ventana de edición y el campo de motivo se adaptan al ancho.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La acción "Editar metadatos" (en la ficha y en el listado) DEBE ofrecerse solo si se
  cumple la regla de HU-13 (ADMIN, o EDITOR autor) y además el estado lo permite: Sin flujo y
  Borrador, sí; Aprobado, solo ADMIN; En revisión y Archivado, nunca.
- **FR-002**: La acción "Eliminar" del listado DEBE ofrecerse solo a un ADMIN y solo en documentos
  en Borrador o Sin flujo.
- **FR-003**: Las reglas de FR-001 y FR-002 DEBEN decidirse en un único punto de permisos de la
  aplicación, a partir del rol, del identificador del usuario, del autor y del estado del flujo
  (nunca por nombres).
- **FR-004**: La ficha de un documento En revisión, Aprobado o Archivado DEBE mostrar, sobre el
  visor y el panel de información, un aviso informativo con candado, con la palabra "Bloqueado" y
  el motivo según el estado (textos de US2, escenarios 1 a 3). En Aprobado, para un ADMIN, el aviso
  DEBE usar el texto adaptado (US2, escenario 4). En Sin flujo y Borrador NO DEBE mostrarse.
- **FR-005**: El aviso DEBE ser texto visible y legible en móvil, no información emergente, y DEBE
  actualizarse cuando la ficha cambia de estado por una acción del usuario.
- **FR-006**: Al editar un documento Aprobado, la ventana de edición DEBE mostrar al principio el
  aviso de advertencia "Este documento está aprobado. El cambio quedará registrado en su historial
  con el motivo." y, al final del formulario, el campo obligatorio "Motivo del cambio" de máximo
  500 caracteres con contador.
- **FR-007**: El motivo DEBE validarse sobre el texto sin espacios al inicio y al final: vacío →
  "Debe indicar el motivo del cambio."; menos de 10 caracteres → "El motivo del cambio debe tener
  al menos 10 caracteres.". Los mensajes DEBEN aparecer bajo el campo al salir de él o al intentar
  guardar, NO DEBEN aparecer antes de que el usuario interactúe, y con un motivo no válido NO DEBE
  enviarse nada.
- **FR-008**: El campo NO DEBE admitir más de 500 caracteres. El motivo DEBE enviarse sin espacios
  al inicio y al final, y solo cuando el documento está Aprobado.
- **FR-009**: En Borrador y Sin flujo, la ventana de edición NO DEBE mostrar el aviso de advertencia
  ni el campo de motivo, y DEBE comportarse como hoy.
- **FR-010**: Ante un rechazo de validación del motivo por parte del servidor, la interfaz DEBE
  mostrar el mensaje bajo el campo y mantener la ventana abierta con lo escrito.
- **FR-011**: Ante un conflicto de estado al editar, la interfaz DEBE cerrar la ventana, informar
  "El documento cambió de estado y ya no puede modificarse. La pantalla se actualizó con su estado
  actual." y recargar la ficha o el listado.
- **FR-012**: Ante un conflicto de estado al eliminar, la interfaz DEBE cerrar la ventana, informar
  "Solo se pueden eliminar documentos en borrador o sin flujo de aprobación. El listado se
  actualizó con su estado actual." y recargar el listado.
- **FR-013**: Si el servidor exige el motivo en una edición en la que la interfaz no lo pidió
  (porque el documento pasó a Aprobado con la ventana abierta), la interfaz DEBE tratarlo como el
  conflicto de estado de FR-011.
- **FR-014**: Los rechazos existentes de la edición y la eliminación (permisos, no encontrado,
  errores de campos, red) y la respuesta "sin cambios" DEBEN mantener su comportamiento actual.
- **FR-015**: La interfaz NO DEBE decidir el resultado de la edición ni de la eliminación: el estado
  y los metadatos mostrados después DEBEN provenir del servidor.
- **FR-016**: El campo de motivo DEBE tener etiqueta accesible, y sus mensajes de validación DEBEN
  quedar asociados al campo; el aviso de bloqueo DEBE ser anunciable por lectores de pantalla.
- **FR-017**: Todos los textos nuevos DEBEN estar en español y en inglés, tratar al usuario de usted
  y seguir la regla de punto final de oraciones completas.
- **FR-018**: Los documentos Sin flujo DEBEN verse y comportarse exactamente como hoy en la ficha,
  en el listado y en las ventanas de edición y eliminación.

### Key Entities *(include if feature involves data)*

- **Documento (ficha y fila del listado)**: su **estado del flujo**, su **autor** y el **rol** e
  identificador del usuario actual deciden las acciones de edición y eliminación y el aviso de
  bloqueo.
- **Solicitud de edición de metadatos**: incorpora un **motivo del cambio** opcional, que la
  interfaz pide y envía solo cuando el documento está Aprobado.
- **Aviso de bloqueo**: texto derivado del estado y del rol; no se guarda.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En el 100 % de las combinaciones de estado, rol y autoría, las acciones de edición y
  eliminación que ofrece la interfaz coinciden con las que el servidor acepta.
- **SC-002**: Ninguna edición de un documento Aprobado sale de la interfaz sin un motivo de al menos
  10 caracteres.
- **SC-003**: En el 100 % de las fichas de documentos En revisión, Aprobados o Archivados, el
  usuario lee el motivo del bloqueo sin ninguna interacción adicional, también en móvil.
- **SC-004**: Ante cualquier rechazo por estado, el usuario ve un mensaje que explica el motivo y la
  pantalla no queda mostrando un estado ni unas acciones distintas de las reales.
- **SC-005**: Cero cambios de comportamiento en los documentos Sin flujo (las pruebas existentes de
  edición y eliminación siguen pasando).
- **SC-006**: Todos los textos nuevos aparecen traducidos en la versión en inglés.

## Assumptions

- **Alcance de este repositorio**: las restricciones reales, los mensajes de rechazo, la bitácora
  EDIT_DOC con motivo y valores y el evento METADATA_CHANGED (criterios 1 a 8 y 10) son de
  `docurural-backend` (spec `009-workflow-edit-restrictions`, implementada y pendiente de
  validación). En el frontend quedan el criterio 9 (ocultar acciones y aviso "Bloqueado"), la
  captura del motivo del criterio 3 y la presentación de los rechazos de los criterios 7 y 8.
- **Contrato del servidor (existente)**: la edición acepta un `changeReason` opcional (máximo 500
  caracteres en cualquier estado; obligatorio con mínimo 10 tras quitar espacios en Aprobado;
  ignorado en Borrador y Sin flujo). Errores nuevos: 400 por motivo ausente, corto o largo; 409
  "El documento está [en revisión / aprobado / archivado] y no puede modificarse"; en la
  eliminación, 409 "Solo se pueden eliminar documentos en borrador o sin flujo de aprobación". El
  403 del EDITOR no autor se evalúa antes que el estado. La respuesta de éxito no cambia.
- **Datos disponibles**: la ficha y el listado ya reciben el estado del flujo y el autor de cada
  documento (HU-33, HU-42); no se necesita ningún dato nuevo del servidor.
- **Textos**: la interfaz usa sus propios textos traducibles para el aviso, la advertencia, la
  validación y los conflictos (el servidor solo responde en español). Los mensajes de validación
  del motivo siguen los del backend.
- **Eliminación solo en el listado**: hoy la ficha no ofrece "Eliminar"; esta historia no la añade.
- **Fuera de alcance**: mostrar el evento "Metadatos modificados tras la aprobación" y el historial
  (HU-41), reemplazo de archivo y su rechazo por estado (HU-34), archivar (HU-39) y bandeja de
  pendientes (HU-36). La entrega 1.3.0 añadirá esas piezas.
- **Despliegue**: HU-33, HU-35, HU-37, HU-38 y HU-40 forman una unidad en la entrega 1.2.0; con esta
  historia se completa el frontend de esa entrega.
- **Diseño**: no hay hand off de diseño; las decisiones visuales siguen los patrones de HU-35, HU-37
  y HU-38 y se validaron en las Clarifications del 2026-12-03.
