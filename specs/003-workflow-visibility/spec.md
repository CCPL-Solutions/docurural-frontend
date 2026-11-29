# Feature Specification: Visibilidad de documentos según el estado del flujo (HU-42)

**Feature Branch**: `feature/hu-42`

**Created**: 2026-11-29

**Status**: Implemented (validada el 2026-11-29)

**Input**: User description: "Con base en @docs/DocuRural_HU_v2.0_FlujoAprobacion_v1_1.md, implementa
la HU-42. IMPORTANTE: no hay un diseño previo, por lo que cualquier decisión de diseño debe ser
validada (en el paso de clarify o donde corresponda). El backend ya soporta la funcionalidad
(proyecto `docurural-backend`, spec `004-workflow-visibility`)."

## Clarifications

### Session 2026-11-29

- Q: ¿Cómo se presenta el acceso denegado en la ficha? → A: Pantalla vacía propia dentro de la
  ficha, análoga a "no encontrado" (candado, mensaje de permisos y "Volver a documentos").
- Q: ¿La etiqueta de estado en la ficha entra en esta HU? → A: Sí, solo la etiqueta en la cabecera
  de la ficha (adelanta el criterio 1 de HU-41); historial y visto bueno quedan para HU-41.
- Q: ¿Cómo debe verse la etiqueta de estado del flujo junto al título? → A: Píldora con icono propio
  por estado y texto, en el color de HU-41 (Borrador gris/lápiz, En revisión amarillo/reloj de
  arena, Aprobado verde/check, Archivado azul/caja de archivo), justo después del título y antes de
  la insignia de sensibilidad.
- Q: En la vista de tarjetas (móvil), ¿dónde va la etiqueta de estado? → A: En la fila de datos,
  como primer elemento, justo antes de la insignia de sensibilidad.
- Q: ¿Dónde va el filtro "Estado del flujo" en el panel de filtros avanzados? → A: Segundo campo,
  justo después de Categoría (fila de 5 campos, 6 para ADMIN; se reacomoda en 2 y 1 columnas como
  hoy); mismo orden en la versión móvil.
- Q: Si la vista previa o la descarga del archivo se rechaza por permisos con la ficha ya abierta,
  ¿qué pasa? → A: Vista previa rechazada: toda la ficha pasa a la pantalla de acceso denegado y se
  ocultan los datos. Descarga rechazada (ficha o listado): aviso emergente de error con "No tiene
  permisos para acceder a este documento.", sin cambiar la pantalla.
- Q: ¿Con qué texto aparece el estado "Sin flujo" en el filtro y en su etiqueta de filtro activo? →
  A: "Sin aprobación" (inglés: "No approval").

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver el estado del flujo de cada documento en el listado y la búsqueda (Priority: P1)

Un usuario abre el repositorio de documentos o hace una búsqueda. Junto al título de cada documento
ve una etiqueta con su estado en el flujo de aprobación (Borrador, En revisión, Aprobado o
Archivado), de modo que distingue de un vistazo los documentos oficiales de los que aún están en
trámite. Los documentos Sin flujo (todos los del MVP y los de categorías sin aprobación) no muestran
etiqueta y se ven exactamente como hoy.

**Why this priority**: es el criterio 6 de la HU y la base del resto: sin la etiqueta, el autor y los
aprobadores no pueden reconocer los documentos en curso que el sistema ya les entrega.

**Independent Test**: con un documento en cada estado visible para el usuario, abrir el listado (vista
de tabla y vista de tarjetas) y una búsqueda, y comprobar que cada uno muestra su etiqueta y que los
Sin flujo no muestran ninguna.

**Acceptance Scenarios**:

1. **Given** un documento en Borrador, En revisión, Aprobado o Archivado, **When** aparece en el
   listado o en los resultados de búsqueda, **Then** muestra junto al título la etiqueta de su estado
   con texto y color distinguibles.
2. **Given** un documento Sin flujo, **When** aparece en el listado o en la búsqueda, **Then** no
   muestra etiqueta de estado y su fila es idéntica a la actual.
