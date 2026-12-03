# Quickstart: validar la devolución de documentos (HU-38)

## Automático

```bash
npm run lint
npm run test:ci        # incluye validador, diálogo, ficha y servicio
npm run e2e:ci         # devolución y conflicto con API simulada
npm run extract-i18n   # sin avisos; luego actualizar src/locale/messages.en.xlf
npm run build
npm run format:check
npm run check:styles
```

## Manual (contra `docurural-backend` con HU-38 y `canApprove` en la ficha)

Prerrequisitos: categoría Actas con "Requiere aprobación"; usuarios EDITOR A (autor, con permiso de
aprobar), EDITOR B con permiso, EDITOR C sin permiso, ADMIN sin permiso. Un documento de A en Actas
enviado a revisión. `npm run start:develop` o `npm start` con el backend local.

1. **Visibilidad** (US3): como A, C y ADMIN sin permiso no aparecen "Devolver con observaciones" ni
   "Aprobar". Como B aparecen ambos: Descargar y "Devolver con observaciones" en secundario,
   "Aprobar" en primario, en ese orden.
2. **Diálogo** (US1): como B, abrir "Devolver con observaciones": título, mensaje, tarjeta, campo
   "Observaciones" con contador 0/1000 y pista, sin errores visibles. Cancelar: nada cambia.
3. **Validación** (US2): salir del campo vacío → "Debe indicar el motivo de la devolución.";
   escribir "Revisar" y pulsar "Devolver" → "Las observaciones deben tener al menos 10
   caracteres." y no hay petición (pestaña Red); completar el texto → el error desaparece. Pegar más
   de 1000 caracteres: se recortan al límite.
4. **Devolución**: devolver con observaciones válidas: progreso en el botón, toast "Documento
   devuelto al autor con sus observaciones", etiqueta "Borrador", desaparecen "Aprobar",
   "Devolver con observaciones" y "Enviado a revisión"; el visor no se recarga.
5. **Reenvío**: como A, abrir la ficha: aparece "Enviar a revisión"; enviarlo abre un ciclo nuevo.
6. **Conflicto** (US4): con otro documento En revisión, abrir su ficha como B y como un ADMIN con
   permiso en dos navegadores; aprobar con el ADMIN y luego devolver con B: toast de error y la
   ficha de B se recarga en "Aprobado" sin las acciones.
7. **Permiso retirado**: con la ficha abierta como B, retirarle el permiso (ADMIN) y devolver:
   alerta "No tiene permisos para devolver este documento." y confirmación bloqueada.
8. **Errores**: con el backend detenido, confirmar: alerta genérica; el texto sigue escrito.
9. **Móvil**: en un ancho de 375 px, las tres acciones de la cabecera son alcanzables y el diálogo
   se adapta.
10. **Inglés**: `npm run start:en`, repetir 2–4 y comprobar los textos traducidos.

Resultados esperados por requisito: ver [spec.md](./spec.md) (FR-001…FR-015) y el contrato en
[contracts/documents-api.md](./contracts/documents-api.md).
