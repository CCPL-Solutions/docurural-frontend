# Feature Specification: Envío de documento a revisión (HU-35)

**Feature Branch**: `feature/hu-35`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Con base en @docs/DocuRural_HU_v2.0_FlujoAprobacion_v1_1.md , implementa
la HU-35. El back ya está implementado, puede ver dicha implementación en el proyecto
docurural-backend que está en la misma ruta de este proyecto. La spec en la cual se trabajo esto en
el back fue en la 005-submit-for-review. NO tenemos diseños, por lo que, si es necesario, debes
validar cualquier decisión conmigo."

## Clarifications

### Session 2026-12-03

- Q: ¿Dónde y cómo se muestra la acción "Enviar a revisión" en la ficha y en el listado? → A: En la
  ficha, botón primario con icono de envío en la cabecera, después de Descargar; mientras la acción
  está visible, Descargar pasa a secundario. En el listado, botón de icono de envío con tooltip
  "Enviar a revisión" en las acciones de fila (después de Descargar) y en las de la tarjeta móvil.
- Q: ¿Cómo se compone la ventana de confirmación? → A: Con el mismo esqueleto que la de eliminar
  documento: icono y título "¿Enviar a revisión?", el mensaje de la HU, la tarjeta del documento
  (formato, tamaño y autor), el campo "Nota para el revisor (opcional)" con contador 0/500 y los
  botones Cancelar y "Enviar a revisión".
- Q: ¿Qué hace la interfaz ante el conflicto "ya no está en borrador"? → A: Cierra la ventana,
  muestra el aviso de error con el mensaje del servidor y recarga automáticamente la ficha o el
  listado para mostrar el estado real.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - El autor envía su borrador a revisión desde la ficha (Priority: P1)

Un editor cargó un documento en una categoría que requiere aprobación (HU-33) y quedó en Borrador.
Al abrir su ficha ve la acción "Enviar a revisión". Al usarla, una ventana le pide confirmar y le
permite dejar una nota opcional para el revisor. Al confirmar, la ficha pasa a mostrar el estado
"En revisión" y la fecha y hora del envío, y la acción desaparece.

**Why this priority**: es la única salida del estado Borrador hacia la aprobación (RF-07). Sin esta
acción en la interfaz, los borradores que crea HU-33 no tienen salida para el usuario.

**Independent Test**: como autor de un documento en Borrador, abrir su ficha, enviarlo con una nota
y comprobar el aviso de éxito, la etiqueta "En revisión", la fecha de envío y que la acción ya no se
ofrece.

**Acceptance Scenarios**:

1. **Given** la ficha de un documento en Borrador abierta por su autor (ADMIN o EDITOR), **When**
   carga la ficha, **Then** la cabecera muestra el botón primario "Enviar a revisión" con icono de
   envío, después de Descargar, que pasa a secundario.
2. **Given** la acción visible, **When** el usuario la usa, **Then** se abre una ventana de
   confirmación con el texto "¿Enviar el documento ‘[título]’ a revisión? Mientras esté en revisión
   no podrá modificarlo.", la tarjeta del documento (formato, tamaño y autor), el campo "Nota para
   el revisor (opcional)" de hasta 500 caracteres con contador visible y los botones Cancelar y
   "Enviar a revisión".
3. **Given** la ventana abierta, **When** el usuario cancela o la cierra, **Then** no se envía nada y
   el documento sigue en Borrador.
4. **Given** la ventana abierta con o sin nota, **When** el usuario confirma, **Then** el botón de
   confirmación muestra que la operación está en curso y no se puede pulsar de nuevo; al terminar
   con éxito, la ventana se cierra y se muestra el aviso emergente "Documento enviado a revisión".
5. **Given** un envío exitoso, **When** la ficha se actualiza, **Then** la etiqueta de estado muestra
   "En revisión", aparece el dato "Enviado a revisión" con la fecha y hora del envío (formato
   dd/mm/aaaa hh:mm) y la acción "Enviar a revisión" ya no se muestra.
6. **Given** una nota de más de 500 caracteres, **When** el usuario intenta confirmar, **Then** la
   interfaz impide el envío e indica el límite; una nota vacía o solo de espacios se trata como
   ausente.

