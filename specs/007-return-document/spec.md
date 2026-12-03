# Feature Specification: Devolución de documento con observaciones (HU-38)

**Feature Branch**: `feature/hu-38`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Con base en @docs/DocuRural_HU_v2.0_FlujoAprobacion_v1_1.md , implementa
la HU-38. El back ya está implementado, puede ver dicha implementación en el proyecto
docurural-backend que está en la misma ruta de este proyecto. La spec en la cual se trabajo esto en
el back fue en la 007-return-document. NO tenemos diseños, por lo que si es necesario debes validar
cualquier decisión conmigo."

## Clarifications

### Session 2026-12-03

- Q: ¿Cómo se muestra la acción "Devolver con observaciones" en la cabecera de la ficha? → A: Botón
  secundario con icono de deshacer, entre Descargar y "Aprobar"; "Aprobar" sigue siendo la acción
  principal. Etiqueta completa: "Devolver con observaciones".
- Q: ¿Cuándo se muestran los errores de las observaciones? → A: El botón de confirmación está
  habilitado; al salir del campo o al intentar confirmar con un texto no válido, aparece el mensaje
  bajo el campo ("Debe indicar el motivo de la devolución." o "Las observaciones deben tener al
  menos 10 caracteres.") y no se envía nada.
- Q: ¿Qué muestra la ficha tras devolver? → A: Se cierra la ventana, aparece el aviso "Documento
  devuelto al autor con sus observaciones", la etiqueta pasa a "Borrador" y desaparecen "Aprobar" y
  "Devolver con observaciones". Mostrar destacadas las observaciones en la ficha corresponde a
  HU-41.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - El aprobador devuelve el documento desde la ficha (Priority: P1)

Un usuario con permiso de aprobar abre la ficha de un documento que otra persona envió a revisión
(HU-35) y que no cumple lo requerido. Usa la acción "Devolver con observaciones", escribe qué debe
corregirse y confirma. La ficha pasa a mostrar el estado "Borrador" y las acciones de revisión
desaparecen.

**Why this priority**: es la única otra salida del estado En revisión (D-03). Sin la acción en la
interfaz, un documento que no cumple solo podría aprobarse o quedarse en revisión indefinidamente.

**Independent Test**: como aprobador distinto del autor, abrir la ficha de un documento En revisión,
devolverlo con observaciones válidas y comprobar el aviso de éxito, la etiqueta "Borrador" y que ya
no se ofrecen "Aprobar" ni "Devolver con observaciones".

**Acceptance Scenarios**:

1. **Given** la ficha de un documento En revisión para la que el servidor indica que el usuario
   puede aprobar, **When** carga la ficha, **Then** la cabecera muestra, en este orden, Volver,
   Descargar (secundario), "Devolver con observaciones" (secundario, con icono de deshacer) y
   "Aprobar" (primario).
2. **Given** la acción visible, **When** el usuario la usa, **Then** se abre una ventana con el
   título "¿Devolver el documento?", un texto que explica que el documento volverá a borrador para
   que el autor lo corrija, la tarjeta del documento (formato, tamaño y autor), el campo obligatorio
   "Observaciones" de 10 a 1000 caracteres con contador visible y los botones Cancelar y "Devolver".
3. **Given** la ventana abierta, **When** el usuario cancela o la cierra, **Then** no se envía nada
   y el documento sigue En revisión.
4. **Given** observaciones válidas, **When** el usuario confirma, **Then** el botón de confirmación
   muestra que la operación está en curso y no se puede pulsar de nuevo; al terminar con éxito, la
   ventana se cierra y se muestra el aviso emergente "Documento devuelto al autor con sus
   observaciones".
5. **Given** una devolución exitosa, **When** la ficha se actualiza, **Then** la etiqueta de estado
   muestra "Borrador", deja de mostrarse el dato "Enviado a revisión" y no se ofrecen "Aprobar" ni
   "Devolver con observaciones", sin recargar la página.
6. **Given** observaciones con espacios al inicio o al final, **When** el usuario confirma, **Then**
   se envían sin esos espacios.

---

### User Story 2 - Las observaciones son obligatorias (Priority: P1)

El aprobador no puede devolver sin explicar el motivo. La ventana valida las observaciones y, si no
son válidas, indica qué falta sin enviar nada.

**Why this priority**: criterio 2 de la HU; las observaciones son lo que permite al autor saber qué
corregir.

**Independent Test**: en la ventana de devolución, salir del campo vacío, intentar confirmar con
solo espacios, con 9 caracteres y con 10; comprobar los mensajes y que solo con 10 se envía.

**Acceptance Scenarios**:

1. **Given** el campo vacío o con solo espacios, **When** el usuario sale del campo o pulsa
   "Devolver", **Then** bajo el campo aparece "Debe indicar el motivo de la devolución." y no se
   envía nada.
2. **Given** observaciones de 1 a 9 caracteres (sin contar espacios al inicio y al final), **When**
   el usuario sale del campo o pulsa "Devolver", **Then** aparece "Las observaciones deben tener al
   menos 10 caracteres." y no se envía nada.
3. **Given** un mensaje de validación visible, **When** el usuario corrige el texto hasta que sea
   válido, **Then** el mensaje desaparece.
4. **Given** el campo, **When** el usuario escribe, **Then** no puede superar 1000 caracteres y el
   contador muestra cuántos lleva.
5. **Given** que el servidor rechaza las observaciones por validación, **When** responde, **Then**
   el mensaje correspondiente se muestra bajo el campo y la ventana sigue abierta con el texto.
6. **Given** la ventana recién abierta, **When** el usuario aún no ha interactuado con el campo,
   **Then** no se muestra ningún mensaje de error.

---

### User Story 3 - Solo quien puede aprobar ve la acción (Priority: P1)

La acción "Devolver con observaciones" tiene las mismas condiciones de visibilidad que "Aprobar"
(HU-37, criterio 1): se ofrece únicamente cuando el servidor indica que el usuario actual puede
aprobar ese documento. La interfaz no deduce el permiso del rol.

**Why this priority**: criterio 1 de la HU; mostrar una acción que el servidor va a rechazar genera
errores evitables y, para el autor, sugiere que puede resolver lo suyo (D-03).

**Independent Test**: con un documento En revisión cargado por el EDITOR A, abrir la ficha como
EDITOR A aprobador, EDITOR B aprobador, EDITOR C sin permiso, ADMIN sin permiso y ADMIN con permiso,
y comprobar que "Devolver con observaciones" aparece exactamente cuando aparece "Aprobar".

**Acceptance Scenarios**:

1. **Given** un documento En revisión cargado por el usuario actual, **When** abre la ficha,
   **Then** no se muestra "Devolver con observaciones", aunque tenga el permiso.
2. **Given** un documento En revisión de otro usuario, **When** lo abre un ADMIN o EDITOR sin
   permiso de aprobar, **Then** no se muestra la acción.
3. **Given** un documento En revisión de otro usuario, **When** lo abre un usuario con permiso de
   aprobar, **Then** se muestran "Devolver con observaciones" y "Aprobar".
4. **Given** un documento Sin flujo, en Borrador, Aprobado o Archivado, **When** lo abre cualquier
   usuario, **Then** no se muestra la acción.
5. **Given** un servidor que no informa la indicación "puede aprobar", **When** se abre cualquier
   ficha, **Then** no se muestra la acción.

---

### User Story 4 - Errores de la devolución (Priority: P2)

Si el servidor rechaza la devolución (otro aprobador ya aprobó o devolvió el documento, se retiró
el permiso, el documento ya no existe o falla la red), el usuario recibe un mensaje claro y la
pantalla no queda mostrando un estado falso.

**Why this priority**: varios aprobadores pueden revisar a la vez (criterio 6) y el permiso se
valida en cada solicitud.

**Independent Test**: simular cada respuesta de error del servidor y comprobar el mensaje y el
estado de la pantalla.

**Acceptance Scenarios**:

1. **Given** que otro usuario ya aprobó o devolvió el documento, **When** el servidor responde con
   conflicto de estado, **Then** se informa "El documento ya fue procesado por otro usuario. La
   pantalla se actualizó con su estado actual.", la ventana se cierra y la ficha se recarga
   automáticamente para mostrar el estado real.
2. **Given** que el servidor rechaza por permisos (sin permiso de aprobar, autor del documento o
   sin acceso al documento), **When** responde, **Then** la ventana muestra "No tiene permisos para
   devolver este documento.", bloquea la confirmación y el documento no cambia en pantalla.
3. **Given** que el documento ya no existe, **When** el servidor responde "no encontrado", **Then**
   se informa que el documento no existe o fue eliminado y se bloquea la confirmación.
4. **Given** un error de red o del servidor, **When** ocurre, **Then** se muestra un mensaje
   genérico de error y el usuario puede reintentar sin perder las observaciones escritas.

---

### Edge Cases

- **Doble clic**: mientras la devolución está en curso no se puede confirmar de nuevo ni cerrar la
  ventana dejándola a medias.
- **Observaciones de exactamente 10 o 1000 caracteres**: se aceptan; la longitud se mide sobre el
  texto sin espacios al inicio y al final.
- **Texto pegado de más de 1000 caracteres**: el campo lo recorta al límite; nunca se envían más de
  1000 caracteres.
- **Permiso retirado con la ficha abierta**: las acciones siguen visibles hasta recargar; el
  servidor rechaza la devolución y la interfaz muestra el mensaje de permisos.
- **Documento RESTRICTED/CONFIDENTIAL**: solo un ADMIN aprobador lo ve (HU-29), así que solo a él
  se le puede ofrecer la acción.
- **Acciones de la cabecera**: "Enviar a revisión" nunca coincide con "Aprobar" ni con "Devolver
  con observaciones", porque una exige Borrador y las otras En revisión.
- **Después de devolver como ADMIN**: el ADMIN puede ver "Enviar a revisión" de inmediato, porque
  la regla vigente (HU-35) permite enviar al autor o a un ADMIN; es comportamiento esperado.
- **Pantalla estrecha**: las acciones son alcanzables en móvil y la ventana se adapta al ancho.
- **Listado de documentos**: no cambia; tras devolver, la fila muestra "Borrador" la próxima vez que
  se cargue.
- **Documentos Sin flujo**: la ficha se ve exactamente como hoy.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La ficha DEBE ofrecer la acción "Devolver con observaciones" exactamente en las mismas
  condiciones que "Aprobar": solo cuando el servidor indique que el usuario actual puede aprobar ese
  documento. Si no lo indica o lo indica negativamente, NO DEBE ofrecerla. La interfaz NO DEBE
  inferir el permiso a partir del rol ni de la sesión.
- **FR-002**: La acción DEBE mostrarse como botón secundario con icono de deshacer en la cabecera de
  la ficha, entre Descargar y "Aprobar". La acción NO DEBE ofrecerse en el listado.
- **FR-003**: La acción DEBE abrir una ventana con el mismo esqueleto que la de "Aprobar": título
  "¿Devolver el documento?", texto explicativo, tarjeta del documento (formato, tamaño y autor),
  campo obligatorio "Observaciones" de máximo 1000 caracteres con contador, y botones Cancelar y
  "Devolver".
- **FR-004**: Las observaciones DEBEN validarse sobre el texto sin espacios al inicio y al final:
  vacías → "Debe indicar el motivo de la devolución."; menos de 10 caracteres → "Las observaciones
  deben tener al menos 10 caracteres.". Los mensajes DEBEN aparecer bajo el campo al salir de él o
  al intentar confirmar, y NO DEBEN aparecer antes de que el usuario interactúe. Con observaciones
  no válidas NO DEBE enviarse nada.
- **FR-005**: El campo NO DEBE admitir más de 1000 caracteres. Las observaciones DEBEN enviarse sin
  espacios al inicio y al final.
- **FR-006**: Mientras la devolución está en curso, la ventana DEBE indicar el progreso e impedir
  una segunda confirmación o el cierre.
- **FR-007**: Tras una devolución exitosa, la interfaz DEBE cerrar la ventana, mostrar el aviso
  emergente "Documento devuelto al autor con sus observaciones" y reflejar en la ficha el estado
  "Borrador" sin las acciones "Aprobar" ni "Devolver con observaciones", sin recarga manual.
- **FR-008**: Ante un conflicto de estado, la interfaz DEBE cerrar la ventana, recargar
  automáticamente la ficha e informar "El documento ya fue procesado por otro usuario. La pantalla
  se actualizó con su estado actual." (como en HU-35 y HU-37).
- **FR-009**: Ante un rechazo de validación del servidor, la interfaz DEBE mostrar el mensaje bajo
  el campo y mantener la ventana abierta con el texto escrito.
- **FR-010**: Ante un rechazo por permisos, documento no encontrado o error de red, la interfaz
  DEBE mostrar un mensaje comprensible sin alterar el estado mostrado del documento; ante un error
  de red DEBE conservar las observaciones para reintentar.
- **FR-011**: La interfaz NO DEBE decidir el resultado de la devolución: el estado mostrado después
  DEBE provenir del servidor.
- **FR-012**: La ficha NO DEBE mostrar en esta historia las observaciones de la última devolución
  ni el historial del flujo (HU-41).
- **FR-013**: La acción DEBE tener un nombre accesible; la ventana DEBE ser operable por teclado y
  con lectores de pantalla, y los mensajes de validación DEBEN quedar asociados al campo.
- **FR-014**: Todos los textos nuevos DEBEN estar en español y en inglés, tratar al usuario de usted
  y seguir la regla de punto final de oraciones completas.
- **FR-015**: Los documentos que no están En revisión, y en especial los Sin flujo, DEBEN verse y
  comportarse como hoy en la ficha y en el listado.

### Key Entities *(include if feature involves data)*

- **Documento (ficha)**: su **estado del flujo** (En revisión → Borrador) y la indicación del
  servidor **"puede aprobar"** para el usuario actual deciden si se ofrece la acción.
- **Solicitud de devolución**: observaciones obligatorias (10 a 1000 caracteres).
- **Resultado de la devolución**: nuevo estado del flujo, ciclo, quién devolvió, fecha y
  observaciones registradas; esta historia solo usa el estado.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un aprobador devuelve un documento en revisión en tres interacciones (acción, escribir
  observaciones, confirmar) y ve el estado "Borrador" sin recargar la página.
- **SC-002**: En el 100 % de los casos, "Devolver con observaciones" aparece exactamente cuando
  aparece "Aprobar"; nunca al autor del documento.
- **SC-003**: Ninguna devolución se envía sin observaciones de al menos 10 caracteres, y ninguna se
  duplica por doble clic o confirmación repetida.
- **SC-004**: Ante cualquier rechazo del servidor, el usuario ve un mensaje que explica el motivo y
  la pantalla no queda mostrando un estado distinto al real tras la acción indicada.
- **SC-005**: Todos los textos nuevos aparecen traducidos en la versión en inglés.

## Assumptions

- **Alcance de este repositorio**: el cambio de estado, el evento RETURNED, la bitácora RETURN_DOC
  (criterios 3 y 8) y las validaciones de permiso, autoría, sensibilidad, observaciones y
  concurrencia (criterios 2 y 6) son de `docurural-backend` (spec `007-return-document`, ya
  implementada). En el frontend quedan los criterios 1, 2 (en la interfaz) y 7, y la presentación
  de los errores del criterio 6.
- **Indicador "puede aprobar" (existente)**: la consulta del documento por id ya devuelve
  `canApprove` (backend `008-can-approve-indicator`), con las mismas condiciones para aprobar y
  devolver. La ficha ya lo usa para "Aprobar" (HU-37).
- **Operación de devolución (existente)**: exige observaciones (10 a 1000 caracteres tras quitar
  espacios) y devuelve id, estado `DRAFT`, ciclo, quién devolvió, fecha, observaciones y el mensaje
  "Documento devuelto al autor con sus observaciones". Errores en el formato estándar: 400 con error
  de campo en las observaciones, 403 permisos (rol, acceso, permiso de aprobar o autoría), 404 no
  encontrado y 409 "El documento ya fue procesado por otro usuario. Actualice la pantalla".
- **Textos**: la interfaz usa sus propios textos traducibles para el éxito, el conflicto, los
  permisos y la validación (el servidor solo responde en español).
- **Criterio 4 (observaciones destacadas en la ficha)**: corresponde a HU-41 (entrega 1.3.0), que
  añadirá el historial; la consulta del documento no devuelve hoy las observaciones.
- **Criterio 5 (acciones del autor sobre el borrador)**: volver a enviar (HU-35) ya existe; editar
  metadatos sigue la regla vigente; reemplazar el archivo es HU-34 (1.3.0) y los bloqueos por
  estado son HU-40.
- **Sin notificaciones**: la devolución no avisa al autor (v2.1).
- **Fuera de alcance**: bloqueos por estado (HU-40), historial y observaciones en la ficha (HU-41),
  bandeja de pendientes (HU-36), reemplazo de archivo (HU-34).
- **Despliegue**: HU-33, HU-35, HU-37, HU-38 y HU-40 forman una unidad en la entrega 1.2.0; esta
  historia no debe llegar a producción sola.
- **Diseño**: no hay hand off de diseño; las decisiones visuales siguen los patrones de HU-35 y
  HU-37 y se validaron en las Clarifications del 2026-12-03.
