# Contrato de Prestación de Servicios de Producción de Eventos

> ⚠️ **BORRADOR TÉCNICO — NO ES ASESORÍA LEGAL.** Este texto fue redactado
> por un asistente de IA a partir de un marco jurídico de referencia
> aportado por el cliente (Código Civil, Ley N° 19.496 sobre Protección de
> los Derechos de los Consumidores, Ley N° 17.336 sobre Propiedad
> Intelectual, Ley N° 19.799 sobre Documentos Electrónicos y Firma
> Electrónica, y Ley N° 21.719 de Protección de Datos Personales), adaptado
> a los datos reales y al sistema real de Moiras Producciones. **Ya está
> implementado en producción** (`src/lib/contratos/plantilla.ts` y
> `src/components/admin/ContratoPDF.tsx`) por decisión explícita del
> cliente, sin esperar la revisión del abogado — pero de todos modos
> **debe revisarse y ajustarse según lo que indique**, actualizando el
> código si hay cambios.
>
> **Pendientes (confirmar y completar en Ajustes → Empresa y sitio):**
> 1. `{{representante_legal_productora}}` / `{{cedula_representante_productora}}` —
>    hoy no hay ningún representante legal cargado en el sistema
>    (Ajustes → Empresa y sitio). La cláusula de comparecencia no puede
>    firmarse sin este dato.
> 2. `{{domicilio_productora}}` — hoy el sistema solo tiene "Santiago, Chile"
>    como dirección; se necesita una dirección comercial física real y
>    completa (calle, número, comuna).
> 3. La cláusula de **Seguro de Responsabilidad Civil** (Módulo VI del
>    marco de referencia) se **omitió** de este borrador porque, a la
>    fecha, la Productora no cuenta con una póliza vigente. No declarar una
>    cobertura que no existe. Si en el futuro se contrata una póliza,
>    agregar la cláusula correspondiente.
> 4. La firma electrónica descrita (cláusula 10) corresponde al sistema
>    **real** hoy implementado: confirmación de RUT + código de un solo uso
>    (OTP) enviado por correo electrónico, con registro de IP, fecha/hora y
>    hash del documento. El marco de referencia original mencionaba
>    ClaveÚnica del Registro Civil, que **no está integrada** — no se
>    incluye para no prometer algo que el sistema no hace.
> 5. Los campos entre `{{llaves}}` se completan automáticamente por el
>    sistema al generar cada contrato. Ver `src/lib/contratos/plantilla.ts`
>    para la lista de campos actualmente disponibles — algunos de los
>    nuevos que este texto requiere (domicilio y teléfono del cliente,
>    representante legal del cliente, giro comercial si es empresa) **ya
>    se capturan en el formulario público pero todavía no se pasan al
>    texto del contrato**; hay que conectarlos antes de publicar esta
>    versión (tarea de desarrollo posterior a la aprobación del abogado).

---

En Santiago de Chile, a `{{fecha_contrato}}`, entre:

**{{razon_social_productora}}**, RUT `{{rut_productora}}`, con domicilio
comercial en `{{domicilio_productora}}`, correo electrónico institucional
`{{email_productora}}`, que opera bajo el nombre comercial **Moiras
Producciones**, representada legalmente por `{{representante_legal_productora}}`,
cédula de identidad `{{cedula_representante_productora}}`, en adelante
"la Productora"; y

