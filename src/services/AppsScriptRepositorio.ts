import { Cliente } from "../models/Cliente.js";
import { EstadoPago, EstadoReserva, ICliente } from "../models/ICliente.js";
import { Horario, Ocupada } from "../models/IBarberia.js";
import { DatosAdmin, DatosPublicos, IRepositorio } from "./IRepositorio.js";

/** Habla con Google Sheets a través de la Web App de Apps Script. */
export class AppsScriptRepositorio implements IRepositorio {
  constructor(private readonly url: string) {}

  private normalizarHora(valor: string): string {
    if (/^\d{4}-\d{2}-\d{2}T/.test(valor)) {
      const fecha = new Date(valor);
      if (!Number.isNaN(fecha.getTime())) {
        return `${String(fecha.getHours()).padStart(2, "0")}:${String(fecha.getMinutes()).padStart(2, "0")}`;
      }
    }

    const coincidencia = valor.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\b/);
    return coincidencia
      ? `${coincidencia[1].padStart(2, "0")}:${coincidencia[2]}`
      : valor;
  }

  private async get(params: Record<string, string>): Promise<any> {
    const res = await fetch(`${this.url}?${new URLSearchParams(params)}`);
    return this.leer(res);
  }

  private async post(body: object): Promise<any> {
    // text/plain evita el preflight CORS que Apps Script no soporta
    const res = await fetch(this.url, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
    });
    return this.leer(res);
  }

  private async leer(res: Response): Promise<any> {
    const data = await res.json();
    if (!data.ok) {
      if (data.error === "Acción desconocida.") {
        throw new Error("La Web App de Apps Script está desactualizada o la URL apunta a otra implementación. Publica una nueva versión y verifica la URL configurada.");
      }
      throw new Error(data.error || "No pudimos conectar. Intenta de nuevo.");
    }
    return data;
  }

  async cargarPublico(): Promise<DatosPublicos> {
    const d = await this.get({ action: "publico" });
    return {
      horario: d.horario,
      bloqueos: d.bloqueos,
      ocupadas: d.ocupadas.map((ocupada: Ocupada) => ({
        ...ocupada,
        hora: this.normalizarHora(ocupada.hora),
      })),
    };
  }

  async crearReserva(c: ICliente): Promise<string> {
    const d = await this.post({ action: "crearReserva", reserva: c.toJSON() });
    return d.id as string;
  }

  async cargarAdmin(token: string): Promise<DatosAdmin> {
    const d = await this.get({ action: "admin", token });
    return {
      horario: d.horario, bloqueos: d.bloqueos, ocupadas: [],
      reservas: d.reservas.map((r: Record<string, unknown>) => Cliente.fromJSON({
        ...r,
        hora: this.normalizarHora(String(r.hora ?? "")),
      })),
    };
  }

  async guardarConfig(token: string, horario: Horario, bloqueos: string[]): Promise<void> {
    await this.post({ action: "guardarConfig", token, horario, bloqueos });
  }

  async cambiarEstado(token: string, id: string, estado: EstadoReserva): Promise<void> {
    await this.post({ action: "cambiarEstado", token, id, estado });
  }

  async cambiarPago(token: string, id: string, pago: EstadoPago): Promise<void> {
    await this.post({ action: "cambiarPago", token, id, pago });
  }

  async eliminarCanceladasYNoAsistio(token: string): Promise<number> {
    const d = await this.post({ action: "eliminarCanceladasYNoAsistio", token });
    return d.eliminadas as number;
  }
}
