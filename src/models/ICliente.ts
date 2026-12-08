export enum EstadoReserva {
  Programada = "programada",
  Asistio = "asistio",
  Cancelada = "cancelada",
  NoAsistio = "no_asistio",
}

export enum EstadoPago {
  Pagado = "pagado",
  Fiado = "fiado",
  SinRegistrar = "sin_registrar",
}

export interface ICliente {
  getId(): string;            setId(v: string): void;
  getNombre(): string;        setNombre(v: string): void;
  getCorreo(): string;        setCorreo(v: string): void;
  getServicio(): string;      setServicio(v: string): void;
  getPrecio(): number;        setPrecio(v: number): void;
  getDia(): number;           setDia(v: number): void;
  getMes(): number;           setMes(v: number): void;
  getAnio(): number;          setAnio(v: number): void;
  getHora(): string;          setHora(v: string): void;
  getEstado(): EstadoReserva; setEstado(v: EstadoReserva): void;
  getPago(): EstadoPago;       setPago(v: EstadoPago): void;
  getFechaISO(): string;
  toJSON(): Record<string, unknown>;
}
