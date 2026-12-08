import { EstadoPago, EstadoReserva, ICliente } from "../models/ICliente.js";
import { Horario } from "../models/IBarberia.js";

export type Tipo = "ok" | "error" | "info";

export interface IVistaReserva {
  mostrarHoras(horas: string[], fechaElegida: boolean): void;
  mostrarMensaje(texto: string, tipo: Tipo): void;
  setCargando(cargando: boolean): void;
  limpiarFormulario(): void;
  leerFormulario(): { nombre: string; correo: string; servicio: string; precio: number; fecha: string; hora: string };
  alCambiarFecha(cb: (fecha: string) => void): void;
  alCambiarServicio(cb: (precio: number) => void): void;
  alEnviar(cb: () => void): void;
  mostrarPrecio(precio: number): void;
}

export interface IVistaAdmin {
  mostrarMensaje(texto: string, tipo: Tipo): void;
  mostrarPanel(visible: boolean): void;
  renderReservas(reservas: ICliente[]): void;
  renderHorario(horario: Horario, bloqueos: string[]): void;
  leerHorario(): Horario;
  alIngresar(cb: (token: string) => void): void;
  alCambiarEstado(cb: (id: string, estado: EstadoReserva) => void): void;
  alCambiarPago(cb: (id: string, pago: EstadoPago) => void): void;
  alGuardarHorario(cb: () => void): void;
  alBloquear(cb: (fecha: string) => void): void;
  alDesbloquear(cb: (fecha: string) => void): void;
  alEliminarCanceladasYNoAsistio(cb: () => void): void;
}
