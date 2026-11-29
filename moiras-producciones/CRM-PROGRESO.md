# Progreso del CRM — Moiras Producciones

> Este archivo se actualiza automáticamente a medida que se avanza. Si reinicias el computador o abres una sesión nueva de Claude Code, pide "lee CRM-PROGRESO.md y sigamos" y retomamos desde acá.

**Repositorio:** https://github.com/wuikols/moira-web (privado), carpeta `moiras-producciones`. Vercel despliega `master`.

> **2026-11-28:** se retiró la integración con WhatsApp Cloud API (bot, webhook, plantillas, avisos y recordatorios). El número vuelve a la app WhatsApp Business; el CRM solo recibe mensajes del sitio web. Las secciones sobre WhatsApp de más abajo son históricas. El Dashboard pasó a una grilla modular.

**Plan completo (arquitectura, modelo de datos, roadmap de 6 fases):**
https://claude.ai/code/artifact/2e9dd907-8f3e-4741-ae94-36f2ab05f363

**Decisiones ya confirmadas (no volver a preguntar):**
1. WhatsApp: fuera del CRM (decisión del 2026-11-28).
2. Facturación: conexión directa con el SII (sin proveedor externo), porque no hay sistema de contabilidad instalado.
3. Firma electrónica: FES propia, gratis, construida en el sistema.
4. Formulario de Contacto: se guarda en el CRM y las respuestas se envían desde ahí mismo.
5. Textos legales: primer borrador redactado por Claude, pendiente de validación por un abogado antes de usarse con clientes reales.
6. Presupuesto: se evitan costos recurrentes de terceros donde es posible (ver documento).

---

## Fase 1 — Fundaciones (usuarios, roles, permisos, clientes) — ✅ COMPLETA

| # | Tarea | Estado |
|---|-------|--------|
| 1 | Migración SQL: `usuarios_crm`, `roles`, `rol_permisos`, `clientes`, `actividades`, `consentimientos` + `has_permission()` + políticas RLS | ✅ Hecho |
| 2 | Login por username + página de gestión de usuarios | ✅ Hecho — falta que pruebes login real en `/admin/login` (usuario `admin`) |
| 3 | Backfill de `clientes` desde cotizaciones históricas | ✅ Hecho |
| 4 | Fail-hard en `/api/cotizaciones`, quitar bypass dev del proxy, checkbox de consentimiento en el cotizador | ✅ Hecho y probado de punta a punta |
| 5 | Formulario de contacto: persistir en CRM + responder desde el sistema | ✅ Hecho — persistencia probada; la respuesta desde el panel falta probar con tu login real |
| 6 | Borrador de textos legales (Ley 21.719) | ✅ Hecho — política de privacidad actualizada + plantillas de contrato y DPA en `legal-drafts/` (pendientes de validación por abogado) |

**Pendiente de tu parte antes de dar por cerrada la Fase 1:**
- Probar login en `/admin/login` con usuario `admin` y tu contraseña real.
- Revisar `/admin/mensajes` y `/admin/configuracion/usuarios` una vez logueado.
- Desactivar signups públicos en el dashboard de Supabase (ver sección de acción manual abajo).
- Mandar `legal-drafts/plantilla-contrato-servicios.md` y `plantilla-dpa-proveedores.md` a un abogado para validación.

## ⚠️ Acción manual pendiente de tu parte
- En el panel de Supabase → Authentication → Settings, desactivar **"Allow new users to sign up"**. Esto no se puede hacer por código — es un interruptor del dashboard. Sin esto, técnicamente alguien podría auto-registrarse aunque el login normal ya solo funcione con usuarios creados por el admin.

## Fase 2 — Propuesta comercial y aprobación del cliente — ✅ COMPLETA (código)

| # | Tarea | Estado |
|---|-------|--------|
| 1 | Tablas `propuestas` (versionadas, con link único de aprobación) y `propuesta_items` (desglose) | ✅ Hecho |
| 2 | Se corrigió un hallazgo real: la tabla de permisos (`rol_permisos`) estaba vacía desde la Fase 1 — la vendedora `mmartinez` no tenía acceso a nada del panel. Ya quedó con permisos de Ventas (leads, clientes, propuestas) | ✅ Hecho |
| 3 | Panel admin: armar una propuesta con ítems y precios, enviarla por correo con un link único | ✅ Hecho |
| 4 | PDF de la propuesta con desglose y términos (vigencia de 15 días) — primer borrador, pendiente de que un abogado lo revise, igual que los demás textos legales | ✅ Hecho |
| 5 | Página pública donde el cliente ve el desglose y aprueba o rechaza (con motivo opcional) — decisión final, vence a los 15 días | ✅ Hecho |
| 6 | Notificación en tiempo real en el panel cuando el cliente decide (misma notificación tipo WhatsApp Web ya usada para leads/mensajes) | ✅ Hecho |

**Pendiente de tu parte:** probar el flujo completo con una cotización real (crear propuesta → recibir correo → aprobar/rechazar como si fueras el cliente) y avisarme si algo no se ve como esperabas antes de usarlo con clientes reales.

## Fase 3 — Contrato, firma electrónica y apertura automática del proyecto — ✅ COMPLETA (código)

| # | Tarea | Estado |
|---|-------|--------|
| 1 | Tablas `contratos`, `contrato_hitos`, `firmas`, `contrato_otps`, `proyectos`, `oci`/`oci_items` | ✅ Hecho |
| 2 | Panel admin: generar contrato desde una propuesta aprobada, con hitos de pago editables (prellenados 30/40/30%) y política de cancelación | ✅ Hecho |
| 3 | PDF del contrato (admin y público) | ✅ Hecho |
| 4 | Página pública donde el cliente confirma su RUT, ve el contrato completo, y lo firma con un código de un solo uso enviado a su correo (firma electrónica simple, Ley 19.799) | ✅ Hecho |
| 5 | Al firmar: se abre automáticamente el proyecto operativo con su ficha técnica inicial (copiada de la propuesta), y la cotización pasa a "ganada" | ✅ Hecho |
| 6 | Panel nuevo de Proyectos (listado + detalle + asignar productor/coordinador) | ✅ Hecho |
| 7 | Notificación en tiempo real cuando se firma un contrato | ✅ Hecho |

**Dato legal usado:** Mayar Solutions SpA, RUT 77.796.206-K, como firmante "la Productora" en los contratos.

**Pendiente de tu parte:**
- Probar el flujo completo con una cotización real antes de usarlo con clientes.
- El texto legal del contrato (`legal-drafts/plantilla-contrato-servicios.md` y su versión en código) sigue siendo un primer borrador mío, pendiente de que un abogado lo revise — mismo criterio que el resto de los textos legales del proyecto.

## Fase 4 — Operaciones: proveedores, RFQ y órdenes de compra — ✅ COMPLETA (código)

| # | Tarea | Estado |
|---|-------|--------|
| 1 | Tablas `proveedores` + `proveedor_documentos` (DPA, resolución sanitaria, etc., con fecha de vencimiento), `rfqs` + `rfq_items`, `ordenes_compra` + `oc_items` | ✅ Hecho |
| 2 | Documentos de proveedor en un bucket de Storage privado (no público como el del portafolio) — subida y visualización siempre con chequeo de permiso, URL firmada de 60 segundos, nunca un link público guardado | ✅ Hecho |
| 3 | Badge de estado de vencimiento (vigente / por vencer / vencido) en proveedores, con advertencia (no bloqueo duro) al pedir cotización u orden de compra a un proveedor sin DPA vigente | ✅ Hecho |
| 4 | Desde el detalle de un proyecto: elegir ítems de la ficha técnica y pedir cotización a un proveedor por correo (RFQ); registrar manualmente la respuesta (precio por ítem) — no hay portal de autoservicio para proveedores en esta fase | ✅ Hecho |
| 5 | Generar orden de compra (prellenada desde una cotización respondida, o manual) con cronograma de acceso y cláusula de penalización por retraso — primer borrador legal, pendiente de abogado como el resto de los textos legales | ✅ Hecho |
| 6 | Envío de la orden de compra por correo con link de solo lectura al PDF (sin ninguna acción del proveedor); el equipo marca manualmente confirmada o cancelada | ✅ Hecho |
| 7 | Notificación en tiempo real cuando se responde una RFQ o cambia el estado de una orden de compra | ✅ Hecho |

**Se encontraron y corrigieron dos hallazgos reales al probar esta fase:**
- Varios selectores del panel (Asignado a, Productor, Coordinador, Rol de usuario, y ahora Proveedor) mostraban el identificador interno en vez del nombre legible — pasaba desapercibido porque en las pruebas anteriores el valor "sin asignar" coincidía por casualidad con su propio texto. Ya corregido en los 8 selectores afectados.
- La política de seguridad del canal de notificaciones en tiempo real exigía permiso de "leads" para recibir cualquier evento, dejando a Producción y Finanzas sin notificaciones de contratos, proyectos, RFQs u órdenes de compra pese a que ya les correspondía verlas. Ya ampliada a cualquier usuario activo del CRM.

**Pendiente de tu parte:** probar el flujo con un proveedor real (o pedirme que lo pruebe de nuevo) antes de usarlo en operación real, y mandar la cláusula de penalización (`legal-drafts/clausula-penalizacion-oc.md`) a revisión de un abogado junto con los demás textos legales.

## Fase 5a — WhatsApp: inbox en el CRM — ✅ FUNCIONANDO EN PRODUCCIÓN, PROBADO DE PUNTA A PUNTA (2026-07-19)

| # | Tarea | Estado |
|---|-------|--------|
| 1 | Tablas `whatsapp_conversaciones`, `whatsapp_mensajes` (idempotente por `wa_message_id`), `whatsapp_plantillas` | ✅ Hecho |
| 2 | Webhook que recibe mensajes de Meta (`/api/webhooks/whatsapp`): valida la firma antes de confiar en cualquier dato, enlaza automáticamente con el cliente por teléfono si existe, descarga y guarda las imágenes/documentos/audios recibidos | ✅ Hecho |
| 3 | Bandeja de entrada en el panel: listado de conversaciones + hilo de mensajes + responder, con "Asignado a" igual que leads/mensajes | ✅ Hecho |
| 4 | Ventana de 24 horas de WhatsApp: si el cliente no ha escrito en las últimas 24h, el sistema exige elegir una plantilla aprobada en vez de dejar escribir texto libre (WhatsApp rechaza el texto libre fuera de esa ventana) | ✅ Hecho |
| 5 | Pantalla para cargar a mano las plantillas ya aprobadas en Meta | ✅ Hecho |
| 6 | Notificación en tiempo real cuando llega un mensaje nuevo | ✅ Hecho |

**✅ Configuración completa de Meta (2026-07-19):**
1. Business Manager "Moiras Producciones" — número dedicado `+56 9 6598 2816` verificado y **registrado** en la API de WhatsApp (Phone Number ID `1202046699662760`, WABA ID `1537670623910029`).
2. App `Moiras Producciones CRM` creada en developers.facebook.com (ID `3580505282102135`), pese a que el negocio seguía con la restricción de automatización — la creación manual (no vía API) no chocó con ella.
3. Webhook configurado y verificado: `https://www.moirasproducciones.cl/api/webhooks/whatsapp`, auto-suscrito a `messages`, `calls`, `account_update`, `message_template_status_update`, `message_template_quality_update`.
4. Usuario del sistema `CRM API Sistema` creado en Business Settings, con acceso total a la app y a la cuenta de WhatsApp — token de acceso **permanente** (`Nunca` expira) generado con permisos `whatsapp_business_management` + `whatsapp_business_messaging`.
5. Las 4 variables ya están en Vercel (producción): `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`.

**Pendiente de tu parte — pídeme ayuda cuando quieras seguir:**
1. **Esperar aprobación de Meta** de la plantilla `notificacion_lead_nuevo` (enviada a revisión el 2026-07-19, categoría Servicio/Utility, idioma Spanish (CHL) — normalmente minutos a ~24h). Revisar en `business.facebook.com/latest/whatsapp_manager/message_templates`.
2. **Cargar la plantilla aprobada en el panel** — Ajustes → Plantillas de WhatsApp → nuevo registro: `nombre = notificacion_lead_nuevo`, `idioma = es_CL`, `cuerpo` exacto: `Nuevo lead: {{1}} — {{2}} el {{3}}. Tel: {{4}}. Revisa el CRM para más detalles.`
3. **Cargar al menos un número del equipo** en Ajustes → Empresa y sitio → sección "Notificaciones de WhatsApp" (si no se ha hecho aún).
4. **Probar de punta a punta**: enviar una Solicitud de prueba desde `/cotizar` y confirmar que llega el WhatsApp al número cargado, sin afectar el email ni la creación del lead.
5. (Opcional, más adelante) Aprobar plantillas adicionales para el inbox conversacional — necesarias para responder a un cliente fuera de la ventana de 24h.

**Explícitamente fuera de esta fase:** el agente de IA (Fase 5b, ver sección propia más abajo) y la recuperación de contraseña por WhatsApp — ambas dependen de que este inbox ya esté funcionando de verdad con tráfico real, así que no tenía sentido construirlas a ciegas todavía.

### Pendiente anotado (2026-07-19) — Iniciar conversación nueva desde el panel

Surgió al diseñar la Fase 5b: hoy solo se puede responder a alguien que ya escribió primero (dentro de la ventana de 24h). Falta la función para que el equipo le escriba primero a alguien (ej. cliente que llegó por el sitio web pero nunca escribió por WhatsApp, seguimiento de una cotización, aviso de contrato listo).

**Qué se necesita (función chica, separada del bot):**
1. Una plantilla nueva aprobada por Meta, genérica y reusable — propuesta: `Hola {{1}}, te escribe el equipo de Moiras Producciones. {{2}}. Si tienes dudas, respóndenos por este medio.` (`{{1}}` = nombre del cliente, `{{2}}` = motivo específico, se escribe cada vez que se usa).
2. Botón "Nuevo mensaje" en `/admin/whatsapp` para elegir teléfono + plantilla + rellenar las variables.

No depende de la Fase 5b (agente IA) ni de que esté terminada — se puede construir en paralelo o antes.

**Bitácora 2026-07-19 (más tarde) — Primer mensaje de prueba real, 3 bloqueos encontrados y corregidos:** al mandar un WhatsApp de prueba al número, no llegó nada al panel. Se encontraron y corrigieron 3 causas reales, una detrás de otra:
1. **La app seguía "Sin publicar"** — mientras no esté publicada, Meta no entrega ningún webhook de producción, ni a administradores. Se completaron los requisitos faltantes (URL de política de privacidad corregida a `/legal/privacidad` — la primera que se puso apuntaba a una ruta que no existía, dominio de la app y categoría) y se publicó la app.
2. **El toggle "Suscribirse a webhooks" de la cuenta de WhatsApp estaba apagado** en el panel de configuración de producción — sin esto, aunque el webhook esté verificado y la app publicada, la cuenta de WhatsApp nunca queda conectada a la app para recibir eventos. Activado.
3. **Bug real de código:** el webhook (`/api/webhooks/whatsapp`) guardaba el campo `tipo` del mensaje tal cual lo manda Meta (`"text"`, `"image"`, `"document"`, en inglés), pero la restricción de la base de datos solo acepta valores en español (`texto`, `imagen`, `documento`...). El insert violaba la restricción y fallaba — y como el código nunca revisaba el error que devuelve Supabase, fallaba en silencio: la conversación se creaba bien (mostraba el nombre de contacto), pero el mensaje nunca quedaba guardado ni visible. Corregido el mapeo de tipos y agregado registro de cualquier error real de guardado que no sea un duplicado esperado.

