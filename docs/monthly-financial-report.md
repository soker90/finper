# Informe financiero mensual por Telegram

> Especificación técnica inicial. Documento de diseño; no implica que el sistema esté implementado.

## Objetivo y calendario

Generar y enviar automáticamente por Telegram un informe de las finanzas familiares el **día 5 de cada mes**.

El informe cubre el mes natural anterior y utiliza como fecha de referencia patrimonial el **último día natural de ese mes**, en zona horaria `Europe/Madrid`. La fecha de generación/envío es distinta de la fecha de referencia.

Los inmuebles quedan excluidos del patrimonio y de las previsiones de este informe.

## Contenido funcional

1. **Resumen ejecutivo**: patrimonio neto, variación absoluta y porcentual, liquidez, ingresos, gastos, ahorro y tasa de ahorro.
2. **Ingresos y gastos**: totales del mes y comparación con el anterior; principales categorías de gasto con el mismo criterio de agregación que el Dashboard, agrupando el resto como «Otros».
3. **Composición patrimonial**: liquidez, inversiones, pensiones, préstamos concedidos/otros derechos y pasivos. Cada posición se cuenta una sola vez.
4. **Cartera por clase de activo**: acciones, renta fija (bonos/letras), fondos y ETF, préstamos concedidos, depósitos y otros. La clasificación debe ser excluyente; no sumar por separado un ETF y sus activos subyacentes.
5. **Rentabilidad**: separar aportaciones, recuperaciones/retiradas, rendimiento generado, rendimiento cobrado, dividendos/intereses y variación de valoración. No llamar rentabilidad a las aportaciones.
6. **Evolución**: serie mensual de patrimonio y explicación del cambio mediante flujos externos, rendimientos y ajustes.
7. **Previsiones**: escenarios conservador, central y optimista, con hipótesis visibles de ahorro y rentabilidad; horizontes orientativos de 1, 3 y 5 años.
8. **Observaciones**: incidencias de datos, cambios destacados y alertas objetivas.

Formato de entrega: mensaje HTML nativo de Telegram y gráfico complementario. El mensaje debe ser legible sin abrir el gráfico.

## Fuentes existentes y limitaciones detectadas

| Área | Fuente actual | Capacidad y limitación |
|---|---|---|
| Movimientos / ingresos / gastos | `transactions`, categorías y `DashboardRepository` | Existe agregación por rango, zona Madrid, categorías efectivas y tratamiento de movimientos no computables. Reutilizar `effectiveTxInRange` y `getCategoryAccountingAmount`; no duplicar reglas. |
| Cuentas / liquidez | `accounts.balance` | Solo almacena el saldo actual, no una serie de saldos fechados ni una fecha de actualización. No permite conocer por sí solo el saldo del último día de un mes pasado. |
| Inversiones | `investments`, `investment_transactions` | Las operaciones tienen fecha y distinguen contribution, capital_recovery, return_generated y return_collected. Permiten reconstruir flujos/capital pendiente por fecha; no todas las clases tienen valoración de mercado histórica. Tipos actuales: private_loan, deposit, treasury_bill, fund, other. |
| Acciones | `stocks` | Hay operaciones buy/sell/dividend fechadas. `StockPriceProvider` consulta cotización actual y caché en memoria; no persiste cierres históricos ni FX histórico. |
| Pensiones | `pensions` | Movimientos fechados con unidades y valor de unidad. Se puede seleccionar el último dato válido por plan a fecha de corte; debe comprobarse la cobertura y la semántica de cada movimiento. |
| Deudas y derechos | `debts` | Registros con fecha, importe y sentido from/to; validar si representan saldo vigente o movimientos históricos antes de reconstruir un saldo de cierre. |
| Préstamos recibidos | `loans`, pagos y eventos | Se guarda pendingAmount actual y existe historial de pagos/eventos. Para cierres históricos hay que reconstruir el capital pendiente desde el estado inicial y los eventos/pagos hasta la fecha de corte; no usar pendingAmount actual como histórico. |
| Tarjetas | `credit_card_movements` | Hay movimientos y estado pending; revisar si el estado actual conserva suficiente información para reconstruir el saldo pendiente en una fecha anterior. |
| Snapshots patrimoniales | `wealth_snapshots` | La migración 0017 crea una captura mensual única por usuario/periodKey, con capturedAt real. `WealthService.getCurrent` la crea al primer acceso al módulo y la devuelve después. No es un cierre de fin de mes garantizado. |
| Telegram | `packages/bot` | Worker Hono actual para webhook/tickets, D1/R2 y autenticación por API key en rutas /api. No implementa informes financieros. |

