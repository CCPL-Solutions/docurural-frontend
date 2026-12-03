# Quickstart: validar la aprobación de documentos (HU-37)

## Automático

```bash
npm run lint
npm run test:ci        # incluye permissions, diálogo, tarjeta, ficha y servicio
npm run e2e:ci         # aprobación y conflicto con API simulada
npm run extract-i18n   # sin avisos; luego actualizar src/locale/messages.en.xlf
npm run build
npm run format:check
npm run check:styles
```

## Manual (contra `docurural-backend` con HU-37 y el campo `canApprove` en la ficha)

Prerrequisitos: categoría Actas con "Requiere aprobación"; usuarios EDITOR A (autor, con permiso de
aprobar), EDITOR B con permiso, EDITOR C sin permiso, ADMIN sin permiso y READER. Un documento de A
en Actas enviado a revisión. `npm run start:develop` o `npm start` con el backend local.

1. **Visibilidad** (US2): abrir la ficha como A, C, ADMIN sin permiso y READER (si lo ve): no aparece
   "Aprobar". Como B: aparece como botón primario después de Descargar, que se ve secundario.
2. **Diálogo** (US1): como B, abrir "Aprobar": título, mensaje de bloqueo, tarjeta (formato, tamaño y
   autor), comentario con contador 0/1000. Escribir 1000 caracteres: no admite más. Cancelar: nada
   cambia.
3. **Aprobación**: aprobar con comentario: progreso en el botón, toast "Documento aprobado",
   etiqueta "Aprobado", desaparecen "Aprobar" y "Enviado a revisión", y el visor no se recarga.
4. **Conflicto** (US3): con otro documento En revisión, abrir su ficha como B y como un ADMIN con
   permiso en dos navegadores; aprobar con el ADMIN y luego con B: toast de error y la ficha de B se
   recarga en "Aprobado" sin el botón.
5. **Permiso retirado**: con la ficha abierta como B, retirarle el permiso desde otro navegador
   (ADMIN) y aprobar: alerta "No tiene permisos para aprobar este documento." y el botón de
   confirmar queda bloqueado.
6. **Errores**: con el backend detenido, confirmar: alerta genérica; el comentario sigue escrito y se
   puede reintentar.
7. **Regresión HU-35**: el diálogo "Enviar a revisión" muestra la tarjeta igual que antes.
8. **Inglés**: `npm run start:en`, repetir 2–3 y comprobar los textos traducidos.

Resultados esperados por requisito: ver [spec.md](./spec.md) (FR-001…FR-013) y el contrato en
[contracts/documents-api.md](./contracts/documents-api.md).