Después de las 3 correcciones, un mensaje de prueba ("Hola") quedó guardado y visible en `/admin/whatsapp` — confirmado directamente en la base de datos.

**Bitácora 2026-07-18 — Bloqueo de Meta al crear la app (resuelto sin esperar revisión):** Al intentar crear la app "Moiras Producciones CRM" en developers.facebook.com, Meta rechazó la creación automatizada: *"Business is not allowed to claim App — Your business is prohibited from advertising, including claiming apps."* El negocio "Moiras Producciones" seguía restringido por sospecha de automatización. El cliente decidió esperar la revisión de Meta (179 días de plazo) en vez de usar el porfolio alternativo "Vantus".

**Bitácora 2026-07-19 — Meta configurado igual, sin esperar la revisión:** El cliente creó la app manualmente (sin usar el flujo automatizado que había fallado) y esta vez sí funcionó pese a que el negocio seguía restringido — la restricción de "publicidad/reclamar apps" no bloqueó la creación manual ni el registro del número. Se completó todo el flujo: registro del número (confirmado con `"success": true` vía Graph API Explorer, después de que el botón "Registrarte" del panel diera error genérico dos veces), configuración y verificación del webhook, creación de un usuario del sistema (`CRM API Sistema`) con token de acceso permanente, y carga de las 4 variables en Vercel. Deploy a producción en curso para activarlas.

## Fase 5c — Notificación de lead nuevo por WhatsApp — ✅ CÓDIGO Y MIGRACIÓN LISTOS, ⚠️ SIN PROBAR (falta plantilla aprobada)

Plan diseñado con `/grill-me` (`docs/superpowers/plans/2026-07-18-whatsapp-notificacion-lead-nuevo.md`) y construido completo el mismo día: cuando llega una Solicitud nueva desde `/cotizar`, además del email de siempre se manda un WhatsApp automático a los números del equipo configurados en Ajustes → Empresa y sitio.

| # | Tarea | Estado |
|---|-------|--------|
| 1 | Columna `whatsapp_numeros_notificacion` en `configuracion_sitio` | ✅ Hecho — aplicada en producción |
| 2 | `enviarPlantillaWhatsapp()` — función reusable de envío por plantilla (`src/lib/whatsapp/enviar.ts`) | ✅ Hecho |
| 3 | Refactor del envío manual del inbox de WhatsApp para usar la función nueva (antes tenía la llamada a Meta duplicada) | ✅ Hecho |
| 4 | Hook `notificarLeadNuevoPorWhatsapp()` enganchado en `POST /api/cotizaciones`, best-effort igual que el email | ✅ Hecho |
| 5 | Sección nueva "Notificaciones de WhatsApp" en Ajustes → Empresa y sitio, para cargar los números del equipo | ✅ Hecho |

**✅ Fase 5a ya está configurada (2026-07-19)** — mismas credenciales `WHATSAPP_ACCESS_TOKEN`/`WHATSAPP_PHONE_NUMBER_ID` ya en Vercel. **Lo único que falta:** aprobar la plantilla `notificacion_lead_nuevo` en Meta Business Manager — mientras no exista esa fila en `whatsapp_plantillas`, el sistema omite la notificación en silencio (solo un warning en el log del servidor) y el lead y el email se guardan/envían igual, sin verse afectados.

`pnpm exec tsc --noEmit` y `pnpm lint` limpios en los archivos de esta feature (el proyecto tiene errores/avisos preexistentes sin relación, ya documentados en sesiones anteriores). `pnpm build` completo sigue chocando con el mismo problema de memoria de la máquina ya visto el 2026-07-12 (no es un bug de código), así que la verificación de tipos se hizo con `tsc` directo.

**2026-07-18 (más tarde)** — El MCP de Supabase de esta sesión estaba conectado a otra cuenta (no veía `moiras-producciones`); reautenticado (`/mcp` en Claude Code) con la cuenta correcta, y la migración de arriba se aplicó directo en producción (`ALTER TABLE configuracion_sitio ADD COLUMN whatsapp_numeros_notificacion`). Revisión de seguridad (advisors) posterior sin hallazgos nuevos relacionados a este cambio.

**Pendiente de tu parte:** cuando tengas Meta configurado (Fase 5a), aprobar la plantilla `notificacion_lead_nuevo` y cargar al menos un número del equipo en Ajustes → Empresa y sitio.

## Fase 5b — Agente de IA para WhatsApp — ✅ CÓDIGO COMPLETO (2026-07-19), ⚠️ SIN PROBAR (faltan API keys + contenido real de FAQs)

Diseñado con `/brainstorming` y planificado con `writing-plans` (spec: `docs/superpowers/specs/2026-07-19-agente-ia-whatsapp-design.md`, plan: `docs/superpowers/plans/2026-07-19-agente-ia-whatsapp.md`), construido completo el mismo día vía ejecución inline (14 commits, uno por tarea). Cuando llega un WhatsApp de un cliente y la conversación está en `modo='agente_ia'`, el bot responde solo: hace triaje, contesta FAQs, entiende audio/foto/video, recopila los datos del evento (mismos campos del cotizador web) y crea la Solicitud tras consentimiento explícito — escalando a un humano si el cliente lo pide, se frustra, o el bot falla 2 veces seguidas.

| # | Tarea | Estado |
|---|-------|--------|
| 1 | Columnas `bot_datos_recopilados` (JSONB) y `bot_fallos_consecutivos` en `whatsapp_conversaciones` | ✅ Hecho — aplicada en producción |
| 2 | Detector de escalamiento por palabra clave (sin IA), corre siempre antes del modelo | ✅ Hecho |
| 3 | Contenido de FAQs (`src/config/agente-faqs.ts`) | ⚠️ Hecho con contenido genérico de ejemplo — **falta que revises y reemplaces con el contenido real de la empresa antes de activar el bot** |
| 4 | Schemas Zod de los 4 datos/herramientas del bot + ejecutores (guardar campo, confirmar consentimiento, escalar, crear Solicitud) — replican exactamente el flujo de `POST /api/cotizaciones` | ✅ Hecho |
| 5 | Cliente de NVIDIA NIM (texto + tool calling), modelo `nvidia/llama-3.1-nemotron-ultra-253b-v1` | ✅ Hecho — **falta `NVIDIA_NIM_API_KEY`** |
| 6 | Prompt del sistema (arma qué campos faltan en cada turno) | ✅ Hecho |
| 7 | Transcripción de audio con Groq Whisper (`whisper-large-v3-turbo`) | ✅ Hecho — **falta `GROQ_API_KEY`** |
| 8 | Descripción de imagen y primer fotograma de video con Groq Vision (`llama-3.2-90b-vision-preview`) + `fluent-ffmpeg` para extraer el fotograma | ✅ Hecho |
| 9 | Orquestador del turno (`procesarTurnoBot`): arma contexto, llama al modelo, ejecuta herramientas válidas con Zod, cuenta fallos y escala a las 2 fallas seguidas | ✅ Hecho |
| 10 | Extraído `enviarTextoLibre()` (antes duplicado inline en la ruta de envío manual) + auto-pausa: un mensaje manual del equipo apaga el bot solo | ✅ Hecho |
| 11 | Ruta para corregir el texto de un mensaje del bot ya enviado (typos/gramática, no reenvía nada) | ✅ Hecho |
| 12 | Bot enganchado en el webhook: multimedia se transcribe/describe antes de guardar, y si `modo='agente_ia'` se llama al orquestador | ✅ Hecho |
| 13 | UI en el hilo de WhatsApp: botón "🤖 Bot activo / 🙋 Tomaste el control" + botón "Editar" en mensajes salientes | ✅ Hecho |
| 14 | Escalamiento del bot visible en el historial de Actividad (`whatsapp_bot_escalado`) | ✅ Hecho |

**Dependencias nuevas:** `openai` (cliente compatible con NVIDIA NIM y Groq), `fluent-ffmpeg` + `@ffmpeg-installer/ffmpeg` (extracción de fotograma de video).

`pnpm exec tsc --noEmit` limpio después de cada una de las 14 tareas. `pnpm build` completo encontró un bug real: `@ffmpeg-installer/ffmpeg` resuelve su binario con un `require()` dinámico que el bundler de Next no puede rastrear al empaquetar la ruta `/api/webhooks/whatsapp` ("Module not found: Can't resolve <dynamic>"). Corregido agregando `serverExternalPackages: ["fluent-ffmpeg", "@ffmpeg-installer/ffmpeg"]` en `next.config.ts` (excluye esos paquetes del bundle del servidor, se resuelven en runtime como en Node normal — mismo patrón recomendado por Next para binarios nativos). Con el fix, el build **compiló exitosamente** ("Compiled successfully"); una etapa posterior (generación de páginas) sí chocó con el mismo problema de memoria de la máquina ya documentado en la Fase 5c — no un bug de código nuevo.

**Actualizado 2026-07-23 — el modelo cambió de proveedor y el bloqueo de API keys ya no existe:**
El texto/tool-calling y la visión se migraron de NVIDIA NIM a **OpenRouter** (`openai/gpt-4.1-mini`) hace semanas por lentitud de NVIDIA en capa gratuita — ver `src/lib/whatsapp/agente/clienteNim.ts` y `describirImagen.ts` (el nombre del archivo quedó desactualizado, pero ya no llama a NVIDIA). Verificado directo en Vercel: `OPENROUTER_API_KEY` y `GROQ_API_KEY` **ya están cargadas en Production** — no falta ninguna key. `NVIDIA_NIM_API_KEY` sigue cargada en Vercel pero no la usa nada; se puede borrar como limpieza cuando quieras.

**Pendiente real de tu parte antes de poder probar de punta a punta:**
1. Revisar y reemplazar el contenido genérico de `src/config/agente-faqs.ts` con las preguntas y respuestas reales de la empresa. ✅ Hecho 2026-07-23 — se expandió de 4 a 13 preguntas con tus respuestas reales (tipos de evento, horario, cobros, firma electrónica, medios de pago, cancelación, visita técnica, anticipación mínima).
2. Probar con WhatsApp real: cambiar manualmente una conversación de prueba a `modo='agente_ia'` (o usar el botón nuevo del panel) y seguir los 10 casos de prueba de la Tarea 15 del plan (FAQ, recopilación completa, consentimiento + creación de Solicitud, escalamiento por palabra clave, audio, foto, video, 2 fallos seguidos, auto-pausa al escribir manual, edición de mensaje del bot).

**Fix 2026-07-23 — bot "se olvidaba" de datos ya dados y sonaba muy robótico:**
Diagnosticado con una conversación real (+56989008619, revisada directo en la base de datos):
- **Causa raíz del "sigue preguntando el nombre":** el prompt del sistema (`promptSistema.ts`) solo le decía al modelo qué campos *faltaban*, nunca los valores que ya tenía guardados. El historial de mensajes que se manda al modelo está recortado a los últimos N mensajes — si un dato se dio hace más de esa ventana, el modelo dejaba de "verlo" en la conversación visible y lo volvía a preguntar, aunque siguiera guardado en `bot_datos_recopilados`. Corregido agregando un bloque explícito "Datos ya confirmados" con el valor de cada campo (no solo la lista de lo que falta), más una instrucción para actualizar un campo con `guardar_campo` si el cliente da un valor distinto al ya guardado. Complementado subiendo la ventana de historial de 10 a 20 mensajes (`responder.ts`).
- **Tono más cálido/humano/con emojis:** reescrita la sección de tono del prompt por pedido tuyo — antes limitaba a "máximo 1 emoji, nunca en mensajes de trámite", ahora usa 1-2 emojis por mensaje con confianza (más en momentos de celebración) y permite humor liviano, manteniendo el límite de 2-3 frases y la prohibición de markdown/frases de call center.
- **Bug de datos viejos pegados — corregido:** en esa misma conversación, `bot_datos_recopilados` tenía `tipo_evento: "graduacion"` de un intento abandonado días antes, mezclado con datos de una conversación nueva sobre un cumpleaños (los datos solo se limpiaban al crear una Solicitud exitosa, nunca al escalar a un humano). Decidiste limpiarlos recién **pasado un tiempo sin respuesta del cliente**, no al escalar de inmediato (para no perder datos si un humano solo responde una pregunta puntual y el bot sigue después). Implementado en `limpiarDatosBotSiInactivo()` (`herramientas.ts`), llamada desde el webhook (`api/webhooks/whatsapp/route.ts`) antes de procesar cada mensaje entrante: si pasaron **24 horas** (mismo umbral que ya se usaba para la ventana de servicio al cliente de WhatsApp, `VENTANA_HORAS` en los endpoints de admin) desde el último mensaje del cliente y quedaban datos a medio recopilar, se limpian antes de tratar el mensaje nuevo como continuación.

**Fix 2026-07-23 — toast de notificaciones (sileo) reposicionado y con colores correctos en ambos modos:**
Pediste mover los toast (aparecían abajo a la derecha, chocando visualmente con las notificaciones de escritorio de Windows) y revisar los colores en modo día/noche. Causa raíz encontrada: `theme="system"` en sileo NO lee el tema real del sitio — resuelve internamente con su propio `window.matchMedia("prefers-color-scheme")`, sin enterarse del toggle manual de next-themes (`ThemeProvider` usa `attribute="class"` en `layout.tsx`). Si alguien cambiaba el tema del sitio a mano sin que coincidiera con el del sistema operativo, los colores del toast quedaban desincronizados de la página. Corregido en `sileo-toaster.tsx`: posición pasa a `top-right`, y se le pasa el `resolvedTheme` real de next-themes en vez de `"system"` (mismo patrón `mounted`/`useEffect` que ya usa `ThemeToggle.tsx`). Verificado en el navegador enviando el formulario de Contacto en ambos modos: toast oscuro con texto claro en modo día, toast claro con texto oscuro en modo noche, ambos arriba a la derecha sin superponerse con el header.

Dos ajustes más tras revisar ese fix en el navegador:
- **Contraste del texto:** sileo trae la descripción del toast a 50% de opacidad en ambos temas — se leía forzando la vista. Subido a un nivel legible en `globals.css` (override de `[data-sileo-description]`), sin perder la jerarquía visual con el título.
- **Mensaje duplicado en Contacto:** el formulario de Contacto mostraba la misma info dos veces al enviar — el toast de éxito/error Y un panel o banner persistente en pantalla con el mismo texto, visibles al mismo tiempo (viste esto en un pantallazo real). Se quitaron los `sileo.success`/`sileo.error` de esos dos casos en `ContactoForm.tsx`, dejando solo el panel/banner persistente como fuente única de esa información (se dejó el toast de validación de teléfono porque ese caso no tiene un mensaje ya visible en pantalla).

