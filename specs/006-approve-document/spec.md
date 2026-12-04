# Feature Specification: Aprobación de documento — visto bueno digital (HU-37)

**Feature Branch**: `feature/hu-37`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Con base en @docs/DocuRural_HU_v2.0_FlujoAprobacion_v1_1.md , implementa
la HU-37. El back ya está implementado, puede ver dicha implementación en el proyecto
docurural-backend que está en la misma ruta de este proyecto. La spec en la cual se trabajo esto en
el back fue en la 006-approve-document. NO tenemos diseños, por lo que, si es necesario, debes
validar cualquier decisión conmigo."

## Clarifications

### Session 2026-12-03

- Q: La sesión no informa si el usuario tiene el permiso de aprobar, y la ficha del documento
  tampoco. ¿Cómo sabe la interfaz si debe mostrar "Aprobar"? → A: El servidor añade a la consulta
  del documento por id una indicación "puede aprobar", calculada en cada consulta con los datos
  vigentes (permiso, usuario activo, no autor, documento En revisión y regla de sensibilidad). Es un
  cambio previo en `docurural-backend`; la interfaz solo la obedece.
- Q: ¿Dónde y cómo se muestra la acción "Aprobar"? → A: Solo en la ficha (la HU no la pide en el
  listado), igual que "Enviar a revisión" (HU-35): botón primario con icono de aprobación en la
  cabecera, después de Descargar, que pasa a secundario mientras la acción está visible.
- Q: ¿Qué muestra la ficha tras aprobar? → A: Se cierra la ventana, aparece el aviso "Documento
  aprobado", la ficha se actualiza con la etiqueta "Aprobado" y la acción desaparece. La sección
  "Visto bueno" con los datos de la aprobación corresponde a HU-41.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - El aprobador da su visto bueno desde la ficha (Priority: P1)

Un usuario con permiso de aprobar abre la ficha de un documento que otro usuario envió a revisión
(HU-35). Ve la acción "Aprobar". Al usarla, una ventana le advierte que el documento quedará
bloqueado y le permite dejar un comentario opcional. Al confirmar, la ficha pasa a mostrar el estado
"Aprobado" y la acción desaparece.

**Why this priority**: es el momento en que un documento se vuelve oficial (RF-07). Sin la acción en
la interfaz, los documentos En revisión no tienen salida para el usuario.

**Independent Test**: como aprobador distinto del autor, abrir la ficha de un documento En revisión,
aprobarlo con un comentario y comprobar el aviso de éxito, la etiqueta "Aprobado" y que la acción ya
no se ofrece.

**Acceptance Scenarios**:

1. **Given** la ficha de un documento En revisión para la que el servidor indica que el usuario
   puede aprobar, **When** carga la ficha, **Then** la cabecera muestra el botón primario "Aprobar"
   con icono de aprobación, después de Descargar, que pasa a secundario.
2. **Given** la acción visible, **When** el usuario la usa, **Then** se abre una ventana de
   confirmación con el título "¿Aprobar el documento?", el texto "Al aprobar, el documento quedará
   bloqueado y no podrá modificarse.", la tarjeta del documento (formato, tamaño y autor), el campo
   "Comentario (opcional)" de hasta 1000 caracteres con contador visible y los botones Cancelar y
   "Aprobar".
3. **Given** la ventana abierta, **When** el usuario cancela o la cierra, **Then** no se envía nada y
   el documento sigue En revisión.
4. **Given** la ventana abierta con o sin comentario, **When** el usuario confirma, **Then** el botón
   de confirmación muestra que la operación está en curso y no se puede pulsar de nuevo; al terminar
   con éxito, la ventana se cierra y se muestra el aviso emergente "Documento aprobado".
5. **Given** una aprobación exitosa, **When** la ficha se actualiza, **Then** la etiqueta de estado
   muestra "Aprobado", deja de mostrarse el dato "Enviado a revisión" y la acción "Aprobar" ya no se
   ofrece.
6. **Given** un comentario de más de 1000 caracteres, **When** el usuario intenta confirmar,
   **Then** la interfaz impide la aprobación e indica el límite; un comentario vacío o solo de
   espacios se trata como ausente.

---

### User Story 2 - Solo quien puede aprobar ve la acción (Priority: P1)

La acción se ofrece únicamente cuando el servidor indica que el usuario actual puede aprobar ese
documento: usuario activo con permiso de aprobar, que no es el autor, documento En revisión y, si
es RESTRICTED o CONFIDENTIAL, usuario ADMIN. La interfaz no deduce el permiso del rol.

**Why this priority**: criterio 1 de la HU; mostrar una acción que el servidor va a rechazar genera
errores evitables y, para el autor, sugiere que puede aprobar lo suyo (D-03).

**Independent Test**: con un documento En revisión cargado por el EDITOR A, abrir la ficha como
EDITOR A aprobador, EDITOR B aprobador, EDITOR C sin permiso, ADMIN sin permiso y ADMIN con permiso,
y comprobar quién ve la acción.

**Acceptance Scenarios**:

1. **Given** un documento En revisión cargado por el usuario actual, **When** abre la ficha,
   **Then** no se muestra "Aprobar", aunque tenga el permiso.
2. **Given** un documento En revisión de otro usuario, **When** lo abre un ADMIN o EDITOR sin
   permiso de aprobar, **Then** no se muestra "Aprobar".
3. **Given** un documento En revisión de otro usuario, **When** lo abre un usuario con permiso de
   aprobar, **Then** se muestra "Aprobar".
4. **Given** un documento Sin flujo, en Borrador, Aprobado o Archivado, **When** lo abre cualquier
   usuario, **Then** no se muestra "Aprobar".
5. **Given** un servidor que no informa la indicación "puede aprobar", **When** se abre cualquier
   ficha, **Then** no se muestra "Aprobar".

---

### User Story 3 - Errores de la aprobación (Priority: P2)

Si el servidor rechaza la aprobación (otro aprobador ya lo aprobó o lo devolvió, se retiró el
permiso, el documento ya no existe o falla la red), el usuario recibe un mensaje claro y la pantalla
no queda mostrando un estado falso.

**Why this priority**: varios aprobadores pueden revisar a la vez el mismo documento (criterio 7) y
el permiso se valida en cada solicitud (criterio 8).

**Independent Test**: simular cada respuesta de error del servidor y comprobar el mensaje y el estado
de la pantalla.

**Acceptance Scenarios**:

1. **Given** que otro usuario ya aprobó o devolvió el documento, **When** el servidor responde con
   conflicto de estado, **Then** se informa "El documento ya fue procesado por otro usuario. La
   pantalla se actualizó con su estado actual.", la ventana se cierra y la ficha se recarga
   automáticamente para mostrar el estado real (sin la acción).
2. **Given** que el servidor rechaza por permisos (sin permiso de aprobar, autor del documento o
   sin acceso al documento), **When** responde, **Then** la ventana muestra "No tiene permisos para
   aprobar este documento.", bloquea la confirmación y el documento no cambia en pantalla. (Como en
   HU-35, la interfaz usa su propio texto traducible y no el del servidor, que solo existe en
   español.)
3. **Given** que el documento ya no existe, **When** el servidor responde "no encontrado", **Then**
   se informa que el documento no existe o fue eliminado.
4. **Given** un error de red o del servidor, **When** ocurre, **Then** se muestra un mensaje genérico
   de error y el usuario puede reintentar sin perder el comentario escrito.

---

### Edge Cases

- **Doble clic**: mientras la aprobación está en curso no se puede confirmar de nuevo ni cerrar la
  ventana dejándola a medias.
- **Comentario exactamente de 1000 caracteres**: se acepta; 1001 se bloquea en la interfaz.
- **Permiso retirado con la ficha abierta**: la acción sigue visible hasta recargar; el servidor
  rechaza la aprobación con "No tiene permisos para aprobar documentos" y la interfaz lo muestra.
- **Documento sin huella SHA-256**: la aprobación se completa igual; la interfaz no muestra la
  huella (su consulta es de HU-41).
- **Documento RESTRICTED/CONFIDENTIAL**: solo un ADMIN aprobador lo ve (HU-29), así que solo a él
  puede ofrecérsele la acción.
- **Acciones Enviar a revisión y Aprobar**: nunca coinciden, porque una exige Borrador y la otra En
  revisión.
- **Bloqueos de edición/eliminación del documento Aprobado**: corresponden a HU-40; esta historia no
  oculta Editar ni Eliminar.
- **Listado de documentos**: no cambia; tras aprobar, la fila muestra "Aprobado" la próxima vez que
  se cargue.
- **Pantalla estrecha**: la acción es alcanzable en móvil y la ventana se adapta al ancho.
- **Documentos Sin flujo**: la ficha se ve exactamente como hoy.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La ficha del documento DEBE ofrecer la acción "Aprobar" solo cuando el servidor indique
  que el usuario actual puede aprobar ese documento; si no lo indica o lo indica negativamente, NO
  DEBE ofrecerla. La interfaz NO DEBE inferir el permiso a partir del rol ni de la sesión.
- **FR-002**: La acción DEBE mostrarse como botón primario con icono de aprobación en la cabecera de
  la ficha, después de Descargar, que pasa a secundario mientras la acción está visible. La acción
  NO DEBE ofrecerse en el listado.
- **FR-003**: La acción DEBE abrir una ventana de confirmación con el mismo esqueleto que la de
  "Enviar a revisión": título "¿Aprobar el documento?", texto "Al aprobar, el documento quedará
  bloqueado y no podrá modificarse.", tarjeta del documento (formato, tamaño y autor), campo
  "Comentario (opcional)" de máximo 1000 caracteres con contador, y botones Cancelar y "Aprobar".
- **FR-004**: La interfaz DEBE impedir confirmar con un comentario de más de 1000 caracteres e
  indicar el motivo; un comentario vacío o de solo espacios DEBE enviarse como ausente.
- **FR-005**: Mientras la aprobación está en curso, la ventana DEBE indicar el progreso e impedir una
  segunda confirmación o el cierre.