---

### User Story 2 - Envío desde el listado (Priority: P1)

El criterio 1 de la HU pide que la acción también esté en el listado de documentos (HU-15), para que
el autor envíe sus borradores sin abrir cada ficha. La ventana de confirmación es la misma; tras el
envío, la fila refleja el nuevo estado.

**Why this priority**: forma parte del criterio 1 de la HU y es la vía más rápida cuando el autor
tiene varios borradores listos.

**Independent Test**: en el listado (escritorio y móvil), con un borrador propio y uno ajeno,
comprobar que la acción solo aparece en el propio, enviarlo y comprobar que la fila muestra "En
revisión" y pierde la acción.

**Acceptance Scenarios**:

1. **Given** el listado con documentos en Borrador, **When** lo ve el autor de uno de ellos o un
   ADMIN, **Then** esa fila (o tarjeta en móvil) ofrece, después de Descargar, un botón de icono de
   envío con tooltip "Enviar a revisión" y nombre accesible que incluye el título del documento.
2. **Given** un envío exitoso desde el listado, **When** termina, **Then** se muestra el aviso
   emergente "Documento enviado a revisión" y el listado se actualiza conservando la página, la
   búsqueda y los filtros vigentes; la fila muestra la etiqueta "En revisión" y ya no ofrece la
   acción.

---

### User Story 3 - Solo el autor o un ADMIN ven la acción (Priority: P1)

La acción se ofrece únicamente a quien puede usarla: el autor del documento (si es ADMIN o EDITOR) o
cualquier ADMIN, y solo mientras el documento está en Borrador. Un EDITOR con permiso de aprobar ve
los borradores ajenos (HU-42), pero no puede enviarlos.

**Why this priority**: criterios 1 y 6 de la HU; mostrar una acción que el servidor va a rechazar
genera errores evitables.

**Independent Test**: con un borrador del EDITOR A, entrar como EDITOR A, EDITOR B aprobador, ADMIN y
READER, y comprobar en la ficha y el listado quién ve la acción.

**Acceptance Scenarios**:

1. **Given** un borrador del EDITOR A, **When** lo ve el EDITOR B (con o sin permiso de aprobar),
   **Then** no se muestra la acción ni en la ficha ni en el listado.
2. **Given** un borrador del EDITOR A, **When** lo ve un ADMIN, **Then** se muestra la acción.
3. **Given** un documento Sin flujo, En revisión, Aprobado o Archivado, **When** lo ve cualquier
   usuario, **Then** no se muestra la acción.
4. **Given** un usuario READER, **When** ve cualquier documento, **Then** no se muestra la acción.
5. **Given** que la decisión de mostrar la acción compara identificadores de usuario, **When** dos
   usuarios tienen el mismo nombre, **Then** solo el autor real ve la acción.

---

### User Story 4 - Errores del envío (Priority: P2)

Si el servidor rechaza el envío (otro usuario ya lo envió, se perdieron los permisos, el documento ya
no existe o falla la red), el usuario recibe un mensaje claro y la pantalla no queda en un estado
inconsistente.

**Why this priority**: autor y ADMIN pueden actuar a la vez sobre el mismo borrador (criterio 5); sin
un manejo claro el usuario no sabe qué pasó.

**Independent Test**: simular cada respuesta de error del servidor y comprobar el mensaje y el estado
de la pantalla.

**Acceptance Scenarios**:

1. **Given** que el documento ya no está en Borrador cuando se confirma, **When** el servidor
   responde con conflicto de estado, **Then** se informa "El documento ya no está en borrador. La
   pantalla se actualizó con su estado actual.", la ventana se cierra y la ficha o el listado se
   recargan automáticamente para mostrar el estado real (sin la acción si el documento ya no está en
   Borrador).
2. **Given** que el servidor rechaza por permisos ("No tiene permisos para enviar este documento" o
   "No tiene permisos para acceder a este documento"), **When** responde, **Then** se muestra ese
   mensaje y el documento no cambia en pantalla.
3. **Given** que el documento ya no existe, **When** el servidor responde "no encontrado", **Then**
   se informa que el documento no existe o fue eliminado.