**Fix 2026-07-23 — color del título del toast + 3 validaciones nuevas en Contacto:**
- **Color del título:** heredaba el color de estado (rojo/verde/etc), poco contraste contra el fondo casi negro del toast en modo día. A tu pedido, el ícono/badge se queda con el color de estado como señal visual, y el título ahora sigue el mismo criterio que la descripción: **blanco en modo día** (fondo oscuro), **negro en modo noche** (fondo claro) — override en `globals.css`. Nota técnica: durante la depuración el cambio no se veía reflejado pese a estar bien escrito — resultó ser caché corrupta de Turbopack (`.next`), no un error de código; se resolvió con un rebuild limpio. Verificado en el navegador en ambos modos.
- **Email inválido también muestra un toast propio:** antes dependía del popup nativo feo del navegador (`type="email"`); ahora el formulario usa `noValidate` + validación propia con el mismo estilo que el teléfono.
- **Mínimo de caracteres en el mensaje:** exige al menos 15 caracteres antes de dejar enviar, con su propio toast si no se cumple.
- **Nombre siempre en mayúsculas:** el campo se transforma a mayúsculas mientras se escribe (no solo visualmente — el valor que se guarda también queda en mayúsculas).

**Pregunta pendiente de tu parte:** preguntaste si el toast puede aparecer "dinámicamente" al lado de un elemento específico (ej. junto al captcha en Contacto). Respuesta corta: no con la librería actual (`sileo`) — su API de toasts (`sileo.error()`, etc.) solo soporta una posición fija global (una de 6 esquinas de pantalla), no anclarse a un elemento del DOM por cada llamada. Para lograr ese efecto habría que reemplazar el toast por un mensaje inline junto al campo (como ya existe para el teléfono) o cambiar de librería — pendiente de que confirmes si quieres eso.

**Fix 2026-07-24 — bot de WhatsApp no generaba la Solicitud pese a tener todos los datos, y a veces dejaba de responder:**
Diagnosticado con una conversación real (Marcelo Martinez — quinceañera en el Cajón del Maipo, revisada completa en la base de datos). El cliente dio el tipo de evento, varios servicios (pantalla, luces, DJ, música, bailarines, cóctel) y confirmó usar el mismo número de WhatsApp como teléfono; el bot le respondió "anotado" en los tres casos, pero esos campos nunca quedaron guardados en `bot_datos_recopilados` — como `crear_solicitud` exige el schema completo, la Solicitud jamás se generó aunque el cliente ya había dado todo.

Causa más probable: `max_tokens: 200` en la llamada principal al modelo (`clienteNim.ts`) es muy ajustado cuando en un mismo turno hay que redactar una respuesta de texto Y emitir una o más llamadas a `guardar_campo` (ej. un mensaje con varios servicios a la vez) — el JSON de la tool call queda truncado a mitad de camino (falla la validación en silencio) o directamente no queda presupuesto para generar texto, dejando al bot sin responder nada ese turno — coincide con el "se queda pegado" que reportaste.

- `max_tokens` subido de 200 a 500 (llamada principal) y 300 (respuesta final).
- `responder.ts`: red de seguridad — si el modelo termina un turno sin texto (por esta causa o cualquier otra), se manda un mensaje genérico en vez de dejar al cliente sin ninguna respuesta.
- `promptSistema.ts`: instrucción explícita de no decir "anotado/guardado" sin haber llamado realmente `guardar_campo` ese mismo turno, y guía de mapeo para `tipo_evento` (enum estricto de 5 valores en inglés-ASCII — "fiesta de 15" nunca iba a matchear tal cual; ahora se le dice cómo traducir términos coloquiales al valor exacto esperado).

**Pendiente real de tu parte:** revisar si a Marcelo Martinez (56959898540) hay que contactarlo manualmente para completar su cotización — su conversación real quedó con datos a medio guardar por este bug (antes del fix). Está en modo `agente_ia`, así que si vuelve a escribir el bot debería retomarla normal.

**Fix 2026-07-24 — notificación de escritorio de WhatsApp duplicaba el aviso del toast:**
Pediste que la notificación de escritorio solo aparezca cuando el usuario NO está mirando la pestaña del CRM (el toast ya avisa si está activa). Agregado un chequeo de `document.visibilityState` en `AdminRealtimeNotifier.tsx` — la notificación de escritorio de WhatsApp ahora se salta si la pestaña está visible.

**Fix 2026-07-24 — colores del toast, ronda final (confirmado vía /grill-me):**
Tras varias iteraciones en vivo, quedó así: el **título** vuelve a usar el color de estado de la librería (rojo error, verde éxito, etc.) en ambos temas, con un `text-shadow` sutil para que tenga relieve — se revirtió el blanco/negro adaptativo que se había probado antes. La **descripción** se queda blanca en modo día / negra en modo noche, pero **sólida, sin transparencia** (antes tenía algo de opacidad y se veía gris). Aplica a toda la app (sitio público + CRM), porque el `Toaster` es un solo componente global.

Causa raíz de por qué costó tanto que el color de la descripción se viera bien: `sileo` vuelve a inyectar su propio CSS por JavaScript en tiempo de ejecución (aparte del que ya se compila vía el import estático de `sileo/styles.css`) — ese segundo `<style>` queda más tarde en el `<head>` que el bundle de `globals.css`, así que en el empate de especificidad mi override perdía sin importar qué valor tuviera. Se resolvió agregando `!important` a esas reglas — verificado con `getComputedStyle()` directo en producción (`www.moirasproducciones.cl`), no solo a simple vista.

**Fix 2026-07-24 — bot de WhatsApp ahora insiste una vez si el cliente deja de responder:**
Pediste que, si el cliente no responde después de un tiempo, el bot insista con la pregunta pendiente una vez, y si sigue sin respuesta, "cierre" la conversación y arranque de nuevo más adelante — pero siempre recordando el nombre del cliente (el teléfono ya no cambia, es el de la conversación). Confirmado contigo: recordatorio a las **3 horas** (generado por el mismo modelo, repite la pregunta específica pendiente — no un mensaje genérico), cierre a las 24h **silencioso** (sin mensaje, porque pasada la ventana de 24h de WhatsApp ya no se puede mandar texto libre, solo plantillas pre-aprobadas por Meta).

- Nuevo cron (`vercel.json` → `/api/cron/recordatorio-whatsapp`, cada 30 min): revisa conversaciones en `agente_ia` con datos a medio recopilar y sin respuesta hace 3h+, y les manda el recordatorio (una sola vez por intento, vía `bot_recordatorio_enviado_en`).
- El cierre a las 24h ya lo hacía `limpiarDatosBotSiInactivo()` (agregado ayer) de forma perezosa — solo se ajustó para conservar `nombre_cliente` al resetear en vez de borrar todo.
- Migración aplicada: columna `whatsapp_conversaciones.bot_recordatorio_enviado_en`.

**Pendiente real de tu parte:** agregar la variable de entorno `CRON_SECRET` en Vercel (un string random cualquiera) para que el endpoint del cron quede protegido — Vercel la manda automáticamente como header al disparar el cron. Sin ella, el chequeo se salta y el endpoint queda sin autenticar (funciona igual, pero cualquiera que adivine la URL podría dispararlo a mano).

## Orden de fases pendientes (reordenado 2026-07-23 — cambió respecto a lo de abajo)

**Orden de prioridad, confirmado por el cliente el 2026-07-23: Fase 5b → Módulo de Pagos → Fase 7 → Fase 6.** Ya no es "5b al final" — pasó a ser lo primero. El Módulo de Pagos se agregó como fase nueva, a construir apenas se cierre la 5b. Detalle de cada fase más abajo (las descripciones de 5b/7/6 no cambiaron, solo el orden).

1. **Fase 5b — Agente IA de WhatsApp** — código completo, sin bloqueo de API keys, FAQs reales ya cargadas (13 preguntas, ver `src/config/agente-faqs.ts`). Solo falta: probar con WhatsApp real (los 10 casos de prueba de la Tarea 15 del plan).
2. **Módulo de Pagos (agregado 2026-07-23)** — ✅ código completo en producción, diseñado vía `/grill-me` y construido el mismo día. Ver sección propia más abajo con el detalle completo y los pendientes de prueba.
3. **Fase 7 — SEO** (Google Business Profile, Blog, páginas por región) — no iniciada. Orden recomendado: (1) Google Business Profile — rápido y gratis, mayor impacto en búsquedas locales tipo "producción de eventos cerca de mí", requiere acceso a la cuenta Google del cliente, no es trabajo de código; (2) Blog — contenido de intención de compra (ej. "cuánto cuesta un matrimonio en Chile"), paga en meses no semanas, necesita contenido nuevo seguido; (3) Páginas por región (fuera de RM) — solo si el servicio realmente cubre esas zonas, con contenido genuinamente distinto por región (Google penaliza plantillas copiadas con el nombre cambiado).
4. **Fase 6 — Facturación DTE** (SII directo) y ciclo de pagos — queda al final. No es un bloqueo técnico: Certificado Digital y CAF ya están tramitados. Alcance definido cuando se retome: Factura electrónica + Boleta electrónica + Nota de crédito. **Nota:** revisar si el Módulo de Pagos (fase 2 de este orden) termina cubriendo parte de lo que se pensaba hacer acá, para no duplicar trabajo.

(D9 — rediseño SaaS del panel — sigue aparte, no se reordenó: código listo, sigue pendiente de tu revisión en el navegador, sin fecha fija.)

### Módulo de Pagos — ✅ código completo en producción (2026-07-23), pendiente de prueba

Diseñado vía `/grill-me` completo antes de construir (varias decisiones cerradas contigo una por una). Registra los pagos de clientes contra el calendario de cuotas del contrato (`contrato_hitos`, ya existía) y reemplaza el placeholder estático de la tarjeta "Pagos" del Dashboard.

**Migración aplicada en producción:**
- Tabla `pagos` (`contrato_id`, `monto`, `fecha_pago`, `medio_pago`, `referencia`, `comprobante_path`, `registrado_por`) — solo medios de pago digitales: `transferencia`, `tarjeta_debito`, `tarjeta_credito`, `pos`, `link_pago`, `otro`. **Sin efectivo**, a pedido tuyo.
- Bucket privado `pagos-comprobantes` (mismo patrón que `proveedor-documentos`/`personal-documentos`/`ficha-tecnica` — URL firmada de 60 segundos, nunca un link público guardado).
- Recurso granular nuevo `pagos` (Ver/Crear/Editar/Eliminar) en Roles y Permisos — sembrado con Administrador (total) y Finanzas y Contabilidad (ver/crear/editar, sin eliminar). Ajustable por ti.

**Decisión de diseño clave — asignación en cascada, no manual:** un pago **no** se vincula a mano a un hito específico al registrarlo. `calcularEstadoHitos()` (`src/lib/pagos/calcularEstadoHitos.ts`) distribuye la suma de todos los pagos del contrato sobre sus hitos, en orden, completando cada uno antes de pasar al siguiente — si un pago deja saldo a favor, se abona automáticamente al hito siguiente; si un hito queda con saldo pendiente, se completa con el próximo pago que llegue. El estado de cada hito (pendiente/parcial/pagado) **nunca se guarda**, siempre se calcula en el momento a partir del historial real de pagos — así nunca queda desincronizado.

**Visibilidad en dos niveles** (tu pedido explícito): cualquiera que vea la Solicitud ve el estado de los hitos (pendiente/parcial/pagado), sin necesitar el permiso `pagos`. El detalle de cada pago — monto exacto, medio de pago, comprobante — solo lo ve quien tiene permiso `pagos` de lectura (mismo criterio ya usado con los datos bancarios de Proveedores).

**Construido:**
- Pestaña "Pagos" en el detalle de la Solicitud (`/admin/cotizaciones/[id]`), visible solo cuando ya existe un Contrato **firmado** (antes no hay hitos reales que mostrar).
- Formulario para registrar un pago: monto, fecha, medio de pago, número de referencia (obligatorio) y comprobante adjunto (obligatorio, PDF o imagen).
- Tarjeta "Pagos" real en el Dashboard: "Cobrado este mes" + "Pendiente de cobro" — antes era un placeholder fijo con "No hay pagos registrados aún."
- Correo automático al cliente (Resend) cada vez que se registra un pago, con la tabla completa de hitos y su estado actualizado — best-effort (nunca bloquea ni rompe el registro del pago si falla el envío).

**Pendiente de tu parte — nunca se probó en el navegador:**
1. Firma un contrato de prueba (o usa uno existente) y registra un pago parcial, luego otro que complete el hito y deje saldo a favor en el siguiente — confirma que la cascada calcula bien (el mismo ejemplo que usamos para diseñarlo: hito de $1.000.000, pago de $950.000, luego pago de $1.000.000 más).
2. Confirma que llega el correo de notificación al cliente.
3. Confirma que un usuario sin permiso `pagos` (ej. Ventas) ve el estado de los hitos pero no el historial de pagos ni el botón de registrar.
4. Revisa los números de la tarjeta "Pagos" del Dashboard contra la realidad una vez haya pagos de verdad.

**Completadas, ya no bloquean nada:**
- Copia de PDF con firma (FES) al cliente + fix de caché + autocompletado de Nombre/Dirección — ✅ completa (2026-07-11, ver detalle abajo).
- Ficha Técnica del Evento / Anexo A — Fase A ✅ completa (2026-07-11) y Fase B ✅ completa (2026-07-12, ver detalle abajo).
- Textos legales (contrato, DPA proveedores, cláusula penalización OC) — ✅ revisados por abogado.
Fase 5a (inbox de WhatsApp) ya tiene el código listo, pero sigue bloqueada por tu parte — falta que configures las credenciales de Meta (ver sección arriba). Eso no depende del orden de este roadmap: se puede probar en cualquier momento que quede configurado, en paralelo a lo demás.

### Copia de PDF con firma al cliente + mejoras al formulario de firma del Contrato — ✅ COMPLETA (2026-07-11)

**Origen:** cuando el cliente aprobaba una Cotización o firmaba un Contrato, no le llegaba copia por correo del PDF con el respaldo de su firma electrónica simple (FES) — solo lo veía el equipo internamente. Además, al volver a entrar al link después de firmar, el sello de "Firma verificada" a veces no aparecía.

**Causa raíz confirmada:** ninguna de las 4 páginas/rutas públicas por token (`/propuesta/[token]`, `/contrato/[token]` y sus rutas de PDF) forzaba renderizado dinámico — a diferencia de las rutas del panel admin (que sí leen la sesión). Next.js cacheaba la primera respuesta de cada link para siempre, sirviendo la versión de antes de aprobar/firmar incluso en visitas posteriores. Corregido agregando `revalidate = 0` / `force-dynamic` a las 4 rutas.

