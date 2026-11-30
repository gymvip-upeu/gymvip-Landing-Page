# GYM VIP — Plataforma pública y distribución Android

Este repositorio contiene la web pública de GYM VIP, una plataforma SaaS multiempresa para gestionar y dar seguimiento a gimnasios. Presenta el portal administrativo, la app Android para socios, la solicitud de afiliación de empresas y el directorio de perfiles publicados. La documentación canónica del ecosistema se mantiene en `../documentos/`.

## Rutas y fuentes de verdad

- `/`: propuesta de la plataforma, módulos, recorridos para empresas y socios, directorio y enlace a la app.
- `/unete`: solicitud empresarial y seguimiento mediante la API pública; una solicitud requiere revisión. Los códigos STARTER, PRO y ENTERPRISE son opciones del contrato, sin tarifas publicadas en esta web.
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

`npm run build` ejecuta Astro check y después el build. Las capturas y pruebas manuales deben distinguir respuestas públicas reales de datos sintéticos de QA. No confirmar cambios sin ejecutar las comprobaciones afectadas. Trabajar en la rama `ACOSTA-MEJORAS-Y-ACTUALIZACIONES`; no modificar ni fusionar directamente en main o develop.
