import { API_URL } from "./config.js";
import { Barberia } from "./models/Barberia.js";
import { AppsScriptRepositorio } from "./services/AppsScriptRepositorio.js";
import { ReservaView } from "./views/ReservaView.js";
import { ReservaController } from "./controllers/ReservaController.js";

// Raíz de composición: aquí se inyectan las dependencias.
new ReservaController(new Barberia(), new AppsScriptRepositorio(API_URL), new ReservaView()).iniciar();