**Ya construido y probado con correos reales (Fase 1, la parte urgente):**
- Al aprobar una Cotización o firmar un Contrato, el cliente recibe automáticamente un correo con el PDF final adjunto (con el sello de aprobación/firma visible), un párrafo de próximos pasos, y el contacto del ejecutivo asignado (o del equipo si no hay nadie asignado). No se envía nada al rechazar una cotización.
- Fix del caché de los 4 links públicos, confirmado que la página vuelve a mostrar el estado correcto sin depender de un deploy nuevo.
- Queda registrado en la pestaña Actividad de cada Solicitud cuándo se envió cada copia.
- RUT del formulario de firma: revisado de nuevo — ya era obligatorio y ya se validaba correctamente, no tenía ningún bug real.

**Autocompletado de Nombre y Dirección — confirmado funcionando en producción (2026-07-11):**
- **Nombre al ingresar el RUT** (Fase 2): usa un servicio de terceros ("rutificador", scraper del padrón electoral vía Apify, actor `scraperschile/rutificador`) — el campo queda siempre editable, nunca se guarda como dato oficial. Asíncrono (el scraper tarda 15-35s): el formulario inicia la búsqueda al salir del campo RUT y hace polling hasta 45s con aviso "Buscando tu nombre por RUT…". Probado de punta a punta con RUT real, autocompleta correctamente.
- **Dirección** (Fase 3): Google Places Autocomplete (API clásica `google.maps.places.Autocomplete`), restringido a Chile. Requirió 3 APIs habilitadas en Google Cloud (Maps JavaScript API, Places API legacy, Places API (New)) más restricción de sitio web `https://www.moirasproducciones.cl/*` en la clave — y un fix de código (el script tardaba un instante en poblar `google.maps.places` tras cargar, se agregó espera activa). Probado con dropdown real de Google, selección puebla el campo.
- Orden del formulario ajustado: RUT primero (para que el autocompletado de Nombre tenga sentido en el flujo), luego Nombre, Dirección, Teléfono, Representante.

Diseñado con el agente de arquitectura antes de construir (`PLAN-copia-pdf-firma-cliente.md`).

### Ficha Técnica del Evento / Anexo A — Fase A — ✅ COMPLETA (2026-07-11)

El contrato decía tres veces "se adjunta como Anexo A — Ficha Técnica del Evento" pero ese anexo nunca se generaba ni se mostraba al cliente — un cliente podía estar firmando un documento que menciona un anexo inexistente. Diseñado primero con el agente de arquitectura (plan en `PLAN-ficha-tecnica-evento.md`), confirmado contigo vía `/grill-me` antes de construir.

Se construyó una nueva pestaña "Ficha Técnica" en el detalle de cada Solicitud (junto a Cotizaciones y Contratos): se habilita apenas hay una Cotización aprobada, arma la tabla de ítems (precargada automáticamente desde la Cotización aprobada, editable después) y notas técnicas, con descarga en PDF propio. Al generar el contrato, esos ítems quedan congelados (de solo lectura) para que coincidan exactamente con lo que el cliente firma — si ya avanzó, no se puede generar el contrato sin completar antes esta pestaña.

**El fix legal real:** los ítems ahora se insertan como una tabla "Anexo A" dentro del mismo documento HTML que el cliente firma electrónicamente (no solo en el PDF descargable) — por lo tanto quedan cubiertos por el hash de integridad (SHA-256) que garantiza que el contrato no se alteró después de firmado. Antes de este cambio, el hash no cubría ningún detalle de los servicios contratados.

Para evitar confusión con la ficha técnica operativa que ya existía (la que arma bodega/proveedores después de firmar, tabla `oci`/`oci_items`), esa pantalla se renombró a "Ficha Técnica Operativa (Bodega)" — son dos documentos distintos con nombres parecidos a propósito diferenciados.

Permisos: Producción puede crear y editar la Ficha Técnica del Evento; Ventas y Finanzas solo la pueden ver (mismo criterio que Bodega/Proveedores) — Administrador tiene acceso total como siempre.

**Probado de punta a punta** (datos reales de prueba, ya limpiados de la base de datos): Cotización aprobada → iniciar Ficha Técnica → editar ítems y notas técnicas → generar contrato → se confirmó que los ítems quedaron congelados, que el Anexo A aparece en el documento firmado con el hash correcto, y que el PDF del contrato también lo muestra. Se confirmó también que intentar generar un contrato sin completar la Ficha Técnica se bloquea correctamente (con aviso claro), tanto en la pantalla como si alguien intentara saltarse la pantalla directamente.

### Ficha Técnica del Evento / Anexo A — Fase B — ✅ COMPLETA (2026-07-12)

Editor visual del plano del evento, con `react-konva`: paleta de elementos arrastrables (rotar/redimensionar), conversión metros↔píxeles, aviso visual (no bloqueante, mismo criterio del resto del CRM) si un elemento se sale del salón o se superpone con otro, y elemento especial "Muro LED" con calculadora de tamaño físico real (módulo × columnas/filas). El plano se exporta a PNG, se sube a Storage, y se incluye en el PDF de la Ficha Técnica junto con las fotos del lugar (subida/borrado ya soportado).

De paso se cerró un pendiente más antiguo: la configuración dinámica de "Ajustes → Empresa y sitio" no llegaba a todo el sitio como debía — Footer, Contacto público, Términos y condiciones, Política de privacidad, Header, Hero, CTABanner, datos estructurados SEO (JSON-LD) y los correos automáticos del CRM seguían usando el teléfono/email fijos del código en vez de los configurados en el panel. Ya corregido en todos esos puntos; cambiar el teléfono o email en Ajustes ahora se refleja en todo el sitio sin tocar código.

**Bug corregido de paso:** editar un usuario del panel no guardaba su RUT ni Comuna (y por lo tanto tampoco Región/Provincia, que se derivan de la comuna) — la consulta que arma la lista de usuarios no traía esas columnas, así que el formulario de edición siempre las mostraba vacías y el guardado las pisaba con `null` sin avisar. Corregido.

---

### Borrado forzado (solo Administrador) de Clientes, Solicitudes y Contratos — ✅ COMPLETA (2026-07-11)

Hasta ahora la única forma de borrar un Cliente o un Contrato, o una Solicitud que ya había avanzado más allá de "nueva" (con Cotización/Contrato/Proyecto asociado), era entrando directo a la base de datos por SQL — sin esa vía, el borrado normal del panel (con sus reglas de negocio, ver Etapa D8b) se bloqueaba a propósito. Se agregó un borrado forzado que **salta esas guardas legales**, restringido exclusivamente al rol Administrador (nunca disponible por permiso de rol común, a diferencia del resto del CRM):

- Borrado en cascada respetando el orden real de llaves foráneas de la base (firmas → órdenes de compra → RFQ → OCI → proyectos → actividades → contratos → fichas técnicas → propuestas → cotizaciones → clientes).
- Antes de confirmar, el panel muestra el "impacto" real (cuántos registros dependientes se van a borrar).
- Modal de confirmación reforzado: avisa con fuerza si hay de por medio un contrato ya **firmado**, y exige escribir la palabra "ELIMINAR" para habilitar el botón.

**Pendiente de tu parte:** usar esta función con cuidado — no tiene deshacer. Pensada para limpiar datos de prueba o errores reales, no para uso rutinario.

## Etapa D9 — Rediseño SaaS Premium del panel (solo frontend) — 🔵 DISEÑADA (vía `/grill-me`, 2026-07-12), no construida aún

**Origen:** el cliente considera el rediseño de la Etapa D2 (inspirado en Twenty CRM) insuficiente — quiere un nivel visual más "producto SaaS premium", con dos referencias visuales (dashboard "Nexus" de Dribbble, y un CRM real "Pompeyo Enterprise") — ambas **solo de inspiración**, no plantillas a calcar. Contexto de fondo: el cliente quiere eventualmente vender este CRM a otras productoras de eventos — ver [[project-crm-vender-a-otras-productoras]] en memoria — por eso varias decisiones abajo priorizan reusar la infraestructura de marca configurable ya construida (Etapa D1) en vez de fijar algo específico a Moiras.

**Regla acordada para toda esta etapa:** solo frontend — el backend (esquema de base de datos, tablas) se mantiene intacto. Se permiten: queries nuevas de solo lectura sobre tablas existentes, y cambios chicos que reusan columnas ya existentes (ej. guardar más detalle en un campo JSON que ya existe). No se permiten tablas nuevas ni módulos de negocio nuevos — esos quedan fuera de esta etapa (ver "Diferido" abajo).

**Decisiones cerradas:**

| # | Decisión | Detalle |
|---|----------|---------|
| 1 | Paleta del panel | Se mantiene compartida con la paleta configurable del sitio público (Ajustes → Empresa y sitio, 16 presets) — no una paleta fija propia del panel. Decisión ligada a la intención de venta a otras productoras: cada futuro cliente personaliza su marca y el panel debe sentirse parte de ella. |
| 2 | Sidebar | Sigue respetando el toggle de tema claro/oscuro existente — no queda oscuro fijo (a diferencia de la referencia Nexus), para no chocar con paletas configurables claras que una productora futura elija. |
| 3 | Header/Sidebar — chrome | Anchos ajustados a proporciones premium (referencia Pompeyo), logo encajado en la intersección header+sidebar, sidebar reagrupado por secciones con etiquetas tipo mayúscula pequeña (equivalentes a Moiras, no automotrices). |
| 4 | Header — contenido | Barra de búsqueda global visible de forma permanente (ya existe como Ctrl+K, se expone en el header), avatar + nombre + rol con dropdown, toggle de tema (ya existe). |
| 5 | Campanita de notificaciones con historial | Nueva — lista los últimos eventos ya registrados en `actividades` (sin tabla nueva), estado "visto" guardado en `localStorage` del navegador (sin campo nuevo en base de datos). Reemplaza/complementa el toast en vivo actual, que solo muestra la notificación del momento y no deja repasar qué se perdió. |
| 6 | Dashboard nuevo | Saludo personalizado por horario ("Buenas tardes, [nombre]") + frase motivacional aleatoria + fecha. 4 tarjetas KPI: Clientes registrados, Solicitudes totales, Proyectos en producción, Eventos próximos 7 días. 2 gráficos nuevos (requieren queries de solo lectura nuevas, ya aprobado): Ingresos por mes (línea, contratos firmados) y Solicitudes por tipo de evento (dona). Debajo: Próximos eventos + Últimas solicitudes (rediseño visual de lo que ya existe) + tarjeta de pagos con estado vacío ("No hay pagos registrados aún" — la función de pagos real sigue pausada, ver más abajo). |
| 7 | Detalle de Solicitud — ancho | Se ensancha el contenedor (`max-w-4xl` → `max-w-7xl` en `src/app/admin/(protected)/cotizaciones/[id]/page.tsx:138`), corrige el espacio sobrante en pantallas anchas que el cliente mostró en captura. |
| 8 | Detalle de Solicitud — historial de Gestión | Hoy cambios de Estado/Asignado a/Notas internas ya generan una actividad (`lead_editado`) pero solo el timeline muestra "Solicitud editada" genérico, sin decir qué cambió. Se mejora para guardar y mostrar valor anterior → nuevo (reusa la misma columna `datos` JSON que ya existe en `actividades`, sin cambiar el esquema). |
| 9 | Módulo Configuración | Se consolidan los 5 links sueltos del submenú "Ajustes" (Empresa y sitio, Portafolio, Slider, Usuarios, Roles y permisos) en un solo ítem "Configuración" del sidebar principal, con su propia navegación interna en pestañas — libera espacio en el sidebar (hoy 10 ítems). Se suma una pestaña nueva **"Mi Perfil"**: cada usuario (no solo Administrador) edita su propio nombre/teléfono, cambia su propia contraseña (usa `supabase.auth.updateUser()`, ya viene incluido, no requiere backend propio), y sube su propia foto de perfil (la columna `avatar_url` en `usuarios_crm` ya existe — hoy solo se llena automático al entrar con Google, falta el bucket de Storage + UI para que cualquier usuario la suba a mano, incluidos los que entran por username/contraseña). Se descartan pestañas de la referencia sin equivalente en producción de eventos (Catálogos, Convenios y Asignaciones, Precios de Lista, Rendim. y Emisiones — son específicas de la industria automotriz de la referencia). |
| 10 | Cotizaciones y Agenda | Restyle visual (tarjetas KPI, tabs por estado con contador, layout de calendario) reusando exactamente los datos que ya existen hoy — sin sumar el sistema de tareas asignables ni exportar a Excel (ver diferido). |

**Diferido explícitamente — anotado, no se construye en esta etapa:**
- **Ticketera interna de soporte/solicitudes** (staff manda ticket → llega al administrador) — función nueva de verdad, necesita tabla nueva. El cliente pidió dejarla para después.
- **Sistema de Tareas asignables a ejecutivos** ("Agenda y Tareas" de la referencia — Pendientes/Vencidas/Completadas, asignar tarea a una persona) — distinto a la Agenda D3 actual (que es de eventos/fechas bloqueadas, no de tareas). Función nueva, tabla nueva. Para después.
- **Exportar a Excel** (Cotizaciones) — función chica pero nueva. El cliente decidió que tiene más sentido cuando exista un futuro dashboard de métricas/metas — no aislada como está hoy.
- **Seguimiento de pago de Solicitudes/Contratos** — sigue pausado desde antes de esta etapa (ver Bitácora 2026-07-12 más abajo), el Dashboard nuevo solo deja el espacio visual listo con estado vacío.

**Plan de arquitectura técnico:** `PLAN-rediseno-saas-D9.md` (raíz del repo), generado con el agente de arquitectura antes de tocar código.

**Estado de construcción (actualizado 2026-07-12): las 5 fases están completas en código, probadas en local (`tsc --noEmit` y `pnpm lint` limpios), pendiente de tu revisión en el navegador antes de desplegar.**

- ✅ Fase A — historial de Gestión con antes→después, ancho del detalle de Solicitud corregido, Dashboard nuevo (saludo personalizado, 4 KPIs, gráfico de ingresos por mes, gráfico de solicitudes por tipo de evento, próximos eventos, últimas solicitudes, tarjeta de pagos en estado vacío).
- ✅ Fase B — Configuración consolidada en pestañas + "Mi Perfil" nuevo (nombre, teléfono, contraseña, foto — cualquier usuario, no solo Administrador). Se reusó el bucket público `imagenes` ya existente en vez de crear uno nuevo, mismo patrón que Bodega/Portafolio/Slider/Logo.
- ✅ Fase C — campanita de notificaciones con historial en el header (sin tabla nueva, reusa `actividades`).
- ✅ Fase D — chrome compartido rediseñado: logo en la intersección header+sidebar, sidebar reagrupada por secciones (Ventas/Operación/Recursos), ítem único "Configuración" visible para cualquier usuario (antes solo Admin). Ajustado dos veces según feedback del cliente: el control de colapsar se movió al header (junto a las migas de pan) para darle todo el espacio al logo, y el buscador global dejó de ser un modal con Ctrl+K — ahora es un campo siempre visible que filtra al instante en un desplegable debajo.
- ✅ Fase E — tarjetas KPI mensuales en Solicitudes y tarjetas KPI en Agenda (eventos confirmados, tentativos, días bloqueados, próximos 7 días), reusando datos ya existentes.

