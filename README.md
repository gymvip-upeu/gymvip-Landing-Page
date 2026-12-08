# GYM VIP — Plataforma pública y distribución Android

Este repositorio contiene la web pública de GYM VIP, una plataforma SaaS multiempresa para gestionar y dar seguimiento a gimnasios. Presenta el portal administrativo, la app Android para socios, la solicitud de afiliación de empresas y el directorio de perfiles publicados. La documentación canónica del ecosistema se mantiene en `../documentos/`.

## Rutas y fuentes de verdad

- `/`: propuesta de la plataforma, módulos, recorridos para empresas y socios, directorio y enlace a la app.
- `/unete`: afiliación y seguimiento. El RUC válido de once dígitos dispara la consulta fiscal y completa los datos disponibles. Los selectores dependientes de UBIGEO usan un catálogo reproducible del INEI de 1.890 distritos. Un fallo de consulta permite enviar datos declarados para revisión. Los códigos STARTER, PRO y ENTERPRISE no muestran tarifas en esta vista.
- `/activar-empresa`: entrada canónica para invitaciones nuevas y anteriores. Permite crear una contraseña y aceptar los documentos legales vigentes cuando el expediente lo requiere. El fragmento de invitación se retira de la dirección al cargar la vista.
- `/pagos/retorno`: orienta al usuario para volver a la app. El servidor confirma el pago y el estado del pedido.
- `/gimnasios` y `/gimnasios/ficha?gym=...`: información publicada por cada gimnasio.
- `/descargar`: archivo Android habilitado únicamente si coincide con el tamaño y SHA-256 de `src/core/models/ReleaseInfo.ts`.
- `/contacto`: orientación a afiliación, directorio y gestión de cuenta.
- Las rutas existentes de privacidad, términos, aviso legal, eliminación de cuenta, atribuciones y licencias se conservan.

La consulta RUC usa exclusivamente la API pública del backend. Solo completa razón social y dirección cuando están disponibles y el usuario no las ha editado; cambiar de RUC invalida la respuesta pendiente y evita reutilizar el autocompletado anterior. Encontrar el RUC no acredita la representación del contacto. La aprobación, la autorización del administrador y la activación de su cuenta pertenecen al backend y al portal administrativo.

## Arquitectura actual

Las páginas públicas muestran las opciones de almacenamiento en una franja inferior durante la primera visita. El visitante puede seguir navegando, aceptar, rechazar o abrir la configuración detallada. La decisión se guarda por versión en el navegador. El permiso de notificaciones se solicita por separado desde la configuración.

| Ubicación | Responsabilidad |
| --- | --- |
| `src/pages/`, `src/layouts/` y `src/components/` | Rutas Astro, composición visual e interacción de formularios y directorio. |
| `src/core/models/` | Contratos, validaciones de solicitud, catálogo UBIGEO y metadatos del APK. |
| `src/core/usecases/` | Obtención del release, solicitud de eliminación y coordinación del autocompletado RUC. |
| `src/core/ports/` y `src/core/adapters/` | Contratos de repositorio y acceso HTTP/GitHub; los adaptadores de afiliación y activación consumen rutas `/api/v1/public`. |
| `src/config/publicUrls.mjs` | Orígenes públicos, normalización de URL y resolución del portal administrativo. |
| `src/styles/global.css` | Tokens y estilos compartidos Dark & Gold. |

Astro genera una salida estática (`output: static`); la interacción del navegador consulta las APIs públicas. La configuración del sitio y la URL de backend embebida en una APK instalada son fuentes distintas: cambiar una variable del portal no modifica esa aplicación.

## Reglas editoriales permanentes

GYM VIP es la plataforma tecnológica; un gimnasio publicado es una empresa del directorio, no la identidad de toda la plataforma. La portada no atribuye a GYM VIP sus sedes, precios, horarios ni canales de contacto. No publicar cifras de clientes o socios, testimonios, promociones, tarifas, tiempos de acceso ni resultados automáticos sin una fuente verificable y vigente.