## Hallazgo principal: cierre histórico

El snapshot actual de Patrimonio es una fotografía inmutable tomada en el primer acceso de cada mes, no necesariamente al final del mes. No se debe reinterpretar `capturedAt` ni etiquetar esa captura como cierre del último día.

Para cada cierre se debe registrar al menos:
- `periodKey` y `asOf` (instante exacto de cierre, calculado en Europe/Madrid).
- `capturedAt` (momento real en que se obtuvo la información).
- Estado de cobertura por componente y estado global (complete / partial / unavailable).
- Valores y moneda original, tipo de cambio y fuente/fecha de valoración cuando aplique.
- Motivos de datos ausentes y versión de las reglas de cálculo.

Un cierre confirmado es inmutable. Un cierre parcial no se presenta como completo. Si se corrige información posteriormente, se conserva la versión original y se genera una revisión explícita/versionada, dejando trazabilidad.

### Tratamiento por fuente

- **Cuentas**: para automatizar el cierre se necesita captura programada de saldos alrededor del cierre, o un mecanismo explícito de saldo histórico. No se puede inferir el saldo pasado a partir del saldo actual sin una base inicial completa y todos los movimientos conciliados.
- **Acciones**: almacenar una valoración con timestamp, precio, divisa y fuente al cierre; no consultar la cotización actual para reconstruir el pasado. Definir política para fines de semana/festivos (última sesión disponible anterior al cierre).
- **Fondos/ETF/bonos/depósitos**: valorar según los datos que realmente existan. Si no hay precio histórico, usar el último valor documentado y mostrar fecha de valoración/antigüedad; no asumir que el valor nominal equivale al valor de mercado.
- **Pensiones**: último valor de unidad y unidades por plan a fecha de corte; marcar como stale si no hay actualización suficientemente próxima.
- **Préstamos concedidos**: reconstruir principal pendiente e intereses según operaciones fechadas; separar intereses generados de cobrados.
- **Préstamos/deudas**: reconstruir solo si el historial de eventos permite un saldo a fecha de corte; de lo contrario, exigir captura o marcar no disponible.

## Criterios de cálculo y contabilidad

- Los períodos usan límites [inicio incluido, siguiente mes excluido] y zona `Europe/Madrid`.
- Ingresos/gastos siguen las reglas actuales del Dashboard, incluidas categorías efectivas, splits y movimientos no computables.
- Las transferencias entre cuentas propias no son ingresos ni gastos.
- Las aportaciones a inversiones son movimientos de patrimonio, no gasto de consumo ni rentabilidad.
- Las retiradas/recuperaciones de capital no son ingresos de rentabilidad.
- Los dividendos/intereses se muestran como rendimiento cobrado; no duplicarlos si ya aparecen como ingreso enlazado a una operación.
- Conciliar variación patrimonial: flujos externos netos + rendimiento/variación de valoración + otros ajustes explicados. Las diferencias no explicadas deben aparecer como incidencia, no ocultarse.
- Los importes en divisas requieren FX histórico a la fecha de valoración. Si falta, no sumar una cifra sin convertir al total EUR.
- No sumar activos subyacentes de fondos/ETF cuando solo se dispone de la posición del fondo.
- La rentabilidad por clase de activo debe definir método (preferentemente TWR para comparar rendimiento, y XIRR/IRR ponderada por flujos cuando proceda); no dividir simplemente beneficio entre capital actual cuando hay flujos en fechas distintas.

## Arquitectura propuesta

1. **Finper API local** es la fuente de verdad y calcula el informe con servicios/repositorios existentes.
2. **Proceso programado local** ejecuta las capturas y el envío. Debe ser gestionado por el sistema anfitrión (por ejemplo, systemd timer), con persistencia del último período procesado y recuperación al arrancar. No depender de que el navegador esté abierto.
3. **Cloudflare Worker existente** puede actuar como relay de entrega Telegram, ampliado con un endpoint autenticado específico para informes. No debe acceder a SQLite ni recibir credenciales financieras innecesarias.
4. El API local envía el documento/renderizado y un identificador idempotente al Worker por conexión saliente HTTPS. El Worker valida autenticación y destinatario permitido y llama a Telegram Bot API.
5. Guardar estado de generación y envío en Finper: pending, generated, sending, sent, failed; registrar intentos, último error, hash del contenido, periodo y message_id devuelto por Telegram.