**{{nombre_cliente}}**{{#nombre_pareja}} y **{{nombre_pareja}}**{{/nombre_pareja}},
RUT `{{rut_cliente}}`, con domicilio en `{{direccion_cliente}}`, teléfono
de contacto `{{telefono_cliente}}`{{#representante_legal_cliente}}, representado(a)
legalmente por `{{representante_legal_cliente}}`{{/representante_legal_cliente}},
en adelante "el Cliente";

vienen en celebrar el siguiente contrato de prestación de servicios, que
se regirá por las cláusulas que a continuación se expresan.

## 1. Objeto del contrato y alcance de los servicios

**1.1** La Productora se obliga a prestar al Cliente los servicios de
producción integral detallados en la Cotización N° `{{numero_propuesta}}`
(versión `{{version_propuesta}}`), para el evento **{{tipo_evento}}** a
realizarse el día **{{fecha_evento}}** en **{{lugar_evento}}**, según el
detalle de servicios, equipamiento y condiciones técnicas que se adjunta
como **Anexo A — Ficha Técnica del Evento** y forma parte integrante de
este contrato.

**1.2** El Anexo A detalla, según corresponda al servicio contratado: las
etapas de planificación y coordinación; el diseño y escenografía
(sujeto a aprobación previa y escrita del Cliente — cualquier cambio
posterior a dicha aprobación podrá generar cargos adicionales por
modificación operativa); y el equipamiento de producción audiovisual e
infraestructura (sonido, pantallas, iluminación, cabina de DJ, efectos
especiales y transmisión en vivo, cuando aplique).

**1.3 Cláusula de exclusión expresa.** Cualquier servicio, equipamiento
técnico, personal de staff, insumo o infraestructura que no se encuentre
explícitamente listado en el Anexo A se entenderá como **no incluido**,
sin obligación de la Productora de proveerlo. Todo servicio adicional
deberá cotizarse y aprobarse por separado antes de su ejecución.

## 2. Precio y forma de pago

**2.1** El precio total de los servicios es de **{{monto_total}}** (IVA
incluido), que se pagará conforme al siguiente calendario de hitos:

| Hito | Monto | Fecha de vencimiento |
|---|---|---|
| Anticipo de reserva | `{{monto_anticipo}}` | Al firmar este contrato |
| Cuota intermedia | `{{monto_cuota_intermedia}}` | `{{fecha_cuota_intermedia}}` |
| Saldo final | `{{monto_saldo_final}}` | `{{fecha_saldo_final}}` |

**2.2** El anticipo de reserva bloquea la fecha en el calendario técnico de
la Productora y tiene el carácter de indemnización de perjuicios
preestablecida en caso de desistimiento del Cliente conforme a la cláusula
5; por lo tanto, **no es reembolsable** bajo ningún supuesto salvo lo
dispuesto en la cláusula 6 (fuerza mayor).

**2.3** El saldo final es exigible con un mínimo de 15 días corridos de
anticipación a la fecha del evento. El no pago del saldo final dentro de
ese plazo faculta a la Productora para suspender de inmediato el montaje
técnico y para resolver este contrato por incumplimiento imputable al
Cliente, reteniendo todo lo pagado a la fecha, sin perjuicio de las demás
acciones legales que correspondan.

**2.4 Medios de pago.** El pago por transferencia electrónica directa no
tiene costo adicional. Si el Cliente opta por pagar mediante pasarelas de
pago online (por ejemplo Webpay, Stripe o Flow), las comisiones de
procesamiento de esa transacción serán de su exclusivo cargo y se
adicionarán al monto facturado.

**2.5 Morosidad.** El atraso en el pago de cualquier hito devengará el
interés máximo convencional permitido por la ley chilena para operaciones
no reajustables, y facultará a la Productora para suspender el acceso del
Cliente a los micrositios o planeadores digitales provistos para el
evento, sin perjuicio de lo dispuesto en la cláusula 2.3.

## 3. Obligaciones del Cliente

El Cliente se obliga a: (a) entregar oportunamente la información
necesaria para la ejecución del evento (lista de invitados, restricciones
alimentarias o de salud relevantes, requerimientos especiales, etc.);
(b) permitir el acceso al lugar del evento en los horarios acordados para
montaje, pruebas y desmontaje; (c) cumplir el calendario de pagos indicado
en la cláusula 2; (d) cuando el evento se realice en un recinto de
terceros, gestionar con dicho recinto un suministro eléctrico estabilizado
adecuado para el equipamiento de la Productora o, en su defecto, contratar
un grupo generador de respaldo con las especificaciones técnicas que la
Productora le indique.

## 4. Subcontratación y personal del evento

**4.1** El Cliente autoriza expresamente a la Productora a contratar
personal propio o externo bajo modalidad freelance (fotógrafos, DJs,
técnicos de iluminación y sonido, personal de seguridad, coordinadores de
campo, etc.) para la ejecución del evento.

**4.2** Todo el personal destinado al evento depende exclusiva y
laboralmente de la Productora o del subcontratista correspondiente. El
Cliente queda totalmente exento de cualquier relación de subordinación,
dependencia, obligación previsional o laboral con dicho personal. La
Productora se obliga a mantener al Cliente indemne frente a cualquier
reclamo o demanda de carácter laboral relacionada con ese personal.

## 5. Política de cancelación y reprogramación

**5.1 Cancelación por el Cliente.** En caso de cancelación del evento por
causas atribuibles al Cliente, se aplicará la siguiente retención sobre el
anticipo y montos ya pagados: `{{politica_cancelacion_cliente}}`.

Salvo que el contrato particular indique una política distinta en el
campo anterior, rige como política por defecto: (i) cancelación con más de
90 días de anticipación a la fecha del evento: retención del 100% del
anticipo de reserva; (ii) cancelación entre 89 y 30 días de anticipación:
retención del 100% del anticipo más el 50% de las cuotas intermedias ya
pagadas; (iii) cancelación con menos de 30 días de anticipación: retención
o exigibilidad del 100% del valor total del contrato.

**5.2 Inaplicabilidad del derecho de retracto.** De conformidad con el
artículo 3 bis letra b) de la Ley N° 19.496, el Cliente declara conocer y
aceptar que, tratándose de un contrato de prestación de servicios de
esparcimiento con fecha de ejecución específica, no aplica el derecho de
retracto o desistimiento unilateral una vez firmado este contrato,
siendo vinculante de inmediato.

**5.3 Reprogramación.** Toda solicitud de cambio de fecha por parte del
Cliente estará sujeta a la disponibilidad del calendario técnico de la
Productora. El Cliente deberá asumir los costos de almacenamiento,
las penalizaciones de proveedores subcontratados (recintos, banqueteras,
etc.) y una tasa administrativa de reprogramación equivalente al 10% del
valor total del contrato.

## 6. Fuerza mayor o caso fortuito

**6.1** Se entiende por fuerza mayor o caso fortuito, conforme al artículo
45 del Código Civil, todo evento imprevisto e imposible de resistir,
incluyendo de forma enunciativa y no limitativa: terremotos, maremotos,
condiciones climáticas extremas que impidan el montaje seguro de
estructuras al aire libre, huelgas generales de transporte, epidemias o
cuarentenas decretadas por la autoridad sanitaria, y la revocación,
suspensión o no otorgamiento de permisos municipales o de seguridad civil
necesarios para el evento por causas ajenas a la Productora.

**6.2** Configurada una causa de fuerza mayor, las obligaciones de ambas
partes se suspenderán temporalmente sin derecho a indemnización de
perjuicios. Las partes acordarán de buena fe una nueva fecha dentro de los
12 meses siguientes. Si el evento se cancela definitivamente por esta
causa, la Productora devolverá los montos recibidos, deduciendo los gastos
ya ejecutados, viáticos incurridos, servicios de diseño ya entregados y
las sumas retenidas por proveedores externos que no sean reembolsables.

## 7. Responsabilidad técnica y del Cliente sobre el equipamiento

**7.1 Infraestructura eléctrica.** La Productora no será responsable por
la interrupción total o parcial del evento ni por daños en su equipamiento
cuando estos sean provocados por fluctuaciones de voltaje, caídas de fase
o cortes en el suministro eléctrico provisto por el recinto, conforme a la
obligación del Cliente indicada en la cláusula 3(d).

**7.2 Daños al equipamiento por terceros.** El Cliente responderá civil y
solidariamente por cualquier pérdida, hurto, rotura o daño material que
sufra el equipamiento de la Productora (cámaras, ópticas, luces, pantallas,
sistemas de sonido, etc.) causado por conducta negligente o dolosa de sus
invitados, asistentes, o del propio Cliente durante el evento. El Cliente
se obliga a reembolsar el valor de reposición o reparación del equipo
dañado dentro de los 5 días siguientes a la entrega de la cotización
correspondiente.

**7.3 Registro audiovisual.** La responsabilidad de la Productora respecto
del registro fotográfico y de video queda limitada cuando la falta de
captura de hitos específicos de la pauta se deba a obstrucciones físicas
de los invitados, condiciones de iluminación ajenas al control de la
Productora, o alteraciones repentinas del cronograma por parte del
Cliente.

## 8. Propiedad intelectual y derechos de imagen

**8.1** Conforme a la Ley N° 17.336 sobre Propiedad Intelectual, la
Productora (y/o los fotógrafos, videógrafos o diseñadores subcontratados)
mantiene de forma exclusiva los derechos morales y patrimoniales sobre
todas las fotografías, videos, diseños escenográficos y elementos gráficos
creados para el evento.

**8.2** Se otorga al Cliente una licencia de uso personal, no comercial,
no transferible e ilimitada en el tiempo, para reproducir y compartir las
imágenes y videos del evento en entornos privados y redes sociales
personales. Queda prohibida la venta, edición por terceros, alteración o
uso comercial de dicho material sin autorización previa, expresa y por
escrito de la Productora.

**8.3** El Cliente autoriza de forma gratuita, expresa e irrevocable a la
Productora a utilizar fragmentos del registro audiovisual y fotográfico
del evento para su portafolio, sitio web institucional y campañas de
marketing digital en redes sociales.

## 9. Protección de datos personales

**9.1** La Productora actúa como Responsable del Tratamiento de los datos
personales que el Cliente le proporcione, y los utilizará únicamente para
la cotización, facturación y ejecución logística del evento, conforme a su
Política de Privacidad disponible en `{{url_politica_privacidad}}` y a la
Ley N° 21.719 de Protección de Datos Personales.

**9.2** Cuando el evento contemple confirmación de asistencia (RSVP) con
recopilación de nombres, correos, alergias o restricciones alimenticias de
los invitados, el Cliente declara haber obtenido de forma lícita el
consentimiento libre, específico e informado de sus invitados antes de
proporcionar esos datos a la Productora. Esta información se clasifica
como dato sensible y se procesará bajo medidas de seguridad reforzadas.

**9.3** La Productora podrá compartir los listados de invitados y
restricciones relevantes únicamente con los proveedores (banquetería,
transporte, recintos, etc.) subcontratados para la ejecución del evento,
bajo un acuerdo de tratamiento de datos personales (DPA) que garantice la
confidencialidad de dicha información.

**9.4** El Cliente y sus invitados pueden ejercer sus derechos de acceso,
rectificación, supresión, oposición, portabilidad y bloqueo de sus datos
personales escribiendo a `{{email_productora}}`.

## 10. Firma electrónica

**10.1** Este contrato se suscribe mediante Firma Electrónica Simple
(FES), conforme a la Ley N° 19.799 sobre Documentos Electrónicos y Firma
Electrónica.

**10.2** El proceso de firma consiste en: (a) confirmación del RUT y datos
de identificación del Cliente; (b) verificación de su identidad mediante
un código de un solo uso (OTP) enviado al correo electrónico registrado
para este contrato; (c) generación de un registro de auditoría que
incluye la dirección IP, fecha y hora (timestamp) de la firma, y un hash
criptográfico (SHA-256) del documento firmado, que garantiza su
integridad e inalterabilidad posterior.

**10.3** Las partes reconocen que la Firma Electrónica Simple así generada
tiene el mismo valor probatorio que la firma manuscrita para los efectos
de este contrato, tratándose de un acuerdo comercial de naturaleza
privada.

## 11. Ley aplicable y jurisdicción

**11.1** Las partes se obligan a resolver de buena fe y mediante
negociación directa cualquier diferencia o controversia antes de recurrir
a instancias judiciales.

**11.2** Este contrato se rige por las leyes de la República de Chile.
Para todos los efectos legales y procesales derivados de este contrato,
las partes fijan su domicilio en la ciudad de Santiago, prorrogando la
competencia de forma exclusiva ante los Tribunales Ordinarios de Justicia
de dicha jurisdicción.

---

Firman electrónicamente:

**La Productora** — `{{firma_productora}}`
**El Cliente** — `{{firma_cliente}}`