Los conteos de portada se calculan en el navegador a partir de `GET /api/v1/public/gyms`, sin credenciales: perfiles únicos y sedes únicas publicadas. No representan clientes privados, suscripciones ni socios. Una respuesta vacía muestra cero; un fallo de red o de contrato oculta los conteos e informa que no están disponibles. Los nombres y las ubicaciones recibidos se insertan como texto.

## Planes y solicitud empresarial

La sección `/#planes` consulta `GET /api/v1/public/saas-plans` sin credenciales y muestra únicamente planes activos: tarifas mensual/anual PEN, límites de sedes y cuentas de personal y comisión de plataforma. No se usan precios fijos de respaldo ni se interpretan límites ausentes como ilimitados. El contrato rechaza importes, límites, módulos o códigos inválidos; los estados de carga, catálogo vacío y consulta fallida tienen mensajes y reintentos propios.

`/unete?plan=CODIGO#solicitud` conserva la elección solo si figura en el catálogo activo. El selector carga ese mismo contrato y bloquea el envío si no hay una opción válida. El código se conserva en el payload, sin sustituir planes configurables por PRO. Un enlace nunca envía la solicitud automáticamente. El flujo RUC, ubicación, consentimiento, seguimiento y activación de contacto continúa vigente. Solicitar un plan no cobra, no activa la empresa y no sustituye la aprobación autorizada.

El modelo `SaasPlan` y el puerto `ISaasPlanRepository` están separados del navegador; `HttpSaasPlanRepository` implementa el acceso público y los componentes Astro presentan el catálogo y la elección usando texto seguro. Los precios SaaS se distinguen de membresías de cada gimnasio. Este corte no ofrece demo autónoma, duración de prueba, cobros reales ni emisión fiscal certificada.

El alta y seguimiento usan `ICompanyOnboardingRepository` y su adaptador público. Solo una respuesta válida `RECIBIDA` con el código completo del contrato actual confirma el registro y limpia los campos. Un 200 incompleto, código truncado, error de servidor o pérdida de transporte queda como resultado no confirmado y conserva los datos. No se reenvían POST automáticamente ni se siguen redirecciones 307/308; los mensajes de proveedor o URLs internas no se muestran. La consulta acepta códigos históricos de ocho dígitos hexadecimales y actuales de 28 tras `GYM-`, y solo estados conocidos habilitan mensajes de seguimiento. El acceso al portal aparece únicamente ante `ACTIVADA` y vuelve a ocultarse si la siguiente consulta no confirma ese estado; ese enlace no concede permisos ni sustituye la autenticación.

`node scripts/qa-plans.mjs` comprueba el recorrido a 390/1440 px, selección y envío B2B interceptado, rechazo de planes inactivos/ajenos, errores/vacíos/reintentos y texto no confiable. Usa exclusivamente un servidor local y respuestas sintéticas; no crea empresas ni consume consultas fiscales reales. En CI, Playwright está fijado a 1.65.1 y estas pruebas se ejecutan contra la salida estática construida; sus capturas y resultados se publican como `qa-planes`. El puerto local predeterminado es 4324 y puede cambiarse con `QA_BASE_URL`.

No inferir una oficina física de las direcciones de los gimnasios. No reutilizar como fuente comercial los componentes antiguos de membresías, promociones, testimonios o sede única que la portada ya no importa. La identidad visual conserva los tokens Dark & Gold de `src/styles/global.css`.

## Configuración pública

| Variable | Uso |
| --- | --- |
| `PUBLIC_SITE_URL` | Origen canónico del sitio |
| `PUBLIC_API_BASE_URL` | Origen o prefijo de la API pública; valor predeterminado en `src/config/publicUrls.mjs` |
| `PUBLIC_ADMIN_URL` | Acceso al portal administrativo |
| `PUBLIC_ADMIN_PORTAL_URL` | Portal al que dirige el seguimiento de empresas activadas |
| `PUBLIC_PLATFORM_WHATSAPP_PHONE` | Contacto internacional verificado de la plataforma; si falta o es inválido no se muestra WhatsApp |
| `PUBLIC_APK_DOWNLOAD_URL` | Fuente opcional del APK; se conserva la verificación íntegra del artefacto |

