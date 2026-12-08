import { IVistaReserva, Tipo } from "./IVista.js";
import { $ } from "./util.js";

export class ReservaView implements IVistaReserva {
  private form = $<HTMLFormElement>("form-reserva");
  private fecha = $<HTMLInputElement>("fecha");
  private hora = $<HTMLSelectElement>("hora");
  private servicio = $<HTMLSelectElement>("servicio");
  private msg = $<HTMLDivElement>("mensaje");
  private btn = $<HTMLButtonElement>("btn-reservar");

  constructor() {
    const h = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    this.fecha.min = `${h.getFullYear()}-${p(h.getMonth() + 1)}-${p(h.getDate())}`;
  }

  mostrarHoras(horas: string[], fechaElegida: boolean): void {
    if (!fechaElegida) { this.hora.innerHTML = `<option value="">Primero elige un día</option>`; return; }
    this.hora.innerHTML = horas.length
      ? `<option value="">Elige tu hora</option>` + horas.map(h => `<option value="${h}">${h}</option>`).join("")
      : `<option value="">Sin horas libres ese día — prueba otro</option>`;
  }

  mostrarMensaje(texto: string, tipo: Tipo): void {
    this.msg.textContent = texto;
    this.msg.className = `mensaje ${tipo}`;
    this.msg.hidden = !texto;
  }

  setCargando(c: boolean): void {
    this.btn.disabled = c;
    this.btn.textContent = c ? "Reservando…" : "Reservar mi cita";
  }

  limpiarFormulario(): void { this.form.reset(); this.mostrarHoras([], false); this.mostrarPrecio(0); }

  mostrarPrecio(p: number): void { $("precio").textContent = p ? `Total: $${p}` : ""; }

  leerFormulario() {
    const opt = this.servicio.selectedOptions[0];
    return {
      nombre: $<HTMLInputElement>("nombre").value,
      correo: $<HTMLInputElement>("correo").value,
      servicio: this.servicio.value,
      precio: Number(opt?.dataset.precio ?? 0),
      fecha: this.fecha.value,
      hora: this.hora.value,
    };
  }

  alCambiarFecha(cb: (f: string) => void): void { this.fecha.addEventListener("change", () => cb(this.fecha.value)); }
  alCambiarServicio(cb: (p: number) => void): void {
    this.servicio.addEventListener("change", () => cb(Number(this.servicio.selectedOptions[0]?.dataset.precio ?? 0)));
  }
  alEnviar(cb: () => void): void { this.form.addEventListener("submit", e => { e.preventDefault(); cb(); }); }
}