4. **Given** un error de red o del servidor, **When** ocurre, **Then** se muestra un mensaje genérico
   de error y el usuario puede reintentar sin perder la nota escrita.

---

### Edge Cases

- **Doble clic**: mientras el envío está en curso no se puede confirmar de nuevo ni cerrar la ventana
  dejando el envío a medias.
- **Nota solo de espacios**: se envía como ausente; el envío se completa.
- **Nota exactamente de 500 caracteres**: se acepta; 501 se bloquea en la interfaz.
- **Categoría que dejó de requerir aprobación**: el borrador se puede enviar igual (HU-31, criterio
  5); la interfaz no consulta la categoría para mostrar la acción, solo el estado del documento.
- **Autor cuyo rol pasó a READER**: deja de ver la acción (los READER nunca envían).
- **Borrador RESTRICTED/CONFIDENTIAL de un EDITOR**: el EDITOR no lo ve (HU-29 prevalece, P-01 opción
  a), así que tampoco la acción; solo un ADMIN puede enviarlo.
- **Ficha de un documento En revisión cargada antes de esta versión del servidor** (sin fecha de
  envío): no se muestra el dato "Enviado a revisión" en lugar de mostrarlo vacío.
- **Documentos Sin flujo**: la ficha y el listado se ven exactamente como hoy.
- **Pantalla estrecha**: la acción es alcanzable en móvil (ficha y tarjetas del listado) y la ventana
  de confirmación se adapta al ancho.
- **Bloqueos de edición/eliminación En revisión**: corresponden a HU-40; esta historia no oculta las
  acciones Editar ni Eliminar de un documento En revisión.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La ficha del documento y el listado (filas de escritorio y tarjetas en móvil) DEBEN
  ofrecer la acción "Enviar a revisión" solo si el documento está en Borrador y el usuario actual es
  ADMIN, o es EDITOR y autor del documento (comparando identificadores). En la ficha, como botón
  primario con icono de envío en la cabecera, después de Descargar, que pasa a secundario mientras
  la acción está visible; en el listado, como botón de icono con tooltip, después de Descargar.
- **FR-002**: La acción DEBE abrir una ventana de confirmación con el mensaje "¿Enviar el documento
  ‘[título]’ a revisión? Mientras esté en revisión no podrá modificarlo.", con el mismo esqueleto
  que la de eliminar documento: título "¿Enviar a revisión?", tarjeta del documento (formato, tamaño
  y autor), campo opcional "Nota para el revisor (opcional)" de máximo 500 caracteres con contador y
  botones Cancelar y "Enviar a revisión".
- **FR-003**: La interfaz DEBE impedir confirmar con una nota de más de 500 caracteres e indicar el
  motivo; una nota vacía o de solo espacios DEBE enviarse como ausente.
- **FR-004**: Mientras el envío está en curso, la ventana DEBE indicar el progreso e impedir una
  segunda confirmación o el cierre.
- **FR-005**: Tras un envío exitoso, la interfaz DEBE cerrar la ventana, mostrar el aviso emergente
  "Documento enviado a revisión" y reflejar el estado "En revisión" en la vista de origen (ficha o
  listado) sin que el usuario recargue manualmente.
- **FR-006**: La ficha DEBE mostrar el dato "Enviado a revisión" con la fecha y hora del envío del
  ciclo en curso cuando el documento está En revisión y el servidor la informa; en otro caso NO DEBE
  mostrarlo. La ficha NO DEBE mostrar la nota del autor ni el historial (HU-41).
- **FR-007**: Tras un envío desde el listado, el listado DEBE actualizarse conservando la página, la
  búsqueda y los filtros vigentes.
- **FR-008**: Ante un conflicto de estado, la interfaz DEBE cerrar la ventana, recargar
  automáticamente la ficha o el listado (conservando página, búsqueda y filtros) e informar "El
  documento ya no está en borrador. La pantalla se actualizó con su estado actual." (adapta la frase
  de la HU, "Actualice la pantalla", a la recarga automática acordada).