Estas variables son públicas. No colocar credenciales, tokens ni datos de base de datos en ellas. El WhatsApp de una ficha pertenece a ese gimnasio y nunca se reutiliza como contacto de la plataforma.

## Desarrollo y verificación

El stack instalado se define en `package.json` y `package-lock.json`: Astro 7.4.13, TypeScript y pruebas con `node:test` mediante tsx. No usar las referencias históricas de Astro 5 como versión instalada.

```powershell
npm ci
npm test
npm run build
npm run dev
```

`npm run build` ejecuta Astro check y después genera el sitio estático en `dist/`. La página de descarga exige verificar el tamaño y SHA-256 del artefacto oficial. Para QA renderizada de descarga y retorno usa `scripts/qa-download.mjs` contra un servidor local, con Playwright disponible en el workspace. El script de regeneración del catálogo está en `scripts/generate-ubigeo.py`.

| Pruebas disponibles | Alcance |
| --- | --- |
| `npm test` | Modelos y casos de uso; RUC inválido, cambios de RUC, respuestas tardías, edición manual, UBIGEO, activación legal, directorio, URL públicas y adaptadores con respuestas controladas. |
| Workflow de CI | Instalación desde lockfile, auditoría de dependencias, pruebas, rechazo de build con APK no verificable y compilación Astro. El artefacto `publico-dist` es la salida de CI. |
| `scripts/qa-download.mjs` | Comprobaciones de interfaz de descarga y retorno en un servidor local; requiere Playwright. |

Los metadatos del código declaran Android `1.1.18`, release `v1.1.18-build20`. La disponibilidad se comprueba contra su tamaño y SHA-256; un artefacto inválido bloquea la compilación con `APK_RELEASE_UNAVAILABLE`. Estos metadatos no acreditan una instalación nueva ni el estado de un entorno publicado.

## Pendientes y validación del entorno

- Verificar el recorrido completo de afiliación, aprobación, invitación y activación contra las versiones compatibles de backend, portal administrativo y comunicaciones. Las pruebas con HTTP simulado acreditan el contrato ensayado.
- Probar CORS y preflight desde el origen público real, junto con la separación de rutas administrativas. Una respuesta HTTP directa no verifica el acceso desde el navegador.
- Revisar errores y reintentos de RUC, caducidad del enlace y cambios de documentos legales con contenido realista en escritorio y móvil.
- Comprobar la descarga e instalación del APK verificado y la correspondencia entre build, firma y backend instalado antes de declarar una entrega móvil.
- Identificar el SHA de CI y el SHA publicado por separado. Esta actualización documental no ejecuta un despliegue ni acredita un envío de invitación real; la publicación requiere su propia evidencia.

Esta documentación corresponde a `Desarrollo-de-gym-multiempresa`. Los cambios se revisan por PR hacia `develop`. Identifica el SHA de CI y de publicación al validar un entorno. `PUBLIC_ADMIN_PORTAL_URL` tiene prioridad sobre el alias `PUBLIC_ADMIN_URL`, según `src/config/publicUrls.mjs`. Una compilación con API simulada sirve para comprobar la interfaz y los contratos de prueba.

## Descarga de fase 0

El paquete Android build 20 publicado en GitHub tiene 36.831.893 bytes y SHA-256 `a28a051feeb205dce577b3fc76ee8661546220a80cf8692cdcda006fbbe671eb`. Conserva la firma oficial v2/v3 de build 19 y el binario fija Azure. Las pruebas de metadatos rechazan versiones/digests alterados, activos duplicados, borradores y archivos incompletos. La compilación de producción solo habilita la descarga cuando verifica el artefacto oficial.

La nueva referencia se publica por PR hacia develop. Cambiar estos metadatos localmente no acredita que Vercel ya haya desplegado esa referencia, ni una instalación o notificación recibida en el teléfono.

## Fase 1 · Planes y condiciones de prueba