No exponer la API doméstica ni SQLite a Internet. El envío al Worker es un canal de salida autenticado.

## Calendario y recuperación

- Capturas de cierre: ejecutar al final del mes y mantener una frecuencia de respaldo/observación durante el mes para reducir pérdida si el host está apagado en el instante exacto.
- Día 5: validar el cierre, generar el informe definitivo y enviar a Telegram.
- Si el host estuvo apagado, al arrancar debe ejecutar reconciliación de períodos pendientes. Solo reconstruir un cierre si existen datos históricos suficientes; de lo contrario marcarlo parcial/no disponible y notificar.
- Reintentos con backoff para fallos transitorios de proveedor o Telegram.
- Idempotencia por usuario + periodo + versión. Un retry de envío reutiliza el informe persistido, no recalcula un contenido distinto.
- No enviar dos veces un informe ya confirmado como enviado. Si Telegram acepta el mensaje pero la respuesta se pierde, tratar el resultado como incierto y aplicar reconciliación/dedupe conservador; Telegram no ofrece una clave idempotente nativa para sendMessage.
- Generación manual futura: misma función y validaciones, sin bypass de controles; una regeneración crea una revisión identificable.

## Estados y reglas de calidad

- **Complete**: todos los componentes requeridos tienen valoración válida para el cierre, con antigüedad y divisas dentro de la política definida.
- **Partial**: falta algún componente no crítico o una cotización; indicar qué falta y no mostrar un patrimonio neto total como completo.
- **Unavailable**: faltan datos esenciales (por ejemplo, saldo de cuentas sin captura ni historial suficiente); no emitir el informe como definitivo.
- El informe debe mostrar la fecha efectiva de valoración de cada bloque y un aviso de antigüedad cuando el dato no sea del cierre.
- Fallos de datos no se arreglan con valores cero ni con el saldo actual usado como histórico.

## Fases de implementación recomendadas

1. **Contrato de cierre y auditoría de reconstrucción**: definir asOf, cobertura, freshness, fuentes y políticas; tests de fechas/timezone y escenarios de falta de datos.
2. **Capturas históricas**: crear mecanismo de snapshots por componente, con captura periódica y cierre versionado; no alterar el comportamiento de wealth_snapshots existente sin migración deliberada.
3. **Cálculos del informe**: servicio de aplicación que compone Dashboard, Patrimonio e inversiones por fecha, con conciliación y pruebas de no duplicidad.
4. **Presentación**: renderer HTML seguro para Telegram y gráfico.
5. **Envío**: endpoint autenticado del Worker, cliente API local, persistencia de estado e idempotencia.
6. **Scheduler y observabilidad**: timer local, recuperación, backoff, alertas y tests de reinicio/fallo.
7. **Validación final**: comparar manualmente al menos dos cierres reales y comprobar consistencia con módulos Finper.

## Criterios de aceptación

- El día 5 se envía el informe del mes anterior, con patrimonio a último día natural del mes.
- Si el host se apaga, la ejecución pendiente se recupera al arrancar sin duplicar informes.
- Ningún saldo actual se presenta como saldo histórico.
- Ninguna cotización actual se presenta como cotización de cierre pasada.
- No se duplican transferencias, aportaciones, dividendos ni movimientos vinculados.
- Rentabilidad y flujos se presentan por separado y con metodología identificada.
- Toda cifra incompleta/antigua se identifica; si afecta al total, el patrimonio neto no se etiqueta como completo.
- El envío registra estado e identificador del mensaje de Telegram y soporta reintentos.
- El informe se puede reproducir para un período/versionado concreto.

## Fuera de alcance de esta fase

- Inmuebles y valoraciones inmobiliarias.
- Recomendaciones de inversión automáticas.
- Cambios en la autenticación compartida entre pestañas.
- Duplicar el motor financiero dentro del Worker.