3. **Given** la vista en tarjetas (pantalla estrecha), **When** se muestra un documento con estado,
   **Then** la etiqueta aparece también en la tarjeta, como primer elemento de la fila de datos
   (antes de la sensibilidad), legible sin depender de información emergente.
4. **Given** un usuario de tecnologías de apoyo, **When** recorre la fila de un documento con estado,
   **Then** el estado se anuncia como texto, no solo por su color.

---

### User Story 2 - Filtrar por "Estado del flujo" (Priority: P1)

En el panel de filtros avanzados (y su equivalente en móvil), el usuario encuentra el filtro "Estado
del flujo". Al elegir un estado, el listado muestra solo los documentos en ese estado, combinado con
los demás filtros y con la búsqueda por texto. El filtro aparece entre los filtros activos y se puede
quitar por separado. Las opciones ofrecidas dependen de lo que el usuario puede ver: un lector solo
ve Sin flujo, Aprobado y Archivado.

**Why this priority**: hasta que exista la bandeja de pendientes (HU-36, entrega 1.3.0), es la única
forma de que un aprobador localice lo que debe revisar (sección 9.4 de las HU: filtro "En revisión").

**Independent Test**: como aprobador, filtrar por "En revisión" combinado con una categoría y
comprobar que solo aparecen documentos en ese estado y categoría; quitar solo el filtro de estado y
comprobar que se conserva el de categoría; como lector, comprobar que las opciones no incluyen
Borrador ni En revisión.

**Acceptance Scenarios**:

1. **Given** el panel de filtros abierto, **When** el usuario despliega "Estado del flujo", **Then**
   ve una opción para no filtrar por estado y las opciones de estado que le corresponden, con sus
   nombres en el idioma de la interfaz.
2. **Given** un READER, **When** despliega el filtro, **Then** solo encuentra Sin aprobación,
   Aprobado y Archivado.
3. **Given** un ADMIN, un EDITOR o un usuario con permiso de aprobar, **When** despliega el filtro,
   **Then** encuentra los cinco estados.
4. **Given** el usuario elige un estado y aplica los filtros, **When** se recarga el listado, **Then**
   solo aparecen documentos en ese estado, combinado con categoría, área, fechas, subido por y texto,
   y el recuento y la paginación corresponden a ese resultado.
5. **Given** un filtro de estado aplicado, **When** el usuario mira los filtros activos, **Then**
   aparece una etiqueta "Estado del flujo: [estado]" que puede quitar de forma individual sin
   afectar a los demás filtros.
6. **Given** un filtro de estado aplicado, **When** el usuario usa "Limpiar filtros", **Then** el
   filtro de estado también se limpia.
7. **Given** un filtro de estado sin resultados, **When** se recarga el listado, **Then** se muestra
   el estado vacío habitual de "sin resultados para los filtros".
8. **Given** el contador de filtros activos del botón de filtros, **When** hay un filtro de estado
   aplicado, **Then** el contador lo incluye.

---

### User Story 3 - Acceso directo a un documento no visible (Priority: P1)

Un usuario abre por URL (o desde un enlace guardado) la ficha de un documento que no puede ver por su
estado en el flujo, o por su sensibilidad. El sistema rechaza el acceso y la ficha muestra un estado
claro de "sin permiso", en lugar de presentarlo como un error de conexión.

**Why this priority**: el criterio 4 de la HU convierte en habitual un caso hoy marginal: un enlace a
un borrador compartido fuera del círculo del autor y los aprobadores. Hoy la ficha trata ese rechazo
como un fallo de red, lo que confunde al usuario.

**Independent Test**: como READER, abrir la URL de la ficha de un documento en Borrador y comprobar
que se muestra el estado de "sin permiso", sin datos del documento y sin el mensaje de "verifique su
conexión".

**Acceptance Scenarios**:

1. **Given** un documento que el usuario no puede ver, **When** abre su ficha por URL, **Then** la
   ficha no muestra ningún dato del documento y presenta el estado de acceso denegado con el mensaje
   "No tiene permisos para acceder a este documento." y una salida hacia el listado de documentos.
2. **Given** ese rechazo, **When** el usuario observa la pantalla, **Then** no ve el mensaje de error
   de conexión ni la acción de reintentar.