La comparación comercial y el formulario usan los planes activos de la API, conservan el código elegido y diferencian precios SaaS de membresías del gimnasio. El modelo, los puertos y los adaptadores de `src/core/` validan contratos y mantienen el transporte separado del DOM.

Portada y afiliación consultan `/api/v1/public/saas-trial-policy` para mostrar la duración inicial predeterminada desde el alta de licencia, la aprobación y activación obligatorias y la ausencia de renovación automática. No se inventa una duración si ese endpoint aún no está publicado. Su carga, fallo y reintento son independientes del catálogo y del envío de solicitudes. Este incremento requiere el contrato del backend PR #46; una prueba consultada no crea empresa ni activa un cobro.

El seguimiento solo confirma estados conocidos y un recibo válido antes de limpiar el formulario; los resultados inciertos conservan los datos y no reenvían automáticamente la solicitud. `scripts/qa-plans.mjs` verifica comparación, selección, política y afiliación con APIs sintéticas a 390 y 1440 px. CI y publicación se comprueban por separado; prueba autónoma y contratación completas siguen pendientes; la demo local se describe abajo.

## Demo interactiva · validación local

El corte local añade `/demo`, accesible desde portada y navegación. Su modelo `DemoWorkspace` usa únicamente estado en memoria y datos marcados como ficticios. Permite cambiar el tipo de negocio, filtrar participantes, simular reservas/cupo/espera y recorrer preparación/retiro de un pedido. Reiniciar o recargar descarta los cambios. No crea cuentas, no llama a operaciones autenticadas y no procesa pagos. Es una demostración del flujo, no una empresa de prueba autónoma.

Validación V7:77 pruebas de dominio aprobadas; Astro check90 archivos sin errores/avisos/hints y build15 rutas, salida0. Playwright14/14 escenarios sintéticos a390/1440, incluidos demo, planes, afiliación/RUC tardío e incertidumbre. La demo emitió cero llamadasAPI y cero mutaciones. El CSS de filas creadas porJavaScript se corrigió con descendientes globales acotados al contenedorAstro tras RED reproducido; separación/padding comprobados en ambos tamaños. Revisión independiente sinP1/P2 confirmados. Código identificado por45ded0b; CI del nuevo HEAD y publicación se verifican aparte. No se reutiliza el CI anterior como aprobación de este incremento.


## Estado V7 · 08/12/2026

Landing Astro7/TypeScript, catálogo comercial/afiliación, privacidad y distribución APK.77 pruebas locales aprobadas, check/build y14 recorridos UI sintéticos aprobados; otros flujos/proveedores y publicación conservan validación separada. Descarga publicada apunta a APK20 existente, no a nueva APK V7; SHA de Vercel canónico no acreditado solo por HTTP200.

Trabajo en `Desarrollo-de-gym-multiempresa`; aceptación/publicación por incrementos y CI del SHA exacto. Sin cobros reales ni nuevos recursos cloud; piloto con límiteUS$25/mes. Véanse los documentos centralizados `../documentos/GYMVIP_V7_ESTADO_INICIAL.md` y `../documentos/GYM-VIP-V7/PLAN_VALIDACION_CIERRE_V7.md` para evidencias y pendientes. No se modificó main o develop en este corte.

Validación adicional V7: Astro check y build aprobaron con15 rutas usando envDir vacío y URLs públicas explícitas. Los14 recorridos sintéticos posteriores al ajuste de demo pasaron; no se acredita toda la UX o API productiva ni hubo publicación.


### V7 · responsive y QA de publicación

El formulario de afiliación ajusta campos, seguimiento, botones y mensajes a 320 px sin ocultar desbordamiento global. El consentimiento conserva un control visible y su etiqueta. QA sintético ampliado a 320/390/768/1024/1440/1920 px: planes, consulta RUC tardía, solicitud recibida/incierta y demo en memoria; no usa credenciales ni registra solicitudes reales. El workflow conserva el gate de APK verificable y comprueba los tres modos con --all-widths. La publicación productiva y la aceptación integral del roadmap son pasos separados del CI de este PR.