**Barrido adicional de espacio sobrante (a pedido del cliente, no estaba en el plan original):** el mismo bug de contenedor angosto que se corrigió en el detalle de Solicitud (Fase A) se encontró también en Configuración, detalle de Proyecto, Bodega, Personal, Proveedores, Mi Perfil y Plantillas de WhatsApp — todos ensanchados. El hilo de WhatsApp se ensanchó de forma moderada a propósito (un chat estirado a todo el ancho se lee peor).

**Bugs reales encontrados y corregidos durante las pruebas en el navegador:**
- `ActividadTimeline.tsx` rompía el build de producción por falta de `"use client"` tras agregarle estado local.
- Canales de Supabase Realtime (`VisitantesEnVivo`, `RealtimeRefresher`, `AdminRealtimeNotifier`) podían chocar entre sí en desarrollo (React Strict Mode / Fast Refresh) con el error "cannot add callbacks after subscribe()" — se blindaron los 3 para remover cualquier canal viejo con el mismo topic antes de crear uno nuevo.

**Aún no desplegado a producción** — falta tu revisión completa en el navegador y tu aprobación antes de subir.

---

## Configuración WhatsApp (solo Admin) + Categorización de Proveedores — ✅ EN PRODUCCIÓN, con pendientes de prueba (2026-07-23)

### Plantillas de WhatsApp → Configuración, solo Administrador — ✅ completo y probado

Antes la pantalla de plantillas no tenía ningún chequeo de permiso propio (cualquiera con la URL entraba), y crear/editar usaba el permiso genérico `whatsapp` que también tienen Ventas/Producción para el inbox — no estaba realmente restringido a Administrador, como pedías.

- Nueva tab "WhatsApp" en `Configuración` (`soloAdmin: true`, mismo patrón que Roles y Permisos).
- Página movida de `/admin/whatsapp/plantillas` a `/admin/configuracion/whatsapp`; la ruta vieja redirige a la nueva.
- Crear/editar/eliminar plantillas ahora usa `requireAdmin()` en vez del permiso genérico.
- El link "Plantillas" dentro del hilo de WhatsApp solo se muestra a administradores.
- De paso se encontró y corrigió un bug real: el formulario de plantillas no tenía campo de idioma (quedaba fijo en `"es"`), así que una plantilla aprobada por Meta en otro locale (ej. `es_CL`, como la tuya) se guardaba con el idioma equivocado y el envío real habría fallado en silencio.

**Probado en producción:** cargaste la plantilla `notificacion_lead_nuevo` real, quedó con el idioma correcto y aparece como Aprobada.

### Limpieza de lint (26 errores, 9 warnings → 0) — ✅ completo

De paso se desactivó `react-hooks/set-state-in-effect` (regla nueva de `eslint-config-next` 16.2.9 que marcaba como error patrones ya correctos usados en todo el proyecto — hidratación desde localStorage/next-themes, sync con props/Realtime) y se corrigieron el resto de los hallazgos reales uno por uno (ver commit `db5fe89` para el detalle completo). No afecta ninguna pantalla visible, solo higiene de código.

### Categorización de Proveedores por tipo + ficha técnica de Locales — ✅ código en producción

Diseñado completo vía `/grill-me` contigo, incluyendo una investigación externa (tu NotebookLM) sobre categorías de proveedores y campos típicos de la industria de eventos.

**Migración aplicada en producción (Supabase, proyecto `moiras-producciones`):**
- `proveedores.tipo` — 10 categorías fijas: `locales`, `audiovisual`, `catering`, `decoracion`, `registro_visual`, `entretenimiento`, `logistica`, `seguridad`, `digital`, `otros`. Nullable — los proveedores existentes quedaron **sin categorizar a propósito** (decidimos no adivinar el tipo a partir del `rubro` de texto libre, para no guardar datos mal categorizados que nadie revisa después).
- `proveedores.banco`, `tipo_cuenta`, `numero_cuenta`, `email_confirmacion_pago` — datos bancarios del proveedor.
- `proveedores.telefonos` (arreglo) reemplaza el `telefono` único — con backfill del dato existente, sin pérdida.
- `proveedores.sitio_web`.
- Tabla nueva `proveedor_ficha_local` (1:1, `on delete cascade`): `capacidad_aforo_banquete`, `capacidad_aforo_teatro`, `altura_libre_techo`, `potencia_electrica_kva`, `restricciones_decibeles`, `plan_b_clima`.
- Nuevo recurso granular `proveedores_bancarios` (read+edit), visible y ajustable desde Roles y Permisos — sembrado por defecto solo a **Finanzas y Contabilidad** (Administrador siempre tiene acceso total, como el resto del sistema). **Nota:** los roles del CRM ya no son los 4 originales (Administrador/Ventas/Producción/Finanzas) — hoy hay 8, incluyendo "Finanzas y Contabilidad", "Producción y Operaciones", "Marketing y Ventas", etc. — los fuiste creando/renombrando desde Roles y Permisos en algún momento después del diseño original.

**Código:**
- El campo "Rubro" (texto libre) solo aparece en el formulario cuando el tipo es "Otros" — para el resto, el tipo ya es la categoría.
- Sección de datos bancarios oculta por completo (server-side, no solo el input) salvo para quien tenga el permiso `proveedores_bancarios`.
- Pestaña "Ficha técnica del local" en el detalle del proveedor, solo visible cuando `tipo = "locales"`.
- Filtro por Tipo en el listado (dropdown, incluye "Sin categorizar"), combinado con el filtro de Documentos que ya existía (`DataTable` ahora soporta varios filtros a la vez).
- Teléfonos múltiples (agregar/quitar, mismo patrón que los números de notificación de WhatsApp del equipo) + Sitio web.
- Se corrigieron 2 bugs visuales reales encontrados al probar en el navegador: el dropdown de "Tipo de proveedor" se salía del cuadro con etiquetas largas (faltaba `className="w-full"` en el trigger, mismo patrón que ya usaban los selects de banco), y el filtro de Tipo como fila de botones (pills) era ilegible con 9+ categorías — pasó a ser un dropdown.

**Pendiente de tu parte:**
1. **Probar la Ficha técnica del local de punta a punta** — nunca se probó en el navegador. Crea un proveedor tipo "Locales" y confirma que la pestaña aparece y guarda bien.
2. **Confirmar que la restricción de datos bancarios funciona con un usuario real** de rol "Finanzas y Contabilidad" (debe verlos) y con otro rol que no sea Administrador (no debe verlos) — solo se verificó por código, no con una sesión real de otro usuario.
3. **Categorizar los proveedores existentes** (hoy todos aparecen "Sin categorizar") cuando tengas tiempo — es trabajo manual, no de código.

---

## Datos del cliente en la Solicitud, navegación Cliente↔Solicitud, pipeline de proveedores pre-contrato y Dashboard con widgets personalizables — ✅ EN PRODUCCIÓN, con pendientes de prueba (2026-07-24)

### Datos de identidad del cliente (RUT, razón social, giro, dirección) + navegación bidireccional Cliente↔Solicitud — ✅ completo, probado en el navegador

A tu pedido, el bot de WhatsApp y el resolvedor de clientes ahora pueden pedir/guardar RUT, razón social, giro y dirección — campos opcionales, sin bloquear el flujo si el cliente no los da.

- `resolverOCrearCliente()` (`src/lib/clientes/resolverOCrear.ts`) acepta los 4 campos nuevos: si el cliente ya existía, solo completa los que tenía vacíos (nunca pisa un dato ya cargado); si es nuevo, los guarda directo.
- Bot de WhatsApp: el prompt del sistema los pide juntos, cerca del final de la conversación, siempre como opcionales — RUT con el mismo formateador que ya usa el resto del CRM (`formatRutCL`).
- Nueva pestaña/botón "Ver ficha del cliente" en la Solicitud → lleva a `/admin/clientes?cliente=<id>` con el cliente ya seleccionado. Desde la ficha del cliente, nueva sección "Solicitudes de este cliente" con cada una como link directo de vuelta — ida y vuelta completa entre Cliente y Solicitud, como pediste.

**Bug real corregido de paso:** un mensaje de prueba con el servicio "Espectáculo, Animación y Talento" (el único título del catálogo con una coma adentro) quedaba guardado como dos servicios separados y falsos ("Espectáculo" y "Animación y Talento") — el código partía el texto por coma antes de comparar contra el catálogo. Corregido probando el string completo primero.

**Probado de punta a punta en el navegador:** ida y vuelta Cliente↔Solicitud confirmada, y el badge del servicio con coma interna se ve correcto como uno solo. **Pendiente de tu parte:** probar la recolección de RUT/razón social en una conversación real de WhatsApp (nunca se probó con tráfico real, solo revisado en código).

### Pipeline de proveedores antes de firmar contrato (pedido de cotización a proveedor desde la Solicitud) — ✅ completo, probado en el navegador

Diseñado vía `/grill-me` completo (arquitectura confirmada contigo pregunta por pregunta antes de construir). Antes, pedir cotización a un proveedor (lo que el código sigue llamando internamente "RFQ") solo existía dentro de un Proyecto ya abierto — es decir, después de firmar el contrato. Ahora también se puede hacer directamente desde una Solicitud, mientras el vendedor todavía está averiguando qué necesita el cliente y cotizando con proveedores, sin esperar a tener un contrato firmado.

- Se encontró un conflicto real de arquitectura antes de construir: la Ficha Técnica exigía una Propuesta ya aprobada (columna `propuesta_id` obligatoria en la base de datos), lo que hacía imposible cargar ítems para cotizar a un proveedor antes de tener una propuesta. Se resolvió haciendo esa columna opcional: ahora se puede crear y llenar la Ficha Técnica a mano desde el inicio (para que el vendedor cotice con proveedores), y cuando eventualmente se aprueba una Propuesta, sus ítems reemplazan automáticamente los provisorios (mismo comportamiento de "espejo congelado" que ya existía, solo que ahora puede arrancar antes).
- Las tablas `rfqs`/`rfq_items` ahora aceptan venir de un Proyecto **o** de una Solicitud (nunca ambos a la vez, reforzado con una restricción en la base de datos) — se reutilizó la tabla existente en vez de crear una paralela.
- Nueva pestaña **"Proveedores"** en el detalle de la Solicitud: se puede elegir ítems específicos de la Ficha Técnica y mandarlos a cotizar a un proveedor por correo — permite mandar un subconjunto de ítems a un proveedor y otro subconjunto a otro proveedor distinto (ej. mesas a un proveedor, sonido a otro), tal como confirmaste.
- **Orden de pestañas reordenado** para reflejar el flujo real: Resumen → Ficha Técnica → Proveedores → Cotizaciones → Contratos → Actividad.
- Todas las siglas se evitaron en el texto visible: "Solicitudes de cotización (RFQ)" pasó a llamarse "Cotizaciones pedidas a proveedores" en toda la interfaz (el nombre interno en el código/base de datos no cambió, solo el texto que ves).
- Corregido de paso un bug visual del componente compartido de desplegables (`select.tsx`, usado en todo el panel): el ancho quedaba fijo al del botón, cortando nombres largos de proveedor — ahora crece según el contenido con un tope razonable.

**Probado de punta a punta en el navegador:** Ficha Técnica creada sin Propuesta aprobada, ítem agregado, pestaña Proveedores lista para cotizar; desplegable de proveedor mostrando el nombre completo sin cortes. **Pendiente de tu parte:** nunca se probó el envío real de un correo de cotización a un proveedor de verdad (se verificó hasta el formulario listo para enviar).

### Historial de "Gestión" con nombre de quien hizo el cambio — ✅ completo, probado en el navegador

A tu pedido de mejorar la tarjeta "Gestión" del detalle de la Solicitud (estado/asignado a/notas internas) con un historial visible, se agregó directamente ahí (sin nueva pantalla) un bloque "Últimos cambios" con los últimos 3 registros, cada uno con fecha, **nombre real de quién lo hizo** (antes el timeline solo decía "por el cliente" cuando aplicaba, nunca el nombre de un usuario del equipo) y el detalle campo por campo (valor anterior → nuevo). El historial completo sigue disponible en la pestaña Actividad, ahora también con nombre de usuario. No hizo falta ningún cambio de base de datos — ya se guardaba todo, solo faltaba mostrarlo con el nombre resuelto.

**Probado de punta a punta en el navegador:** editada una nota interna, confirmado que aparece en "Últimos cambios" con el nombre real del usuario, y lo mismo en la pestaña Actividad completa (incluidos eventos del sistema y de creación de Ficha Técnica).

### Dashboard con widgets personalizables por permiso, rol y usuario — ✅ completo, probado en el navegador

Diseñado vía `/grill-me` completo (arquitectura de 3 capas confirmada contigo antes de construir). Reemplaza el Dashboard fijo por uno armado con "widgets" (tarjetas) que cada usuario puede reordenar arrastrando, ocultar y restaurar a su gusto — con 3 niveles de control, de más a menos general:

1. **Permiso del recurso** (ej. necesitas permiso de "proveedores" para ver el widget de Proveedores activos) — el filtro final, nunca se salta: sin el permiso, el widget jamás aparece, sin importar lo que digan las capas de abajo.
2. **Configuración por rol** (nueva pantalla Configuración → "Widgets del Dashboard", solo Administrador): define qué widgets vienen visibles por defecto para cada rol.
3. **Preferencia personal**: cada usuario ajusta los suyos desde su propio Dashboard (arrastrar para reordenar, ocultar/restaurar) — esto manda por sobre el default del rol cuando existe.

**Se crearon 20 widgets** (clientes registrados, solicitudes totales, proyectos en producción, eventos próximos 7 días, ingresos por mes, solicitudes por tipo, próximos eventos, últimas solicitudes, pagos, propuestas pendientes, contratos por firmar, fichas técnicas incompletas, proveedores activos, cotizaciones a proveedores pendientes, órdenes de compra pendientes, resumen de bodega, personal disponible, WhatsApp sin leer, usuarios activos, portafolio publicado) — cada uno filtrado por el permiso del recurso que le corresponde.

**Construido:**
- Migración: tablas `rol_dashboard_widgets` (default por rol) y `usuario_dashboard_widgets` (preferencia personal), con RLS.
- Dashboard reordenable (arrastrar y soltar) con botón "Personalizar widgets", ocultar/restaurar con panel de widgets ocultos.
- Pantalla nueva Configuración → "Widgets del Dashboard" (solo Administrador): elige, por rol, qué widgets vienen habilitados por defecto — mismo patrón visual que "Roles y permisos".

**Probado extensivamente en el navegador:** los 20 widgets muestran datos reales; ocultar/mostrar/restaurar persiste al recargar la página; el default por rol se probó (se apagó "Pagos" para el rol Marketing y Ventas, confirmado en la base de datos) y se revirtió después por ser solo una prueba, no una decisión real sobre ese rol.

**Preguntaste por 3 capacidades adicionales para el Dashboard** (cambiar tamaño/diseño libre tipo esqueleto, gráficos personalizables tipo constructor, filtros por fecha/usuario por widget) — confirmaste que las quieres las 3, pero decidiste explícitamente **dejarlo para otra sesión** por el tamaño del trabajo. No se ha iniciado nada de esto — no retomar sin que lo pidas de nuevo.

---

