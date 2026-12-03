# GYM VIP · Portal público

La web pública presenta GYM VIP, los gimnasios publicados y los canales de acceso al portal y a la app Android. Astro genera páginas estáticas y pequeños módulos interactivos para flujos de afiliación, descarga y privacidad.

## Alcance de `main`

El código de esta rama conserva el portal histórico de VIP CENTER FIT. Contiene portada, contacto, descarga Android y páginas legales. La afiliación SaaS, directorio multiempresa y autocompletado por RUC se consultan en el código de las ramas indicadas abajo.

## Arranque de la versión de esta rama

```sh
npm ci
npm run dev
npm run test
npm run build
```

`src/pages/` contiene las rutas, `src/core/` los contratos, adaptadores y casos de uso, y `legacy/` los archivos históricos. La salida estática se genera en `dist/`.

## Código y documentación vigentes

- [Rama de integración `develop`](https://github.com/gymvip-upeu/gymvip-Landing-Page/tree/develop)
- [Rama de revisión `Desarrollo-de-gym-multiempresa`](https://github.com/gymvip-upeu/gymvip-Landing-Page/tree/Desarrollo-de-gym-multiempresa)

## Repositorios del ecosistema

- [API](https://github.com/gymvip-upeu/gymvip-backend/tree/develop)
- [Portal](https://github.com/gymvip-upeu/gymvip-frontend/tree/develop)
- [Aplicación móvil](https://github.com/gymvip-upeu/gymvip-mobile/tree/develop)
- [Comunicaciones](https://github.com/gymvip-upeu/gymvip-ms-comunicaciones/tree/develop)
- [Landing](https://github.com/gymvip-upeu/gymvip-Landing-Page/tree/develop)
