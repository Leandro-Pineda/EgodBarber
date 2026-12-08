import { Cliente } from "../models/Cliente.js";
import { IBarberia } from "../models/IBarberia.js";
import { IRepositorio } from "../services/IRepositorio.js";
import { IVistaReserva } from "../views/IVista.js";

export class ReservaController {
  // Todo se inyecta por constructor: el controlador no conoce clases concretas.
  constructor(
    private readonly barberia: IBarberia,
    private readonly repo: IRepositorio,
    private readonly vista: IVistaReserva,
  ) {}

  async iniciar(): Promise<void> {
    this.vista.mostrarHoras([], false);
    this.vista.alCambiarFecha(f => this.vista.mostrarHoras(this.barberia.horasDisponibles(f), !!f));
    this.vista.alCambiarServicio(p => this.vista.mostrarPrecio(p));
    this.vista.alEnviar(() => this.reservar());
    await this.refrescar();
  }

  private async refrescar(): Promise<void> {
    try {
      const d = await this.repo.cargarPublico();
      this.barberia.setHorario(d.horario);
      this.barberia.setBloqueos(d.bloqueos);
      this.barberia.setOcupadas(d.ocupadas);
    } catch {
      this.vista.mostrarMensaje("No pudimos cargar la agenda. Recarga la página o escríbenos por WhatsApp.", "error");
    }
  }

  async reservar(): Promise<void> {
    const f = this.vista.leerFormulario();
    this.vista.setCargando(true);
    try {
      await this.refrescar();               // evita choques con reservas recientes
      const [anio, mes, dia] = f.fecha.split("-").map(Number);
      const cliente = new Cliente(f.nombre, f.correo, f.servicio, f.precio, dia, mes, anio, f.hora);
      this.barberia.procesarCliente(cliente);
      cliente.setId(await this.repo.crearReserva(cliente));
      this.vista.limpiarFormulario();
      this.vista.mostrarMensaje(
        `¡Listo, ${cliente.getNombre()}! Tu cita quedó para el ${f.fecha} a las ${f.hora}. Te enviaremos un correo un día antes y una hora antes para confirmar.`, "ok");
    } catch (e) {
      this.vista.mostrarMensaje((e as Error).message, "error");
      await this.refrescar();
    } finally {
      this.vista.setCargando(false);
    }
  }
}
