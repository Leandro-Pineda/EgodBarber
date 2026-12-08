import { EstadoPago, EstadoReserva, ICliente } from "../models/ICliente.js";
import { Horario, Ocupada } from "../models/IBarberia.js";

export interface DatosPublicos { horario: Horario; bloqueos: string[]; ocupadas: Ocupada[]; }
export interface DatosAdmin extends DatosPublicos { reservas: ICliente[]; }

export interface IRepositorio {
  cargarPublico(): Promise<DatosPublicos>;
  crearReserva(c: ICliente): Promise<string>;
  cargarAdmin(token: string): Promise<DatosAdmin>;
  guardarConfig(token: string, horario: Horario, bloqueos: string[]): Promise<void>;
  cambiarEstado(token: string, id: string, estado: EstadoReserva): Promise<void>;
  cambiarPago(token: string, id: string, pago: EstadoPago): Promise<void>;
  eliminarCanceladasYNoAsistio(token: string): Promise<number>;
}