3. **Given** un documento inexistente o eliminado, **When** se abre su ficha, **Then** se mantiene el
   estado actual de "documento no encontrado".
4. **Given** un documento que el usuario sí puede ver, **When** el permiso de visualizar o descargar
   el archivo se rechaza (por ejemplo, porque le retiraron el permiso de aprobar mientras tenía la
   ficha abierta), **Then** se comunica el rechazo con el mensaje de permisos, no como error de red:
   si se rechaza la vista previa, toda la ficha pasa a la pantalla de acceso denegado y deja de
   mostrar los datos ya cargados; si se rechaza la descarga (desde la ficha o el listado), aparece un
   aviso emergente de error y la pantalla no cambia.
5. **Given** el estado de acceso denegado, **When** se muestra, **Then** es una pantalla vacía
   propia dentro de la ficha, análoga a la de "no encontrado": icono de candado, el mensaje de
   permisos y el botón "Volver a documentos" (no redirige ni usa solo un aviso emergente).

---

### User Story 4 - Estado del documento en su ficha (Priority: P2)

En la ficha de un documento con estado en el flujo, el usuario ve la misma etiqueta de estado que en
el listado, para confirmar si el documento que consulta es oficial.

**Why this priority**: completa la coherencia de US1 en la pantalla de detalle; el historial y el
visto bueno (resto de HU-41) quedan para la entrega 1.3.0.

**Independent Test**: abrir la ficha de un documento en Borrador y de uno Sin flujo y comprobar que
el primero muestra la etiqueta y el segundo no.

**Acceptance Scenarios**:

1. **Given** un documento en Borrador, En revisión, Aprobado o Archivado, **When** se abre su ficha,
   **Then** muestra la etiqueta de su estado en la cabecera de la ficha.
2. **Given** un documento Sin flujo, **When** se abre su ficha, **Then** no muestra etiqueta de
   estado.
3. **Given** cualquier documento, **When** se abre su ficha, **Then** no aparecen las secciones
   "Visto bueno" ni "Historial del flujo" (quedan para HU-41).

---

### User Story 5 - Sin documentos en flujo, la interfaz no cambia (Priority: P1)

Mientras ninguna categoría tenga activada la aprobación, todos los documentos son Sin flujo: el
listado, la búsqueda, la ficha y el dashboard se ven igual que antes, salvo el nuevo filtro "Estado
del flujo".

**Why this priority**: HU-42 es la de mayor riesgo de regresión (sección 9.3 de las HU).

**Independent Test**: con una base sin documentos en flujo, comparar listado, búsqueda, ficha y
dashboard de cada rol antes y después del cambio; las capturas E2E existentes solo cambian por el
nuevo campo del panel de filtros.

**Acceptance Scenarios**:

1. **Given** solo documentos Sin flujo, **When** cualquier rol abre el listado, la búsqueda o la
   ficha, **Then** ninguna fila ni ficha muestra etiqueta de estado.
2. **Given** la misma base, **When** un usuario abre el dashboard, **Then** la pantalla es idéntica;
   los valores que cambian para EDITOR y READER (exclusión de documentos RESTRICTED y CONFIDENTIAL)
   vienen calculados por el servidor y no requieren cambios en la interfaz.

---

### Edge Cases

- **Opciones de estado no disponibles**: si las opciones del panel de filtros no traen estados (por
  ejemplo, un servidor anterior a HU-42), el filtro de estado no se muestra y el resto del panel
  funciona como hoy.
- **Estado desconocido en un documento**: si un documento llega con un estado que la interfaz no
  reconoce, se trata como Sin flujo (sin etiqueta), sin romper la fila.
- **Filtro de estado no visible manipulado** (por ejemplo, en la URL): el servidor devuelve una lista
  vacía; la interfaz muestra el estado vacío habitual sin error.
- **Valor de estado inválido**: si el servidor responde con error de validación, se comunica como el
  resto de errores de carga del listado.
- **Permiso de aprobar retirado durante la sesión**: en la siguiente recarga del listado los
  borradores ajenos desaparecen; si el usuario tenía uno abierto, al recargar su ficha aplica US3.
  Las opciones del filtro no se recalculan hasta que se vuelvan a pedir.
