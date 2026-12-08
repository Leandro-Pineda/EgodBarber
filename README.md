# EgodBarber

Arquitectura MVC en TypeScript (POO) + Google Sheets/Apps Script como backend.

- Punto de entrada del sitio: `index.html` (no se utiliza `index1.html`).
- `src/models`: `Cliente` (clase menor, estado Programada), `Barberia` (clase mayor, procesarCliente) + interfaces
- `src/views`: `ReservaView`, `AdminView` (interfaces `IVistaReserva`, `IVistaAdmin`)
- `src/controllers`: reciben modelo, repositorio y vista por constructor (inyección de dependencias)
- `src/services`: `IRepositorio` + `AppsScriptRepositorio` (habla con Google Sheets)
- `apps-script/Code.gs`: API + recordatorios por correo

## Compilar y probar
    npm install
    npm run build
    npm start        (abre http://localhost:3000)

Antes, pega la URL de tu Web App en `src/config.ts`. Para publicar gratis: GitHub Pages o Netlify (sube la carpeta con `dist/`).
