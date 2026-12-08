import { EstadoPago, EstadoReserva, ICliente } from "./ICliente.js";

/** Clase menor: representa al cliente y los datos de su reserva. */
export class Cliente implements ICliente {
  private id: string;
  private nombre: string;
  private correo: string;
  private servicio: string;
  private precio: number;
  private dia: number;
  private mes: number;
  private anio: number;
  private hora: string;
  private estado: EstadoReserva;
  private pago: EstadoPago;

  constructor(nombre: string, correo: string, servicio: string, precio: number,
              dia: number, mes: number, anio: number, hora: string,
              id: string = "", estado: EstadoReserva = EstadoReserva.Programada,
              pago: EstadoPago = EstadoPago.SinRegistrar) {
    this.id = id; this.nombre = ""; this.correo = ""; this.servicio = "";
    this.precio = 0; this.dia = 1; this.mes = 1; this.anio = 2000; this.hora = "";
    this.estado = estado;
    this.pago = pago;
    this.setNombre(nombre); this.setCorreo(correo); this.setServicio(servicio);
    this.setPrecio(precio); this.setDia(dia); this.setMes(mes);
    this.setAnio(anio); this.setHora(hora);
  }

  getId(): string { return this.id; }
  setId(v: string): void { this.id = v; }

  getNombre(): string { return this.nombre; }
  setNombre(v: string): void {
    if (v.trim().length < 2) throw new Error("Escribe tu nombre para reservar.");
    this.nombre = v.trim();
  }

  getCorreo(): string { return this.correo; }
  setCorreo(v: string): void {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()))
      throw new Error("Ese correo no parece válido. Revísalo para recibir tu recordatorio.");
    this.correo = v.trim().toLowerCase();
  }

  getServicio(): string { return this.servicio; }
  setServicio(v: string): void {
    if (!v) throw new Error("Elige el servicio que quieres.");
    this.servicio = v;
  }

  getPrecio(): number { return this.precio; }
  setPrecio(v: number): void {
    if (!(v >= 0)) throw new Error("Precio inválido.");
    this.precio = v;
  }

  getDia(): number { return this.dia; }
  setDia(v: number): void {
    if (!(v >= 1 && v <= 31)) throw new Error("Elige un día para tu cita.");
    this.dia = v;
  }

  getMes(): number { return this.mes; }
  setMes(v: number): void {
    if (!(v >= 1 && v <= 12)) throw new Error("Elige un día para tu cita.");
    this.mes = v;
  }

  getAnio(): number { return this.anio; }
  setAnio(v: number): void {
    if (!(v >= 2000)) throw new Error("Elige un día para tu cita.");
    this.anio = v;
  }

  getHora(): string { return this.hora; }
  setHora(v: string): void {
    if (!/^\d{2}:\d{2}$/.test(v)) throw new Error("Elige una hora disponible.");
    this.hora = v;
  }

  getEstado(): EstadoReserva { return this.estado; }
  setEstado(v: EstadoReserva): void { this.estado = v; }

  getPago(): EstadoPago { return this.pago; }
  setPago(v: EstadoPago): void { this.pago = v; }

  /** Fecha en formato YYYY-MM-DD */
  getFechaISO(): string {
    const p = (n: number) => String(n).padStart(2, "0");
    return `${this.anio}-${p(this.mes)}-${p(this.dia)}`;
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this.id, nombre: this.nombre, correo: this.correo, servicio: this.servicio,
      precio: this.precio, dia: this.dia, mes: this.mes, anio: this.anio,
      hora: this.hora, estado: this.estado, pago: this.pago,
    };
  }

  static fromJSON(o: any): Cliente {
    return new Cliente(o.nombre, o.correo, o.servicio, Number(o.precio),
      Number(o.dia), Number(o.mes), Number(o.anio), String(o.hora),
      String(o.id), o.estado as EstadoReserva,
      Object.values(EstadoPago).includes(o.pago) ? o.pago : EstadoPago.SinRegistrar);
  }
}
