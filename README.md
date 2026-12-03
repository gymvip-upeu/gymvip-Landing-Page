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

## Reglas editoriales permanentes

GYM VIP es la plataforma tecnológica; un gimnasio publicado es una empresa del directorio, no la identidad de toda la plataforma. La portada no atribuye a GYM VIP sus sedes, precios, horarios ni canales de contacto. No publicar cifras de clientes o socios, testimonios, promociones, tarifas, tiempos de acceso ni resultados automáticos sin una fuente verificable y vigente.

Los conteos de portada se calculan en el navegador a partir de `GET /api/v1/public/gyms`, sin credenciales: perfiles únicos y sedes únicas publicadas. No representan clientes privados, suscripciones ni socios. Una respuesta vacía muestra cero; un fallo de red o de contrato oculta los conteos e informa que no están disponibles. Los nombres y las ubicaciones recibidos se insertan como texto.

No inferir una oficina física de las direcciones de los gimnasios. No reutilizar como fuente comercial los componentes antiguos de membresías, promociones, testimonios o sede única que la portada ya no importa. La identidad visual conserva los tokens Dark & Gold de `src/styles/global.css`.

## Configuración pública

| Variable | Uso |
| --- | --- |
| `PUBLIC_SITE_URL` | Origen canónico del sitio |
| `PUBLIC_API_BASE_URL` | API pública; por defecto backend oficial en Render |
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

Esta documentación corresponde a `Desarrollo-de-gym-multiempresa`. Los cambios se revisan por PR hacia `develop`. Identifica el SHA de CI y de publicación al validar un entorno. `PUBLIC_ADMIN_PORTAL_URL` tiene prioridad sobre el alias `PUBLIC_ADMIN_URL`, según `src/config/publicUrls.mjs`. Una compilación con API simulada sirve para comprobar la interfaz y los contratos de prueba.
