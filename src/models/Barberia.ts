import { EstadoPago, EstadoReserva, ICliente } from "./ICliente.js";
import { Horario, IBarberia, Ocupada } from "./IBarberia.js";

/** Clase mayor (procesadora): reglas de negocio de la barbería. */
export class Barberia implements IBarberia {
  private horario: Horario = {};
  private bloqueos: string[] = [];
  private ocupadas: Ocupada[] = [];
  private reservas: ICliente[] = [];

  constructor(private readonly nombre: string = "EgodBarber") {}

  getNombre(): string { return this.nombre; }

  getHorario(): Horario { return this.horario; }
  setHorario(h: Horario): void { this.horario = h; }

  getBloqueos(): string[] { return this.bloqueos; }
  setBloqueos(b: string[]): void { this.bloqueos = [...new Set(b)].sort(); }

  getOcupadas(): Ocupada[] { return this.ocupadas; }
  setOcupadas(o: Ocupada[]): void { this.ocupadas = o; }

  getReservas(): ICliente[] { return this.reservas; }
  setReservas(r: ICliente[]): void {
    this.reservas = r;
    this.ocupadas = r.filter(x => x.getEstado() === EstadoReserva.Programada)
                     .map(x => ({ fecha: x.getFechaISO(), hora: x.getHora() }));
  }

  /** El dueño define las horas que trabaja un día de la semana. */
  definirHorarioDia(diaSemana: number, horas: string[]): void {
    if (diaSemana < 0 || diaSemana > 6) throw new Error("Día de la semana inválido.");
    const limpias = horas.map(h => h.trim()).filter(h => /^\d{2}:\d{2}$/.test(h)).sort();
    this.horario = { ...this.horario, [diaSemana]: [...new Set(limpias)] };
  }

  bloquearFecha(fechaISO: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) throw new Error("Elige una fecha para bloquear.");
    this.setBloqueos([...this.bloqueos, fechaISO]);
  }

  desbloquearFecha(fechaISO: string): void {
    this.bloqueos = this.bloqueos.filter(f => f !== fechaISO);
  }

  /** Horas libres para una fecha: respeta horario, bloqueos, reservas y horas pasadas. */
  horasDisponibles(fechaISO: string): string[] {
    if (!fechaISO || this.bloqueos.includes(fechaISO)) return [];
    const [y, m, d] = fechaISO.split("-").map(Number);
    const base = this.horario[new Date(y, m - 1, d).getDay()] ?? [];
    const ahora = new Date();
    return base.filter(h => {
      const [hh, mm] = h.split(":").map(Number);
      const futura = new Date(y, m - 1, d, hh, mm) > ahora;
      const libre = !this.ocupadas.some(o => o.fecha === fechaISO && o.hora === h);
      return futura && libre;
    });
  }

  /** Valida y acepta la reserva del cliente. */
  procesarCliente(cliente: ICliente): ICliente {
    if (!this.horasDisponibles(cliente.getFechaISO()).includes(cliente.getHora()))
      throw new Error("Ese horario ya no está disponible. Elige otra hora, ¡hay más espacios!");
    cliente.setEstado(EstadoReserva.Programada);
    this.ocupadas.push({ fecha: cliente.getFechaISO(), hora: cliente.getHora() });
    this.reservas.push(cliente);
    return cliente;
  }

  cambiarEstado(id: string, estado: EstadoReserva): void {
    const r = this.reservas.find(x => x.getId() === id);
    if (!r) throw new Error("Reserva no encontrada.");
    r.setEstado(estado);
    this.setReservas(this.reservas);
  }

  cambiarPago(id: string, pago: EstadoPago): void {
    const r = this.reservas.find(x => x.getId() === id);
    if (!r) throw new Error("Reserva no encontrada.");
    r.setPago(pago);
  }
}
