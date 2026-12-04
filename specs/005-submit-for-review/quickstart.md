# Quickstart: validar el envío a revisión (HU-35)

## Automático

```bash
npm run lint
npm run test:ci        # incluye permissions, diálogo, fila, ficha y servicio
npm run e2e:ci         # flujo con API simulada
npm run extract-i18n   # sin avisos; luego actualizar src/locale/messages.en.xlf
npm run build
npm run format:check
npm run check:styles
```

## Manual (contra `docurural-backend` con HU-33 y HU-35)

Prerrequisitos: categoría Actas con "Requiere aprobación"; usuarios EDITOR A (autor), EDITOR B con
permiso de aprobar, ADMIN y READER. `npm run start:develop` o `npm start` con el backend local.

1. **Ficha, autor** (US1): como EDITOR A, cargar un documento en Actas (queda Borrador). Abrir su
   ficha: botón primario "Enviar a revisión" después de Descargar, que se ve secundario.
2. Abrir el diálogo: título, mensaje con el título del documento, tarjeta, nota con contador 0/500.
   Escribir 500 caracteres: no admite más. Cancelar: nada cambia.
3. Enviar con nota: progreso en el botón, toast "Documento enviado a revisión", etiqueta "En
   revisión", dato "Enviado a revisión dd/mm/aaaa hh:mm", sin botón de envío, visor sin recargar.
4. **Listado** (US2): con otro borrador de EDITOR A, en escritorio y en móvil (< 768 px), usar el
   icono de envío; tras enviar, el listado se refresca en la misma página y filtros. Con el filtro
   "Borrador" activo y un único documento en la última página, vuelve a la página anterior.
5. **Visibilidad** (US3): como EDITOR B, el borrador de A no muestra la acción (ficha ni listado);
   como ADMIN sí; en documentos Sin flujo, En revisión o Aprobados, nadie la ve.
6. **Conflicto** (US4): abrir la ficha del mismo borrador como EDITOR A y como ADMIN en dos
   navegadores; enviar con el ADMIN y después con A: toast de error y la ficha de A se recarga en
   "En revisión".
7. **Errores**: con el backend detenido, confirmar: alerta genérica, la nota sigue escrita y se
   puede reintentar.
8. **Inglés**: `npm run start:en`, repetir 1–3 y comprobar los textos traducidos.

Resultados esperados por requisito: ver [spec.md](./spec.md) (FR-001…FR-013) y el contrato en
[contracts/documents-api.md](./contracts/documents-api.md).