- **Documento que deja de ser visible entre el listado y la ficha**: aplica US3.
- **Dashboard**: los "últimos 10 documentos" del dashboard no muestran la etiqueta de estado (fuera
  de los criterios de HU-42); solo cambian sus valores, calculados por el servidor.
- **Carga individual o múltiple**: los mensajes de carga no cambian en esta HU (el aviso de borrador
  es HU-33, entrega 1.2.0).

## Requirements *(mandatory)*

### Functional Requirements

**Etiqueta de estado**

- **FR-001**: El listado (tabla y tarjetas) y los resultados de búsqueda DEBEN mostrar, junto al
  título de cada documento en Borrador, En revisión, Aprobado o Archivado, una etiqueta con el nombre
  del estado. Los documentos Sin flujo NO DEBEN mostrar etiqueta.
- **FR-002**: La etiqueta DEBE ser una píldora con icono propio por estado y el nombre del estado,
  en el color de la convención de HU-41: Borrador (gris, icono de lápiz), En revisión (amarillo,
  reloj de arena), Aprobado (verde, check) y Archivado (azul, caja de archivo). DEBE ir justo
  después del título y antes de la insignia de sensibilidad; en la vista de tarjetas, como primer
  elemento de la fila de datos, justo antes de la insignia de sensibilidad. El color NO DEBE ser el
  único medio para distinguirlos.
- **FR-003**: La etiqueta DEBE ser la misma pieza visual en todas las pantallas donde aparezca, para
  que HU-41 la reutilice.
- **FR-003a**: La cabecera de la ficha del documento DEBE mostrar la misma etiqueta de estado (salvo
  en Sin flujo). Las secciones "Visto bueno" e "Historial del flujo" NO forman parte de esta HU.

**Filtro "Estado del flujo"**

- **FR-004**: El panel de filtros avanzados y su versión móvil DEBEN incluir el filtro "Estado del
  flujo", de selección única, con una opción para no filtrar y las opciones de estado que el servidor
  indica para el usuario, en el orden Sin aprobación (estado Sin flujo), Borrador, En revisión,
  Aprobado, Archivado. DEBE
  ubicarse como segundo campo, justo después de Categoría, tanto en el panel de escritorio como en
  la versión móvil.
- **FR-005**: El filtro DEBE combinarse con la búsqueda por texto y con los filtros existentes, y
  aplicarse con el mismo mecanismo que ellos (incluida la vuelta a la primera página).
- **FR-006**: Un filtro de estado aplicado DEBE mostrarse entre los filtros activos con la etiqueta
  "Estado del flujo: [estado]" (para Sin flujo, "Estado del flujo: Sin aprobación"), poderse quitar
  individualmente, contarse en el contador de filtros
  activos y limpiarse con "Limpiar filtros".
- **FR-007**: Si el servidor no ofrece opciones de estado, el filtro NO DEBE mostrarse.

**Acceso denegado**

