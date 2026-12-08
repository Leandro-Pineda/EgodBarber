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

### Publicar en Netlify

El archivo `netlify.toml` configura Netlify para ejecutar `npm run build` y publicar la raíz del proyecto. Así se generan y despliegan los archivos `dist/` que cargan las páginas.

### Configurar el acceso al panel

En Apps Script, abre **Configuración del proyecto > Propiedades del script** y define `ADMIN_TOKEN` con la clave que usarás en el panel. No guardes esa clave en este repositorio. La propiedad se aplica sin volver a desplegar la Web App.

Al cambiar `apps-script/Code.gs`, publica una nueva versión de la implementación de la Web App para que el panel use los cambios. La columna `pago` se agrega automáticamente a la hoja existente; no ejecutes `inicializar()` sobre una hoja con reservas porque esa función borra sus datos.