# Roadmap de rediseño (D1–D7, + D8 agregada el 2026-07-08)

Acordado el 2026-07-05: revisión UI/UX + rediseño SaaS del panel (inspirado en Twenty CRM, adoptando su diseño sin migrar) + módulos nuevos, **una etapa a la vez**: D1 Configuración de empresa y sitio → D2 Rediseño SaaS del panel + documentos → D3 Agenda + Google Calendar → D4 Bodega (inventario mixto con asignación a eventos) → D5 Portafolio multimedia + slider administrable → D6 Personal freelance → D7 Agente IA de respuestas (WhatsApp/correo, con horarios de atención: lu–ju 09:00–18:30, vi 09:00–18:00, eventos lunes a domingo).

## Etapa D1 — Configuración de empresa y sitio — ✅ COMPLETA (probada en producción)

| # | Entregado | Estado |
|---|-----------|--------|
| 1 | Pantalla Ajustes → Empresa y sitio (solo administrador) | ✅ Probada |
| 2 | Logo cambiable en 2 versiones (fondo claro/oscuro) para logos estacionales, con restaurar original | ✅ Hecho (la subida real la pruebas tú cuando quieras) |
| 3 | Paleta del sitio público: 16 presets (fuego, dorado, rosa, burdeo, corporativo, esmeralda, violeta, turquesa, navidad, fiestas patrias, halloween, verano, invierno, monocromo, amanecer, bosque) + ajuste fino con 3 selectores de color; contraste corregido automáticamente | ✅ Probada en vivo (esmeralda → sitio verde al instante → restaurado a fuego) |
| 4 | Datos de empresa (razón social, RUT, dirección, teléfono, email) editables — alimentan el pie del sitio y los contratos/PDFs | ✅ Hecho |
| 5 | Redes sociales configurables (Instagram, Facebook, TikTok, YouTube, LinkedIn) — el pie del sitio muestra solo las que tienen link | ✅ Probada (TikTok de prueba apareció y se quitó) |
| 6 | Horarios de atención y tope de eventos por día guardados en la misma configuración (los usará la agenda D3 y el agente D7) | ✅ Hecho |

## Etapa D2 — Rediseño SaaS del panel — ✅ COMPLETA (probada en producción)

| # | Entregado | Estado |
|---|-----------|--------|
| 1 | Header nuevo: migas de pan (Dashboard → sección → registro), búsqueda global Ctrl+K sobre cotizaciones/clientes/proyectos/proveedores/WhatsApp, y botón de tema claro/oscuro en el panel | ✅ Probado (la búsqueda encontró y navegó a un registro real) |
| 2 | Menú lateral que respeta el tema claro/oscuro (estaba fijo en negro) y usa el logo configurable | ✅ Probado en ambos temas |
| 3 | Tablas nuevas en cotizaciones, proyectos y proveedores: búsqueda, filtros por estado, orden por columna al hacer clic, paginación, y adaptación a móvil | ✅ Probadas (filtro y orden verificados en vivo) |
| 4 | Kanban de cotizaciones arrastrable: soltar una tarjeta en otra columna cambia el estado al instante | ✅ Código verificado (el cambio de estado por la vía del kanban quedó confirmado contra la base de datos; el gesto de arrastre en sí no se pudo simular con el mouse sintético de la prueba — pruébalo tú con el mouse real) |
| 5 | Detalle de cotización en pestañas (Resumen / Propuestas / Contratos / Actividad) | ✅ Probado |
| 6 | Pestaña "Actividad": línea de tiempo del historial real (cotización recibida, propuestas, contratos, RFQs, órdenes) que el sistema venía registrando desde la Fase 2 y recién ahora se muestra | ✅ Probada con datos reales |
| 7 | Los 4 documentos PDF (solicitud, propuesta, contrato, orden de compra) ahora llevan el encabezado completo de la empresa (razón social, RUT, dirección, teléfono, email desde Ajustes → Empresa y sitio) + número de documento | ✅ Verificado campo por campo en un PDF real |


## Etapa D3 — Agenda de eventos + Google Calendar — ✅ COMPLETA (código)

| # | Entregado | Estado |
|---|-----------|--------|
| 1 | Tabla SQL `dias_bloqueados` + RLS para gestionar disponibilidad del equipo | ✅ Creada (script listo en `migrations.sql`) |
| 2 | Vista de Agenda en el panel (`/admin/agenda`) con selector de vistas: Mensual, Semanal y Lista Cronológica | ✅ Hecho |
| 3 | Visualización de eventos confirmados (proyectos) y tentativos (cotizaciones con fecha activa) | ✅ Hecho |
| 4 | Gestión interactiva de días bloqueados directamente desde el calendario (bloquear/desbloquear con motivo) | ✅ Hecho |
| 5 | Alertas por choque de fechas: aviso si se supera el tope de eventos configurado por día o si el día está bloqueado | ✅ Hecho |
| 6 | Sincronización automática de proyectos con Google Calendar (creación, edición y eliminación de eventos en tiempo real) | ✅ Hecho (utiliza `googleapis` de forma determinista y segura) |

**2026-07-08** — Se respaldó en GitHub el trabajo de la Etapa D3 que había quedado solo en el computador (Agenda + Google Calendar). De paso se corrigieron 2 errores reales que impedían compilar el proyecto (`pnpm build`): faltaba un import en el formulario de contacto (`excedeLimiteEnvios`) y el logo configurable de la empresa no estaba conectado a los 4 PDFs (contrato, cotización, propuesta, orden de compra) — ahora si subes un logo en Ajustes → Empresa y sitio, también aparece en esos documentos.

## Etapa D4 — Bodega (inventario mixto) — ✅ COMPLETA (código, probado en local)

**Diseño acordado el 2026-07-07:**

| # | Decisión | Detalle |
|---|----------|---------|
| 1 | Ubicaciones | Una sola bodega física en V1 |
| 2 | Sobre-reserva | Solo avisa, no bloquea (mismo criterio que la Agenda D3) |
| 3 | Retorno de ítems | Se registra condición (bueno/dañado/perdido); si hay daño o pérdida el stock disponible baja solo |
| 4 | Origen de la asignación | Se vincula desde la Ficha Técnica (OCI) ya existente — cada línea de `oci_items` puede apuntar a un ítem real de bodega en vez de solo texto libre |

**Modelo de datos (ya aplicado en Supabase producción):**
- `bodega_items` — catálogo: nombre, categoría, tipo (`activo` reutilizable / `consumible`), stock_total, stock_minimo (alerta), sku, foto, notas
- `bodega_movimientos` — bitácora inmutable de entradas/salidas/ajustes/daños/pérdidas, con usuario y proyecto asociado. Un trigger (`bodega_movimientos_aplicar_stock`) mantiene `stock_total` siempre sincronizado con la suma de movimientos — nunca se edita a mano, evitando que el número mostrado se desincronice del historial real
- `oci_items` (existente) — se agregaron `bodega_item_id` (nullable), `fecha_retiro`, `fecha_devolucion`, `estado_devolucion`

**Reglas:** stock disponible = total − reservado (ítems de la ficha técnica vinculados y aún no devueltos). Alerta de stock bajo cuando el disponible cae bajo `stock_minimo`. La sobre-reserva se avisa con un mensaje pero nunca bloquea el guardado.

**Pantallas construidas:**
- `/admin/bodega` — listado con búsqueda, filtros (stock bajo, tipo, inactivos) y alerta visual de stock bajo
- `/admin/bodega/nuevo` y `/admin/bodega/[id]` — alta y edición del ítem (con foto opcional), registrar movimientos (entrada/salida/ajuste/daño/pérdida) e historial completo
- Ficha Técnica del proyecto (`/admin/proyectos/[id]`) — cada línea se puede vincular a un ítem real de bodega con fechas de retiro/devolución, y registrar la condición al devolver (bueno/dañado/perdido)
- Permiso nuevo `bodega`: Administrador siempre, Producción gestiona (crear/editar/leer), Finanzas solo lectura — mismo criterio que se usó para proveedores en la Fase 4
- Se agregó también al menú lateral y a la búsqueda global (Ctrl+K)

**Se encontraron y corrigieron 3 hallazgos reales al probar esta etapa en el navegador:**
- La migración de la Etapa D3 (tabla `dias_bloqueados` de la Agenda) nunca se había aplicado en la base de datos real — quedó solo como script preparado. Ya aplicada.
- El formulario de contacto público tenía un import faltante que rompía la compilación (`pnpm build` fallaba) — no se habría podido desplegar a producción sin corregirlo.
- El logo configurable de la empresa (Ajustes → Empresa y sitio) no estaba conectado a los 4 documentos PDF (contrato, cotización, propuesta, orden de compra) — ya corregido.
- Al registrar una devolución dañada/perdida sin stock físico suficiente para dar de baja, el ítem de la ficha técnica quedaba marcado como "resuelto" aunque la baja de stock fallaba silenciosamente — un estado a medias. Se corrigió el orden de las operaciones para que, si la baja de stock falla, el ítem se quede como estaba y se muestre un error claro ("No hay stock suficiente para dar de baja esa cantidad").

**Probado de punta a punta en el navegador (local):** crear ítem con stock inicial, registrar una baja por daño, vincular un ítem de la ficha técnica de un proyecto real a un ítem de bodega (incluida la alerta de sobre-reserva), y registrar la devolución en buen estado y dañada (incluido el caso límite sin stock suficiente). Los datos de prueba ya se limpiaron de la base de datos real.

**Pendiente de tu parte:**
- Revisar `/admin/bodega` en producción una vez desplegado y crear tus primeros ítems reales (mobiliario, decoración, consumibles, etc.).
- Decidir si quieres agregar el permiso de bodega a algún otro rol además de Producción y Finanzas.

**2026-07-08** — Cerradas 2 acciones manuales que quedaban pendientes desde la Fase 1: se desactivó "Allow new users to sign up" en Supabase, y se subió el largo mínimo de contraseña a 8 con requisito de complejidad (en Authentication → Sign In/Providers → Email, no en Attack Protection como se había anotado antes).

## Etapa D5 — Portafolio multimedia + slider administrable — ✅ COMPLETA (código, probado en local)

**Decisión acordada el 2026-07-08:** el video del portafolio se maneja con link de YouTube/Vimeo (no subiendo el archivo), para no generar costos de almacenamiento en Supabase.

**Lo que se construyó:**
- Portafolio: cada elemento ahora puede ser imagen o video. Para video, sigues subiendo una foto de portada y pegas el link de YouTube o Vimeo — al hacer clic en la galería pública, se abre un reproductor embebido.
- Slider de inicio (nueva pantalla `Ajustes → Slider de inicio`): antes las 5 diapositivas grandes de la portada del sitio estaban fijas en el código; ahora se administran desde el panel (foto, título, texto en cursiva, descripción, si la imagen va a la izquierda o derecha, orden, y activar/desactivar). Si no configuras ninguna, el sitio sigue mostrando las 5 de siempre como respaldo — nunca se queda sin diapositivas.

**Se encontró y corrigió un hallazgo real al probar esta etapa:** `next.config.ts` nunca había autorizado el dominio de Supabase Storage para el componente de imágenes de Next.js (`next/image`). Esto significaba que apenas alguien subiera una foto real al Portafolio, a la Bodega, o al nuevo Slider, la imagen habría roto la página con un error en vez de mostrarse — nadie lo había notado porque el Portafolio está vacío desde que existe el sitio. Ya corregido.

**Probado de punta a punta en el navegador (local):** se creó una diapositiva de prueba directamente en la base de datos (la subida de archivo real no se pudo simular con la herramienta de automatización del navegador, pero usa el mismo código ya probado del Portafolio) y se confirmó que aparece correctamente tanto en el panel como reemplazando las diapositivas de respaldo en la portada real del sitio. El dato de prueba ya se limpió.

**Pendiente de tu parte:**
- Subir tus primeras fotos/videos reales al Portafolio (hoy está vacío) y armar el Slider de inicio con tus propias fotos si quieres reemplazar las 5 genéricas actuales.

## Etapa D6 — Personal freelance — ✅ COMPLETA (código, probado en local)

**Decisión acordada el 2026-07-08:** versión completa — directorio de freelancers + documentos + seguimiento de pago (no solo el directorio simple).

**Lo que se construyó:**
- Nueva pantalla **Personal freelance** (menú principal, no bajo Ajustes): catálogo de garzones, DJs, fotógrafos, decoradores, seguridad, animadores, etc. — nombre, RUT, especialidad, contacto, tarifa de referencia, portfolio/Instagram, y datos bancarios para pago.
- Documentos privados por freelancer (contrato de prestación de servicios, certificado de antecedentes), con el mismo criterio de la Fase 4: bucket privado, nunca un link público guardado, badge de vigente/por vencer/vencido.
- Nueva sección **"Equipo del evento"** en el detalle de cada proyecto: asignar un freelancer con su rol específico en ese evento y la tarifa acordada, marcar pagado/pendiente con un clic, y quitarlo si corresponde.
- Aviso (no bloqueante, mismo criterio que Agenda y Bodega) si el freelancer ya está asignado a otro evento la misma fecha.
- Permiso nuevo `personal`: Administrador siempre, Producción gestiona (son quienes los contratan), Finanzas solo lectura (seguimiento de pagos). Agregado también al menú y a la búsqueda global.

**Se encontraron y corrigieron 3 hallazgos reales al probar esta etapa (mismo tipo de bug que ya se había cerrado en la Fase 4, pero reaparecido):**
- El selector de freelancer en "Equipo del evento" mostraba el identificador interno en vez del nombre. Corregido.
- Dos selectores más antiguos que nadie había notado porque el valor coincidía por casualidad con texto parecido al esperado: el selector "Ítem de bodega" al vincular la Ficha Técnica (Etapa D4), y el selector de condición al registrar una devolución (Etapa D4) — ambos mostraban el valor interno en vez de la etiqueta.
- Dos selectores de **Estado** que ya existían desde las primeras fases — en Cotizaciones y en Proyectos — mostraban "planificacion" en vez de "Planificación", sin tilde ni mayúscula. Los 5 quedaron corregidos.

**Probado de punta a punta en el navegador (local):** se creó un freelancer de prueba (DJ), se le agregó tarifa de referencia, se asignó a un proyecto real con rol y tarifa acordada, y se marcó como pagado — todo funcionando y mostrando los nombres correctamente. El dato de prueba ya se limpió de la base de datos real.

**Pendiente de tu parte:**
- Cargar a tu equipo de freelancers reales (hoy está vacío).

## Etapa D8 — Roles y permisos granulares + gestión completa de cotizaciones — ✅ COMPLETA (D8a y D8b)

**Origen:** hoy los roles (Administrador, Ventas, Producción, Finanzas) y sus permisos solo se pueden crear o editar por SQL directo — no existe ninguna pantalla para que el administrador lo haga solo. Tampoco existe forma de editar una cotización completa, eliminarla, o crearla manualmente desde el panel. Diseño cerrado con `/grill-me` antes de poner esto en cola, para no construir algo a medias.

**Decisiones acordadas (no volver a preguntar):**