- **FR-006**: Tras una aprobación exitosa, la interfaz DEBE cerrar la ventana, mostrar el aviso
  emergente "Documento aprobado" y reflejar en la ficha el estado "Aprobado" sin la acción, sin que
  el usuario recargue manualmente.
- **FR-007**: Ante un conflicto de estado, la interfaz DEBE cerrar la ventana, recargar
  automáticamente la ficha e informar "El documento ya fue procesado por otro usuario. La pantalla
  se actualizó con su estado actual." (adapta la frase de la HU, "Actualice la pantalla", a la
  recarga automática, como en HU-35).
- **FR-008**: Ante un rechazo por permisos, documento no encontrado o error de red, la interfaz DEBE
  mostrar un mensaje comprensible sin alterar el estado mostrado del documento; ante un error de red
  DEBE conservar el comentario escrito para reintentar.
- **FR-009**: La interfaz NO DEBE decidir el resultado de la aprobación: el estado mostrado después
  DEBE provenir del servidor.
- **FR-010**: La ficha NO DEBE mostrar en esta historia los datos del visto bueno (aprobador, fecha,
  comentario, huella) ni el historial del flujo (HU-41).
- **FR-011**: La acción DEBE tener un nombre accesible, y la ventana DEBE ser operable por teclado y
  con lectores de pantalla.
- **FR-012**: Todos los textos nuevos DEBEN estar en español y en inglés, tratar al usuario de usted
  y seguir la regla de punto final de oraciones completas.
- **FR-013**: Los documentos que no están En revisión, y en especial los Sin flujo, DEBEN verse y
  comportarse como hoy en la ficha y en el listado.

### Key Entities *(include if feature involves data)*

- **Documento (ficha)**: su **estado del flujo** (En revisión → Aprobado) y la nueva indicación del
  servidor **"puede aprobar"** para el usuario actual deciden si se ofrece la acción.
- **Solicitud de aprobación**: comentario opcional (≤ 1000 caracteres).
- **Resultado de la aprobación**: nuevo estado del flujo y datos del visto bueno que devuelve el
  servidor; esta historia solo usa el estado.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un aprobador aprueba un documento en revisión en dos interacciones (acción + confirmar)
  y ve el estado "Aprobado" sin recargar la página.
- **SC-002**: En el 100 % de los casos, la acción solo aparece a usuarios a los que el servidor
  permitiría aprobar en el momento de cargar la ficha; nunca al autor del documento.
- **SC-003**: Ninguna aprobación duplicada se origina por doble clic o confirmación repetida desde la
  interfaz.
- **SC-004**: Ante cualquier rechazo del servidor, el usuario ve un mensaje que explica el motivo y
  la pantalla no queda mostrando un estado distinto al real tras la acción indicada.
- **SC-005**: Todos los textos nuevos aparecen traducidos en la versión en inglés.

## Assumptions

- **Alcance de este repositorio**: el cambio de estado, el registro del visto bueno con la huella
  (criterios 3 y 4), la bitácora APPROVE_DOC (criterio 10) y las validaciones de permiso, autoría,
  sensibilidad y concurrencia (criterios 5 a 8) son de `docurural-backend` (spec
  `006-approve-document`, ya implementada). En el frontend quedan los criterios 1, 2 y 9 y la
  presentación de los errores de los criterios 5 a 7.
- **Dependencia del backend (cambio pendiente)**: la consulta del documento por id debe devolver la
  indicación "puede aprobar" para el usuario actual, calculada con los datos vigentes. Hoy no
  existe; es un cambio previo en `docurural-backend`, decidido en las Clarifications. Mientras el
  servidor no la informe, la acción no se muestra (FR-001).
- **Operación de aprobación (existente)**: acepta un comentario opcional (≤ 1000) y devuelve id,
  estado `APPROVED`, ciclo, aprobador, fecha, comentario, huella o "Sin hash disponible" y el
  mensaje "Documento aprobado". Errores en el formato estándar: 400 comentario largo, 403 permisos
  (tres mensajes), 404 no encontrado, 409 "El documento ya fue procesado por otro usuario. Actualice
  la pantalla".
- **Textos**: la interfaz usa sus propios textos traducibles para el éxito y el conflicto; los demás
  mensajes de error del servidor se muestran con el mecanismo centralizado de errores HTTP.
- **Etiquetas de estado**: la ficha y el listado ya muestran la etiqueta "Aprobado" (HU-42); esta HU
  no las cambia.
- **Sin notificaciones**: la aprobación no avisa al autor (v2.1).
- **Fuera de alcance**: devolver con observaciones (HU-38), bloqueos por estado (HU-40), sección
  "Visto bueno" e historial en la ficha (HU-41), bandeja de pendientes (HU-36).
- **Despliegue**: HU-33, HU-35, HU-37, HU-38 y HU-40 forman una unidad en la entrega 1.2.0; esta
  historia no debe llegar a producción sola. El texto de la ventana anuncia el bloqueo que aplica
  HU-40.
- **Diseño**: no hay hand off de diseño; las decisiones visuales siguen los patrones de HU-35 y se
  validaron en las Clarifications del 2026-12-03.