- **FR-008**: Cuando el servidor rechace por falta de permisos la consulta de la ficha de un
  documento, la interfaz DEBE presentar, dentro de la propia ficha, una pantalla vacía de acceso
  denegado análoga a la de "no encontrado" (icono de candado, el mensaje "No tiene permisos para
  acceder a este documento." y el botón "Volver a documentos"), sin datos del documento, y NO DEBE
  presentarlo como error de conexión ni redirigir.
- **FR-009**: Cuando el servidor rechace por falta de permisos la vista previa del archivo, la ficha
  DEBE pasar a la pantalla de acceso denegado de FR-008 y dejar de mostrar los datos ya cargados.
  Cuando rechace la descarga (desde la ficha, el listado o el dashboard), la interfaz DEBE mostrar un aviso
  emergente de error con "No tiene permisos para acceder a este documento." sin cambiar la pantalla.
  Ninguno de los dos casos DEBE presentarse como error de red.

**Transversales**

- **FR-010**: Todos los textos nuevos (nombres de estado, filtro, etiqueta de filtro activo, acceso
  denegado) DEBEN estar en español y en inglés, tratar al usuario de usted y seguir la regla de punto
  final de oraciones completas.
- **FR-011**: La visibilidad de los documentos la decide el servidor; la interfaz NO DEBE filtrar ni
  ocultar documentos por su cuenta ni deducir permisos de visibilidad.
- **FR-012**: Sin documentos en flujo, el listado, la búsqueda, la ficha y el dashboard DEBEN verse
  como antes, salvo el nuevo filtro.

### Key Entities *(include if feature involves data)*

- **Documento**: gana el atributo **estado del flujo** (Sin flujo, Borrador, En revisión, Aprobado,
  Archivado) en el listado, la búsqueda y la ficha. En esta spec "Sin flujo" es el nombre del
  estado en el dominio (HU); en la interfaz se muestra como **"Sin aprobación"** ("No approval").
- **Opciones de filtro**: ganan la lista de **estados del flujo** que el usuario puede filtrar.
- **Filtros activos**: ganan el **estado del flujo** aplicado.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un aprobador localiza todos los documentos que esperan revisión con un solo filtro y en
  menos de 30 segundos.
- **SC-002**: En el 100 % de los documentos en Borrador, En revisión, Aprobado o Archivado que se
  muestran en el listado o la búsqueda, el usuario identifica su estado sin abrir el documento.
- **SC-003**: El 100 % de los accesos directos a un documento no visible terminan en el estado de
  acceso denegado, sin mostrar datos del documento ni el mensaje de error de conexión.
- **SC-004**: Con todos los documentos Sin flujo, ninguna pantalla cambia salvo el panel de filtros.
- **SC-005**: Todos los textos nuevos aparecen traducidos en la versión en inglés.

## Assumptions

- **Alcance de este repositorio**: la regla de visibilidad (sensibilidad + estado), el filtrado
  silencioso del listado, la búsqueda y el dashboard, el 403 por acceso directo, el registro de
  ACCESS_DENIED, VIEW y DOWNLOAD, el rendimiento (criterio 9) y la corrección de los documentos
  preexistentes a Sin flujo son responsabilidad de `docurural-backend` (spec
  `004-workflow-visibility`, ya implementada). Criterios 1, 2, 3, 5, 7, 8 y 9 de la HU: solo
  backend; criterios 4 y 6: backend y frontend.
- **Dependencia del backend**: `GET /api/documents` acepta el parámetro opcional `workflowStatus`,
  cada documento incluye `workflowStatus` y `activeFilters` incluye `workflowStatus`;
  `GET /api/documents/filter-options` incluye `workflowStatuses` (cinco valores para ADMIN y EDITOR,
  tres para READER); la ficha (`GET /api/documents/{id}`) ya incluye `workflowStatus` desde HU-33;
  `/{id}`, `/{id}/view` y `/{id}/download` responden 403 con "No tiene permisos para acceder a este
  documento" a quien no puede ver el documento. No existe `GET /api/documents/search`: la búsqueda
  es el mismo listado con `q`.
- **Dashboard**: no requiere cambios en la interfaz; sus valores ya llegan filtrados del servidor.
- **Diseño**: no hay hand off de diseño para esta HU. Las decisiones visuales (forma y colores de la
  etiqueta, ubicación del filtro en el panel, presentación del acceso denegado) siguen los patrones
  existentes (insignia de sensibilidad, filtro de categoría, estado vacío de "no encontrado") y se
  validaron en las Clarifications del 2026-11-29.
- **Plan de entregas**: la sección 9.2 de las HU sitúa las etiquetas y el filtro en el frontend
  1.2.0; se implementan ahora, sobre el backend 1.1.0 que ya los soporta. Mientras no haya
  documentos en flujo solo es visible el filtro.
- **Fuera de alcance**: bandeja de pendientes (HU-36), envío, aprobación, devolución y archivo
  (HU-35, HU-37 a HU-39), bloqueos (HU-40), historial y visto bueno de la ficha (HU-41; de ella solo
  se adelanta la etiqueta de estado de la cabecera) y el aviso de
  borrador en la carga (HU-33).
- **Punto abierto P-01**: resuelto con la opción (a) en el backend; un EDITOR autor de un documento
  RESTRICTED en Borrador no lo ve, y la interfaz no lo compensa.