| # | Decisión | Detalle |
|---|----------|---------|
| 1 | Permisos por **rol**, no por persona individual | Se mantiene el modelo actual (varias personas comparten un rol). Se descartó permisos únicos por persona (como en la imagen de referencia que trajo el cliente) por la misma razón que se descartó en la Fase 1: en un equipo chico nadie mantiene bien esas excepciones caso a caso. |
| 2 | Granularidad **"Nivel A"**: por módulo/función, no campo por campo | La matriz sigue siendo rol × módulo × acción (ver/crear/editar/eliminar), pero un módulo se puede dividir en sub-secciones cuando haga falta más precisión (ej. "Cotizaciones — gestión" vs "Cotizaciones — datos del evento" como dos filas separadas). Se descartó permiso campo-por-campo (ej. "puede editar el teléfono pero no la fecha") — el cliente no tenía un caso real que lo necesitara, y el costo de mantenimiento es mucho mayor (cada campo nuevo de cualquier formulario a futuro necesitaría su propio permiso). Ojo: la imagen de referencia que trajo el cliente, revisada de nuevo, es en realidad Nivel A (permisos por función completa como "E alta", "E modif", "Correo"), no campo por campo. |
| 3 | Los **módulos los sigue creando el desarrollador**, no el admin | El admin decide qué rol ve qué módulos/funciones **ya existentes**. No puede inventar un módulo nuevo desde esa pantalla — eso sigue siendo trabajo de desarrollo. |
| 4 | Rol **Administrador** protegido | No se puede editar ni eliminar desde la pantalla nueva (se ve, de solo lectura, con todo activado) — evita quedarse sin nadie con acceso total por un error de configuración. |
| 5 | No se puede eliminar un rol con usuarios asignados | El sistema avisa y bloquea el borrado hasta reasignar a esas personas a otro rol — se descartó la reasignación automática por ser más riesgosa (le cambia permisos a alguien sin que quede claro qué pasó). |
| 6 | Editar cotización completa: todo menos el consentimiento legal | Todos los campos del evento (nombre, fecha, lugar, teléfono, invitados, servicios, etc.) quedan editables para quien tenga el permiso. El campo `consentimiento_aceptado` (evidencia legal Ley 21.719 de que el cliente aceptó) **nunca** es editable — perdería su valor como prueba. |
| 7 | Eliminar cotización: solo si nunca avanzó | Se puede eliminar de verdad únicamente si sigue en estado "nueva" y no tiene propuesta, contrato ni proyecto asociado. Si ya avanzó, no se deja eliminar — se marca como "perdida" en su lugar, para no romper el rastro de algo con valor legal o comercial encadenado. |
| 8 | Crear cotización manualmente (ej. cliente llamó por teléfono): sin fingir consentimiento web | Queda marcada como creada internamente, sin el consentimiento web que solo existe cuando el cliente mismo llena el formulario público. El consentimiento real se resuelve más adelante, idealmente al firmar el contrato (que ya tiene su propio flujo de firma electrónica) — no se inventa un mecanismo de consentimiento nuevo para este caso. |
| 9 | Auditoría de cambios de permisos | Cada cambio a un rol (crear, modificar permisos, eliminar) queda registrado en la tabla `actividades` ya existente — quién lo hizo y cuándo, mismo mecanismo que ya usa el resto del CRM. |

**Pantalla nueva prevista:** Ajustes → "Roles y permisos" — lista de roles + botón "Crear rol", y al entrar a un rol, una matriz de todos los módulos/sub-secciones con interruptores Ver/Crear/Editar/Eliminar.

### D8a — Roles y permisos (pantalla de administración) — ✅ COMPLETA (2026-07-08)

Se construyó la pantalla nueva en Ajustes → "Roles y permisos": tabla de roles con cantidad de usuarios asignados, crear rol, editar nombre/descripción, eliminar (bloqueado si tiene usuarios asignados o si es el rol Administrador), y una matriz de permisos por rol (módulo × Ver/Crear/Editar/Eliminar) agrupada visualmente por área. El rol Administrador se muestra de solo lectura, sin opción de editar ni eliminar.

Un hallazgo real de seguridad se encontró y se corrigió durante el diseño técnico (revisado con el agente de arquitectura antes de construir, como pedía este mismo documento): la base de datos ya tenía reglas de seguridad (RLS) en las tablas de roles y permisos, pero eran más permisivas de lo acordado — cualquier rol con el permiso "usuarios: editar" podía escribir directamente ahí, saltándose la pantalla nueva y potencialmente auto-otorgarse más acceso. Se corrigió para que solo el rol Administrador pueda modificar roles y permisos, tanto desde la pantalla como directamente contra la base de datos.

Todo cambio de rol o de permisos queda registrado en el historial de actividades (quién y cuándo), como pedía la decisión #9.

**Probado de punta a punta en el navegador (local):** se creó un rol de prueba, se le activaron y desactivaron permisos (confirmado en la base de datos que coincidía exactamente), se verificó que el rol Administrador aparece protegido, y se eliminó el rol de prueba — todo funcionando. El dato de prueba ya se limpió de la base de datos real.

### D8b — Cotizaciones: editar completo, eliminar, crear manual — ✅ COMPLETA (2026-07-10)

Diseñado primero con el agente de arquitectura (Software Architect), como pedía este documento, antes de tocar código. Se construyó: (1) edición completa de una solicitud (todos los campos del evento, nunca el consentimiento legal) desde un diálogo dedicado; (2) eliminación real solo si la solicitud nunca avanzó (sigue "nueva" y sin cotización/contrato asociado) — si ya avanzó, el botón de eliminar desaparece y se sugiere marcarla "Perdida" en su lugar; las que llegaron por el formulario web además exigen motivo "spam" explícito, por el consentimiento legal registrado; (3) botón "Nueva solicitud manual" para cuando el cliente llama por teléfono — crea la solicitud sin fingir un consentimiento web que nunca ocurrió. Todo cambio (creación manual, edición, eliminación) queda en el historial de Actividad de cada solicitud, igual que el resto del CRM.

**Bug real encontrado y corregido antes de terminar:** la base de datos tenía una regla que solo permitía ciertos valores para el origen de una solicitud (`web_cotizador`, `contacto`, `whatsapp`, `manual`) — el código nuevo usaba por error un valor no permitido (`manual_admin`) en vez del que ya existía (`manual`), así que crear una solicitud manual fallaba siempre con error del servidor. Se corrigió para usar el valor correcto ya contemplado en la base de datos.

**Probado de punta a punta en el navegador (local):** crear una solicitud manual completa (con la cascada Región→Provincia→Comuna, formato de teléfono chileno automático, servicios múltiples) → editarla → cambiar su estado a "En revisión" y confirmar que el botón de eliminar desaparece con el aviso correcto → marcarla "Perdida" → crear una segunda solicitud manual y eliminarla de verdad → confirmado en la base de datos que cada paso quedó en el historial de actividad con los datos correctos, y que la eliminación real borró la fila. Se verificó también que solo el rol Ventas (además de Administrador) tiene permisos sobre solicitudes — cualquier otro rol queda bloqueado por el mismo mecanismo de permisos de D8a. Los datos de prueba ya se limpiaron de la base de datos real.

---

## Bitácora — ajustes post-Fase 1

- **2026-07-04** — Se agregó "Continuar con Google" en `/admin/login`, como alternativa al login por usuario/contraseña (no lo reemplaza). Solo entra si el correo de Google ya tiene una cuenta activa creada por el administrador en "Usuarios y permisos" — nadie se autocrea cuenta, ni siquiera con correo @moirasproducciones.cl. **Pendiente de tu parte:** configurar el proveedor de Google en Google Cloud Console y en el dashboard de Supabase (ver instrucciones que te dio Claude en el chat) — sin eso el botón no funcionará todavía.
- **2026-07-04** — Se conectó el proyecto a GitHub como respaldo del código (repo privado `wuikols/moiras-producciones`). Se instaló GitHub CLI, se autenticó la cuenta del cliente y se subió el primer commit; se revisó antes que no se subiera ningún archivo con contraseñas o llaves (`.env.local` sigue fuera del repo, como corresponde). También se estandarizó la contraseña del usuario `admin` a una definida por el cliente — como local y producción usan la misma base de datos de Supabase, el cambio aplica a ambos entornos por igual. Quedó marcada como contraseña "fija" (no forzará cambiarla al iniciar sesión).
- **2026-07-04** — Se retomó el trabajo tras un reinicio del computador. Lo que quedó a medias era la gestión avanzada de usuarios (crear, editar, resetear contraseña, activar/desactivar, eliminar) — el código y la migración en la base de datos ya estaban aplicados. Se cerraron dos pendientes: (1) se quitó un log de depuración temporal que había quedado en el login; (2) se conectó la marca "debe cambiar contraseña" con el panel — ahora, si el administrador crea un usuario o resetea su clave con una contraseña automática, esa persona queda obligada a definir una contraseña nueva antes de poder usar el resto del CRM. También se corrigió el enlace de "¿Olvidaste tu contraseña?" para que la pantalla de nueva contraseña cargue correctamente (antes redirigía al login antes de poder leer el enlace de recuperación).
- **2026-07-03** — El menú lateral ahora se filtra según el rol de cada usuario: "Cotizaciones" y "Mensajes" solo aparecen si el rol tiene permiso de lectura sobre "leads". "Portafolio" y "Usuarios" se movieron a un submenú **Ajustes** (ícono de tuerca) visible únicamente para Administrador.
- **2026-07-03** — Asignación manual: cada cotización y cada mensaje de contacto ahora tiene un selector "Asignado a" con la lista de usuarios activos. Por defecto "Sin asignar" — el admin o quien tenga permiso decide a quién se lo pasa. No hay reparto automático (round-robin) todavía; se puede agregar después si hace falta.
- **2026-07-03** — Deploy a producción de todo lo anterior (login por usuario, gestión de usuarios, mensajes de contacto, asignación manual, menú Ajustes). Ya está en www.moirasproducciones.cl.
- **2026-07-04** — Se completó la configuración pendiente de "Continuar con Google": se creó el proyecto y las credenciales OAuth en Google Cloud Console, se activó el proveedor en Supabase, y se corrigió la URL de sitio de Supabase (apuntaba a `localhost` en vez del dominio real, por lo que el login habría fallado en producción). Probado de punta a punta con la cuenta `admin@moirasproducciones.cl` — funciona.
- **2026-07-04** — Ajustes en el sitio público y anti-spam: (1) cada imagen del carrusel de inicio ahora tiene su propio texto relacionado al evento que muestra, en vez del texto genérico repetido; (2) el formulario de contacto valida el teléfono con el mismo formato chileno que el cotizador (`+56 9 1234 5678`); (3) se agregó protección anti-spam a ambos formularios: campo trampa invisible (honeypot), límite de envíos por IP, y captcha de Cloudflare Turnstile (se creó cuenta y widget en Cloudflare, sin costo). De paso se detectó que el dominio `moirasproducciones.cl` nunca se había agregado en Resend — el correo de confirmación al cliente probablemente no estaba llegando desde que existe el cotizador. Se agregó el dominio y quedó verificándose solo (vía integración Resend↔Vercel); debería completarse en minutos u horas sin que tengas que hacer nada.
- **2026-07-04** — Sidebar del panel admin ahora es responsivo: en escritorio se puede contraer a solo íconos (con un botón junto al logo, se recuerda la preferencia), y en móvil/tablet se abre como panel deslizable con el botón de menú (☰) que aparece en el header. También se revisó seguridad de punta a punta: se agregaron cabeceras HTTP de seguridad (CSP, X-Frame-Options, HSTS, etc.), se confirmó que todas las rutas `/api/admin/*` verifican permisos en el servidor de forma independiente del middleware, y se cerraron 2 huecos reales encontrados en Supabase: políticas que permitían insertar filas en `cotizaciones`/`consentimientos` sin restricción directamente contra la API de Supabase (bypasseando el anti-spam), y una política que permitía listar todos los archivos del bucket de imágenes públicas. **Pendiente de tu parte (opcional, sin costo):** en Supabase → Authentication → Attack Protection, subir el largo mínimo de contraseña a 8 y activar un requisito de complejidad — no lo cambié yo porque afecta a todos los usuarios del panel y prefiero que lo decidas tú. La protección contra contraseñas filtradas (HaveIBeenPwned) requiere plan Pro de pago, así que quedó pendiente de tu decisión.
- **2026-07-04** — **Bug crítico corregido:** el formulario de contacto (y posiblemente cotizaciones, en algunos casos entre el 1 y 2 de julio) fallaba en guardarse cuando quien lo enviaba tenía, en el mismo navegador, una sesión de administrador abierta al mismo tiempo — el "cliente admin" del servidor terminaba usando los permisos de esa persona en vez de los permisos totales que debía tener siempre, y la base de datos rechazaba el guardado por seguridad. Se corrigió para que el cliente admin nunca dependa de la sesión de quien hace la solicitud. Probado de punta a punta en producción tras el arreglo — el mensaje quedó guardado correctamente.
- **2026-07-04** — Notificaciones en tiempo real en el panel admin: cuando llega una cotización o un mensaje de contacto nuevo, a cualquiera con permiso de ver leads que tenga el panel abierto le aparece una notificación tipo WhatsApp Web (con botón "Ver" directo al registro) y la lista se actualiza sola, sin recargar la página. Técnicamente corregimos la política de seguridad del sitio (CSP) para permitir la conexión en tiempo real, y usamos el mecanismo de "Broadcast" de Supabase en vez de "Postgres Changes" (que en las pruebas no entregaba los eventos de forma confiable).
- **2026-07-04** — Contador de visitantes en el Dashboard del admin: muestra cuántas personas están navegando el sitio ahora mismo (en vivo), cuántas visitaron hoy, y qué porcentaje de esas visitas terminó en una cotización o mensaje ("conversión hoy"). Se guarda solo un identificador aleatorio por sesión de navegador, sin IP ni ningún otro dato personal — pensado para cumplir con la ley de protección de datos sin complicaciones. El contador no es visible en el sitio público, solo en el panel admin.
- **2026-07-04** — Auditoría de SEO y primeras correcciones: (1) se corrigió que el mapa del sitio (`sitemap.xml`) y `robots.txt` apuntaban al dominio temporal de pruebas en Vercel en vez de `www.moirasproducciones.cl` — una variable de entorno mal configurada que podía confundir a Google sobre cuál es el sitio "oficial"; (2) se agregaron datos estructurados (Schema.org) para que Google entienda que el sitio es una empresa de organización de eventos, con contacto y redes sociales; (3) se agregó una imagen para cuando el sitio se comparte en WhatsApp/redes; (4) las preguntas frecuentes de las 10 páginas de servicio, que antes eran idénticas copiadas y pegadas (Google penaliza el contenido duplicado), ahora son específicas a cada servicio. **Pendiente para más adelante:** un blog con contenido que la gente busca antes de decidir contratar (ej. "cuánto cuesta un matrimonio en Chile"), páginas por región además de Santiago, y verificar la ficha de Google Business Profile.
- **2026-07-08** — Etapa D8a completa: pantalla nueva "Roles y permisos" en Ajustes (crear/editar/eliminar roles, matriz de permisos por módulo). Se corrigió un hallazgo real de seguridad encontrado durante el diseño técnico: las reglas de la base de datos para las tablas de roles y permisos eran más permisivas de lo acordado, y se endurecieron para que solo el rol Administrador pueda modificarlas. Probado de punta a punta en el navegador con datos de prueba, ya limpiados. Queda en cola la Etapa D8b (edición completa, eliminación y creación manual de cotizaciones), documentada arriba con el detalle de qué falta.
- **2026-07-09** — Rediseño visual de los 4 documentos PDF (Cotización, Propuesta, Orden de Compra, Contrato): cabecera y pie ahora comparten un mismo componente (antes cada uno tenía su propio diseño duplicado), con el logo real de la empresa, un folio legible tipo AAAAMM+correlativo, desglose de IVA (Subtotal neto + IVA 19% + Total), y un bloque de aceptación con firma para el cliente. Se encontraron y corrigieron dos bugs reales al revisar el resultado con datos reales: (1) una filtración de privacidad — cuando una cotización tenía una nota interna del equipo, esa nota se mostraba tal cual en el documento que recibe el cliente, en vez de los términos y condiciones estándar; (2) un bug de la fuente de letra que se cargaba desde un proveedor externo (CDN) — ciertas combinaciones de letras como "fi" perdían la "i" al imprimirse (ej. "confidencial" salía "confdencial"). Se reemplazó por una fuente empaquetada directamente en el proyecto, sin depender de internet para generar los documentos.
- **2026-07-09** — Sesión larga con renombre de conceptos y varias funciones nuevas. **Todo esto ya quedó desplegado en producción** (commit `11cf4e4`, subido manualmente a Vercel porque el disparador automático desde GitHub falló ese día — quedó confirmado que www.moirasproducciones.cl sirve esta versión):
  - Se renombró "Propuesta" → **"Cotización"** y "Cotización" → **"Solicitud"** en todo el sitio (panel, PDFs, correos, páginas públicas), porque el nombre no calzaba con cómo el cliente piensa el proceso: la Solicitud es lo que el visitante pide desde la web (sin precios), la Cotización es el presupuesto con precios que arma el vendedor.
  - Cotización PDF ahora incluye timbre digital y bloque de aprobación del cliente (correo, hora, ID), igual que el Contrato.
  - Se agregó el módulo **Clientes** (menú lateral nuevo) para guardar RUT, razón social y dirección de cada empresa/cliente que cotiza, y que esos datos se precarguen solos al momento de firmar el Contrato si ya es cliente conocido.
  - Se corrigió el tamaño del logo en los correos (se había pasado de chico a grande en un ajuste anterior; quedó en un tamaño intermedio, ya revisado con una captura de Gmail real).