- **FR-009**: Ante un rechazo por permisos, documento no encontrado o error de red, la interfaz DEBE
  mostrar un mensaje comprensible sin alterar el estado mostrado del documento; ante un error de red
  DEBE conservar la nota escrita para reintentar.
- **FR-010**: La interfaz NO DEBE decidir el resultado del envío: el estado, el ciclo y la fecha
  mostrados después del envío DEBEN provenir del servidor.
- **FR-011**: La acción DEBE tener un nombre accesible que identifique el documento, y la ventana
  DEBE ser operable por teclado y con lectores de pantalla.
- **FR-012**: Todos los textos nuevos DEBEN estar en español y en inglés, tratar al usuario de usted
  y seguir la regla de punto final de oraciones completas.
- **FR-013**: Los documentos que no están en Borrador, y en especial los Sin flujo, DEBEN verse y
  comportarse como hoy en la ficha y en el listado.

### Key Entities *(include if feature involves data)*

- **Documento**: su **estado del flujo** (Borrador → En revisión) decide si se ofrece la acción; su
  **autor** (identificador) decide quién la ve; la ficha gana la **fecha de envío** del ciclo en
  curso.
- **Solicitud de envío**: nota opcional para el revisor (≤ 500 caracteres).
- **Resultado del envío**: nuevo estado del flujo, número de ciclo y fecha y hora del envío que
  devuelve el servidor.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El autor envía un borrador a revisión en dos interacciones (acción + confirmar) desde la
  ficha o el listado, y ve el nuevo estado sin recargar la página.
- **SC-002**: En el 100 % de los casos, la acción solo aparece a usuarios a los que el servidor
  permitiría el envío (autor ADMIN/EDITOR o cualquier ADMIN, documento en Borrador).
- **SC-003**: Ningún envío duplicado se origina por doble clic o confirmación repetida desde la
  interfaz.
- **SC-004**: Ante cualquier rechazo del servidor, el usuario ve un mensaje que explica el motivo y
  la pantalla no queda mostrando un estado distinto al real tras la acción indicada.
- **SC-005**: Todos los textos nuevos aparecen traducidos en la versión en inglés.

## Assumptions

- **Alcance de este repositorio**: el cambio de estado, la numeración de ciclos (criterio 4), el
  registro del evento y la bitácora SUBMIT_DOC (criterios 3 y 8), y las validaciones de permiso,
  estado y concurrencia en el servidor son responsabilidad de `docurural-backend` (spec
  `005-submit-for-review`, ya implementada). En el frontend quedan los criterios 1, 2, 6 y 7 y la
  presentación de los errores del criterio 5.
- **Dependencia del backend**: existe la operación de envío, que acepta una nota opcional (≤ 500) y
  devuelve id, estado `IN_REVIEW`, número de ciclo y fecha de envío; los errores siguen el formato
  estándar (403 permisos, 404 no encontrado, 409 "El documento ya no está en borrador. Actualice la
  pantalla"). La consulta del documento por id devuelve además `submittedAt` (nulo fuera de En
  revisión). El listado ya devuelve el estado del flujo y el identificador del autor.
- **Textos**: la interfaz usa sus propios textos traducibles para el éxito; los mensajes de error
  del servidor se muestran con el mecanismo centralizado de errores HTTP.
- **Etiquetas de estado**: la ficha y el listado ya muestran la etiqueta de estado (HU-42); esta HU no
  las cambia.
- **Sin notificaciones**: el envío no avisa a ningún aprobador (v2.1); localizan los pendientes con el
  filtro "En revisión" hasta que exista la bandeja (HU-36).
- **Fuera de alcance**: bloqueos de edición/eliminación (HU-40), historial y nota del autor en la
  ficha (HU-41), bandeja de pendientes (HU-36), aprobar y devolver (HU-37/HU-38).
- **Despliegue**: HU-33, HU-35, HU-37, HU-38 y HU-40 forman una unidad en la entrega 1.2.0; esta
  historia no debe llegar a producción sola.
- **Diseño**: no hay hand off de diseño; las decisiones visuales se validan con el product owner y
  siguen los patrones existentes (acciones de cabecera de la ficha, acciones de fila del listado,
  diálogo de eliminar documento); se validaron en las Clarifications del 2026-12-03.
