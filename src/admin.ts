import { API_URL } from "./config.js";
import { Barberia } from "./models/Barberia.js";
import { AppsScriptRepositorio } from "./services/AppsScriptRepositorio.js";
import { AdminView } from "./views/AdminView.js";
import { AdminController } from "./controllers/AdminController.js";

new AdminController(new Barberia(), new AppsScriptRepositorio(API_URL), new AdminView()).iniciar();
