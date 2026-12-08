import { IBarberia } from "../models/IBarberia.js";
import { EstadoPago, EstadoReserva } from "../models/ICliente.js";
import { IRepositorio } from "../services/IRepositorio.js";
import { IVistaAdmin } from "../views/IVista.js";

export class AdminController {
  private token = "";

  constructor(
    private readonly barberia: IBarberia,
    private readonly repo: IRepositorio,
    private readonly vista: IVistaAdmin,
  ) {}

  iniciar(): void {
    this.vista.alIngresar(t => this.ingresar(t));
    this.vista.alCambiarEstado((id, e) => this.cambiarEstado(id, e));
    this.vista.alCambiarPago((id, pago) => this.cambiarPago(id, pago));
    this.vista.alGuardarHorario(() => this.guardarHorario());
    this.vista.alBloquear(f => this.bloquear(f));
    this.vista.alDesbloquear(f => { this.barberia.desbloquearFecha(f); this.guardarHorario(); });
    this.vista.alEliminarCanceladasYNoAsistio(() => this.eliminarCanceladasYNoAsistio());
    const guardado = sessionStorage.getItem("egod_token");
    if (guardado) this.ingresar(guardado);
  }

  private async ingresar(token: string): Promise<void> {
    try {
      this.token = token;
      await this.cargar();
      sessionStorage.setItem("egod_token", token);
      this.vista.mostrarPanel(true);
      this.vista.mostrarMensaje("", "info");
    } catch (e) {
      sessionStorage.removeItem("egod_token");
      this.vista.mostrarMensaje((e as Error).message, "error");
    }
  }

  private async cargar(): Promise<void> {
    const d = await this.repo.cargarAdmin(this.token);
    this.barberia.setHorario(d.horario);
    this.barberia.setBloqueos(d.bloqueos);
    this.barberia.setReservas(d.reservas);
    this.vista.renderReservas(this.barberia.getReservas());
    this.vista.renderHorario(this.barberia.getHorario(), this.barberia.getBloqueos());
  }

  private async cambiarEstado(id: string, estado: EstadoReserva): Promise<void> {
    try {
      await this.repo.cambiarEstado(this.token, id, estado);
      this.barberia.cambiarEstado(id, estado);
      this.vista.renderReservas(this.barberia.getReservas());
    } catch (e) { this.vista.mostrarMensaje((e as Error).message, "error"); }
  }

  private async cambiarPago(id: string, pago: EstadoPago): Promise<void> {
    try {
      await this.repo.cambiarPago(this.token, id, pago);
      this.barberia.cambiarPago(id, pago);
      this.vista.renderReservas(this.barberia.getReservas());
    } catch (e) { this.vista.mostrarMensaje((e as Error).message, "error"); }
  }

  private async eliminarCanceladasYNoAsistio(): Promise<void> {
    try {
      const eliminadas = await this.repo.eliminarCanceladasYNoAsistio(this.token);
      await this.cargar();
      this.vista.mostrarMensaje(
        eliminadas
          ? `Se borraron ${eliminadas} cita${eliminadas === 1 ? "" : "s"} cancelada${eliminadas === 1 ? "" : "s"} o no asistida${eliminadas === 1 ? "" : "s"}.`
          : "No había citas canceladas ni marcadas como «No asistió» para borrar.",
        "ok",
      );
    } catch (e) { this.vista.mostrarMensaje((e as Error).message, "error"); }
  }

  private async guardarHorario(): Promise<void> {
    try {
      const h = this.vista.leerHorario();
      Object.entries(h).forEach(([d, horas]) => this.barberia.definirHorarioDia(Number(d), horas));
      await this.repo.guardarConfig(this.token, this.barberia.getHorario(), this.barberia.getBloqueos());
      this.vista.renderHorario(this.barberia.getHorario(), this.barberia.getBloqueos());
      this.vista.mostrarMensaje("Horario guardado. Tus clientes ya ven los cambios.", "ok");
    } catch (e) { this.vista.mostrarMensaje((e as Error).message, "error"); }
  }

  private bloquear(fecha: string): void {
    try { this.barberia.bloquearFecha(fecha); this.guardarHorario(); }
    catch (e) { this.vista.mostrarMensaje((e as Error).message, "error"); }
  }
}