### Etapa pendiente de subir a producción (todo lo de abajo está en el computador, con cambios guardados en disco, pero **no subido a GitHub ni a Vercel todavía**)

Esta etapa se cortó a mitad de camino porque el computador se quedó sin memoria al intentar compilar (`pnpm build` → error "JavaScript heap out of memory"). Se comprobó que el código en sí está bien — no es un bug: `tsc --noEmit` y `pnpm lint` pasan limpio, el problema es que el computador tenía muy poca memoria libre en ese momento (menos de 3.5 GB). Por eso se pidió reiniciar el computador — con eso debería liberarse la memoria y el build debería funcionar sin tocar nada más.

**Lo que ya se hizo en esta etapa (guardado en disco, pendiente solo de compilar + subir):**
1. El administrador ahora puede **eliminar solicitudes falsas o spam** (antes no existía esa opción) — con las protecciones necesarias para no borrar algo que ya tiene una cotización o contrato asociado.
2. **Formato automático en formularios de Clientes y Usuarios:** todo texto se escribe en mayúsculas, el celular/teléfono se autoformatea al estilo chileno (+56 9 xxxx xxxx o +56 xx xxxx xxxx), y la dirección ahora se elige en cascada **Región → Provincia → Comuna** con las 16 regiones, 56 provincias y 346 comunas reales de Chile (con los nombres de región exactos que pediste, sin el prefijo "Región de/del").
3. Se agregó el **RUT del usuario del panel** (antes no existía ese campo) y se quitó el campo "WhatsApp" del formulario de editar usuario, por pedido tuyo.
4. **Aviso al cliente cuando escribe por el formulario de contacto:** ahora, además del aviso interno al equipo, el cliente recibe un correo de confirmación con un número de ticket (ej. `#202607089`), avisando que su mensaje fue recibido y que le responderán pronto.
5. **Globo de notificación en el menú lateral:** Solicitudes, Mensajes y WhatsApp ahora muestran un número (o un puntito si el menú está contraído) cuando hay algo nuevo sin revisar — igual que WhatsApp Web. Ya se probó visualmente y funciona.
6. Un bug bastante difícil de encontrar: el selector de Región/Provincia/Comuna, al usarse dentro de una ventana emergente (como "Editar cliente" o "Editar usuario"), a veces cerraba toda la ventana por accidente al elegir una opción. Se investigó a fondo y se solucionó de raíz cambiando ese selector en particular a un tipo de menú más simple y confiable (uno nativo del navegador, en vez del componente de diseño habitual) — quedó probado y ya no se cierra la ventana.
7. Ya se aplicaron a la base de datos real (Supabase) las 3 columnas nuevas que necesitaba todo esto — **esto no depende del reinicio ni del build, ya está hecho:** RUT y Comuna en la tabla de usuarios del panel, y una marca de "leído/no leído" en las conversaciones de WhatsApp.

**Pasos exactos para retomar después de reiniciar el computador** (pídele a Claude que lea este archivo y siga desde acá):
1. Reintentar `pnpm build` — si ya no da el error de memoria, seguir al paso 2. Si vuelve a fallar por memoria, cerrar programas pesados (navegador con muchas pestañas, etc.) antes de reintentar.
2. Confirmar `pnpm lint` sin errores nuevos (el estándar del proyecto son 28 avisos ya existentes, de antes de esta sesión — no deberían aumentar).
3. Hacer commit de todos los cambios (se puede confirmar con `git status` — hay 20 archivos modificados y 2 nuevos: `src/config/chile-divisiones.ts` y `src/components/admin/SelectorUbicacionChile.tsx`).
4. Preguntarte a ti antes de subir a GitHub y desplegar a producción (como siempre).
5. Revisar que no haya quedado ningún archivo de prueba (PDFs de prueba, etc.) sin borrar en el Escritorio o Descargas.

**Nota aparte, sin relación con lo anterior:** quedó a medio resolver contigo, vía `/grill-me`, una confusión sobre cuál PDF debería descargarse desde cada pestaña de la página de una Solicitud (el de "Solicitud", con los servicios que el cliente marcó en la web sin precios, vs. el de "Cotización", con precios armados por el vendedor). Cuando retomemos, hay que terminar esa conversación antes de mover nada del diseño de esa pantalla.

## Bitácora

- **2026-07-03** — Plan de arquitectura completo generado (agente Fable) y aprobado. Las 6 decisiones abiertas fueron confirmadas por el cliente. Arrancó implementación de Fase 1.
- **2026-07-09** — Contrato de servicios reescrito completo (11 cláusulas: objeto/rider técnico, precio y pago, obligaciones del cliente, subcontratación y exención laboral, cancelación escalonada + renuncia a retracto SERNAC, fuerza mayor, responsabilidad técnica y daños al equipo, propiedad intelectual, protección de datos/RSVP, firma electrónica, jurisdicción), adaptado al marco legal chileno que trajo el cliente. Implementado en producción en los dos lugares que generan el contrato — `src/lib/contratos/plantilla.ts` (HTML que se firma y de donde sale el hash) y `src/components/admin/ContratoPDF.tsx` (PDF descargable) — por decisión explícita del cliente, **sin esperar la revisión del abogado**; el texto ya se le envió para revisión y los ajustes que pida se aplicarán después. No se incluyó cláusula de Seguro de Responsabilidad Civil porque hoy no existe póliza vigente. Sigue pendiente cargar el representante legal de la Productora y su domicilio comercial real en Ajustes → Empresa y sitio — mientras tanto el contrato cae a texto genérico en vez de dejar esos campos vacíos.
  - **Bug corregido de paso:** el formulario de firma ya pedía dirección, teléfono y representante legal del cliente hace tiempo, pero ese dato nunca llegaba al texto del contrato (solo se usaban nombre y RUT). Además, el intento de guardarlo en la base de datos escribía en una columna que no existe (`nombre_completo` en vez de `nombre`), así que ni siquiera el nombre corregido se guardaba — fallaba en silencio porque el error de esa consulta no se revisaba. Se agregó la columna `representante` a `clientes` (migración aplicada) y se corrigió todo el flujo.
- **2026-07-09** — **Bug corregido:** al crear un usuario nuevo en Ajustes → Usuarios, no aparecía en la tabla de abajo hasta recargar la página completa (aunque sí se había creado bien — se confirmó en la base de datos). Mismo patrón ya visto antes en Mensajes y en el panel de Cotización: el estado local de la lista se inicializaba una sola vez desde el servidor y `router.refresh()` no lo resincronizaba. Corregido con el mismo `useEffect` que ya se usa en esos otros dos paneles.
- **2026-07-09** — Verificado que `PRODUCTORA_RAZON_SOCIAL` y `PRODUCTORA_RUT` ya estaban configuradas desde el 4 de julio: como variables de entorno en Vercel y también en Ajustes → Empresa y sitio (razón social `Mayar Solutions SpA`, RUT `77.796.206-K`), que es la fuente prioritaria (`getDatosEmpresa()` lee la DB primero, con las env vars como respaldo). Generar contratos en producción no está bloqueado por esto.
- **2026-07-03** — Migración fundacional aplicada en Supabase (proyecto `moiras-producciones`, id `vqozaegsmtzxlfgwbpmb`): tablas `usuarios_crm`, `roles`, `rol_permisos`, `clientes`, `actividades`, `consentimientos`, función `has_permission()`, y políticas RLS reemplazando el modelo de "un solo rol admin" en `cotizaciones` y `portafolio`. Se crearon 4 roles base (Administrador, Ventas, Producción, Finanzas) y se vinculó la cuenta existente `admin@moirasproducciones.cl` con username **`admin`** y rol Administrador. Revisión de seguridad (advisors) sin hallazgos reales pendientes.
- **2026-07-10** — Revisión completa de los 4 documentos PDF (Solicitud, Cotización, Contrato, Orden de Compra), uno por uno: se quitaron precios y firma/términos de la Solicitud (es un documento solo interno, antes mostraba precio $0 y espacio de firma sin sentido); se agregó horario del evento (hora de inicio/término) al sitio público y a la Solicitud, para poder cobrar extra si el evento se extiende; se cambió el texto de "respondemos en 24 horas" a "48 horas hábiles" en todo el sitio; se agregó soporte para una o más cuentas bancarias de la empresa (antes solo una), con desplegable de todos los bancos y tipos de cuenta de Chile, y esos datos ahora aparecen en el Contrato para que el cliente sepa dónde transferir. Se corrigieron además varios bugs reales encontrados al revisar los PDFs ya renderizados (no solo leyendo el código): filas de tablas que se partían a la mitad entre una página y otra, un sello de "documento válido" que aparecía igual en cotizaciones rechazadas o vencidas, y fechas de evento que podían mostrarse un día antes por una conversión de zona horaria. **Bug crítico en producción, corregido el mismo día:** después de estos cambios, descargar cualquier PDF daba error del servidor (reportado por el cliente con una captura) — la causa era que las fuentes de letra no viajaban al servidor de Vercel; se corrigió la configuración de despliegue para que sí viajen, y se confirmó en producción que ya descarga bien. También se cambió el comportamiento de los 4 botones de PDF del panel para que abran el archivo en una pestaña nueva en vez de forzar la descarga.
- **2026-07-10** — Auditoría y estandarización de los 4 patrones de validación (RUT, teléfono, email, dirección en cascada Región→Provincia→Comuna) en todos los formularios del panel que le faltaban: Proveedores, Personal freelance, Clientes, Usuarios y Empresa y sitio. Se corrigieron de paso dos ajustes visuales pedidos: el campo Dirección de la empresa quedó al lado de Email de contacto, y los desplegables de Banco/Tipo de cuenta ahora ocupan todo el ancho disponible (antes quedaban angostos).
- **2026-07-10** — Etapa D8b completa (ver detalle arriba en la sección Etapa D8): edición completa, eliminación con reglas de negocio, y creación manual de solicitudes.
- **2026-07-11** — Borrado forzado (solo Administrador) de Clientes, Solicitudes y Contratos (ver detalle arriba).
- **2026-07-12** — Ficha Técnica Fase B: editor visual del plano del evento + panel LED + fotos del lugar; config dinámica de "Empresa y sitio" ya llega a todo el sitio; fix de RUT/Comuna en edición de usuario (ver detalle arriba).
- **2026-07-12** — **Sincronización en tiempo real entre usuarios del CRM:** cambios en Clientes, Solicitudes, Cotizaciones, Contratos, Actividad, Mensajes de contacto, Proyectos, Fichas técnicas, OCI, Órdenes de compra y RFQs ahora se reflejan solos para cualquier usuario conectado viendo esa pantalla, sin recargar a mano — vía Supabase Realtime. Se habilitaron esas 11 tablas en la publicación `supabase_realtime` (ninguna la tenía antes) y se agregó `RealtimeRefresher.tsx`, montado una sola vez en el layout protegido del admin (cubre todo el panel sin cablear pantalla por pantalla), con debounce de 400ms para no refrescar de más si llegan varios cambios seguidos. RLS sigue aplicando igual que siempre — un usuario solo recibe eventos de filas que ya podría leer. Probado y desplegado en producción (commit `8fd7711`): datos de prueba insertados/editados/borrados en Supabase se reflejaron solos en el panel abierto en el navegador, sin recargar; limpieza de datos de prueba confirmada.
- **2026-07-12** — Verificación end-to-end de gestión de usuarios (crear/editar/eliminar) en producción, con datos reales limpiados después: confirma que RUT, comuna y el resto de los campos persisten correctamente y que el fix de la Fase B (arriba) quedó bien aplicado.
- **2026-07-23** — Plantillas de WhatsApp movidas a Configuración, restringidas a Administrador de verdad (antes cualquiera con la URL entraba); bug real corregido de paso (faltaba campo idioma, la plantilla se habría guardado con el idioma equivocado). Ver detalle arriba.
- **2026-07-23** — Limpieza completa de lint (26 errores, 9 warnings → 0), sin cambios visibles para el usuario. Ver detalle arriba.
- **2026-07-23** — Categorización de Proveedores por tipo (10 categorías), ficha técnica de Locales, datos bancarios restringidos por permiso, teléfonos múltiples y sitio web — diseñado vía `/grill-me`, migración aplicada en producción, 2 bugs visuales encontrados y corregidos en el navegador (dropdown de Tipo, filtro de Tipo). Ver detalle arriba — quedan 3 pendientes de tu parte (probar Ficha técnica de Locales, confirmar restricción bancaria con usuarios reales, categorizar proveedores existentes).
