import { EstadoPago, EstadoReserva, ICliente } from "./ICliente.js";

/** Horas de trabajo por día de la semana (0 = domingo ... 6 = sábado). */
export type Horario = Record<number, string[]>;
export type Ocupada = { fecha: string; hora: string };

export interface IBarberia {
  getHorario(): Horario;           setHorario(h: Horario): void;
  getBloqueos(): string[];         setBloqueos(b: string[]): void;
  getOcupadas(): Ocupada[];        setOcupadas(o: Ocupada[]): void;
  getReservas(): ICliente[];       setReservas(r: ICliente[]): void;

  definirHorarioDia(diaSemana: number, horas: string[]): void;
  bloquearFecha(fechaISO: string): void;
  desbloquearFecha(fechaISO: string): void;
  horasDisponibles(fechaISO: string): string[];
  procesarCliente(cliente: ICliente): ICliente;
  cambiarEstado(id: string, estado: EstadoReserva): void;
  cambiarPago(id: string, pago: EstadoPago): void;
}
