import { EstadoPago, EstadoReserva, ICliente } from "../models/ICliente.js";
import { Horario } from "../models/IBarberia.js";
import { IVistaAdmin, Tipo } from "./IVista.js";
import { $, DIAS, esc } from "./util.js";

const ETIQUETA: Record<EstadoReserva, string> = {
  [EstadoReserva.Programada]: "Programada", [EstadoReserva.Asistio]: "Asistió",
  [EstadoReserva.Cancelada]: "Cancelada", [EstadoReserva.NoAsistio]: "No asistió",
};

const ETIQUETA_PAGO: Record<EstadoPago, string> = {
  [EstadoPago.Pagado]: "Pagado",
  [EstadoPago.Fiado]: "Fiado",
  [EstadoPago.SinRegistrar]: "Sin registrar",
};

export class AdminView implements IVistaAdmin {
  private lista = $<HTMLDivElement>("lista-reservas");
  private fiados = $<HTMLDivElement>("lista-fiados");

  mostrarMensaje(texto: string, tipo: Tipo): void {
    const m = $<HTMLDivElement>("mensaje");
    m.textContent = texto; m.className = `mensaje ${tipo}`; m.hidden = !texto;
  }

  mostrarPanel(v: boolean): void { $("login").hidden = v; $("panel").hidden = !v; }

  renderReservas(reservas: ICliente[]): void {
    const orden = [...reservas].sort((a, b) =>
      (a.getFechaISO() + a.getHora()).localeCompare(b.getFechaISO() + b.getHora()));
    this.lista.innerHTML = orden.length ? orden.map(r => `
      <article class="cita ${r.getEstado()}">
        <div>
          <strong>${esc(r.getNombre())}</strong>
          <span class="chip">${ETIQUETA[r.getEstado()]}</span>
          <span class="chip">${ETIQUETA_PAGO[r.getPago()]}</span>
          <p>${esc(r.getServicio())} · $${r.getPrecio()}</p>
          <p>${r.getFechaISO()} · ${r.getHora()} · ${esc(r.getCorreo())}</p>
        </div>
        <div class="acciones">
          <button data-id="${esc(r.getId())}" data-estado="asistio">Asistió</button>
          <button data-id="${esc(r.getId())}" data-estado="no_asistio">No asistió</button>
          <button data-id="${esc(r.getId())}" data-estado="cancelada" class="peligro">Cancelar</button>
        </div>
        <div class="acciones pago-acciones">
          <button data-pago-id="${esc(r.getId())}" data-pago="pagado" class="${r.getPago() === EstadoPago.Pagado ? "seleccionado" : ""}" aria-pressed="${r.getPago() === EstadoPago.Pagado}">Marcar pagado</button>
          <button data-pago-id="${esc(r.getId())}" data-pago="fiado" class="${r.getPago() === EstadoPago.Fiado ? "seleccionado" : ""}" aria-pressed="${r.getPago() === EstadoPago.Fiado}">Marcar fiado</button>
        </div>
      </article>`).join("") : `<p class="vacio">Aún no hay citas. Cuando alguien reserve, aparecerá aquí.</p>`;
    const listaFiados = orden.filter(r => r.getPago() === EstadoPago.Fiado);
    this.fiados.innerHTML = listaFiados.length ? listaFiados.map(r => `
      <article class="cita fiado">
        <div>
          <strong>${esc(r.getNombre())}</strong>
          <p>${esc(r.getServicio())} · $${r.getPrecio()}</p>
          <p>${r.getFechaISO()} · ${r.getHora()} · ${esc(r.getCorreo())}</p>
          <span class="chip">${ETIQUETA[r.getEstado()]}</span>
        </div>
      </article>`).join("") : `<p class="vacio">No hay citas fiadas registradas.</p>`;
  }

  renderHorario(horario: Horario, bloqueos: string[]): void {
    $("horario-semana").innerHTML = DIAS.map((d, i) => `
      <label class="fila-dia"><span>${d}</span>
        <input type="text" data-dia="${i}" placeholder="Descanso (ej: 09:00, 10:00, 11:00)"
               value="${esc((horario[i] ?? []).join(", "))}"></label>`).join("");
    $("bloqueos").innerHTML = bloqueos.length ? bloqueos.map(f =>
      `<span class="chip">${f} <button data-desbloquear="${f}" aria-label="Quitar ${f}">×</button></span>`).join("")
      : `<span class="vacio">No hay días bloqueados.</span>`;
  }

  leerHorario(): Horario {
    const h: Horario = {};
    document.querySelectorAll<HTMLInputElement>("[data-dia]").forEach(i => {
      h[Number(i.dataset.dia)] = i.value.split(",").map(x => x.trim()).filter(Boolean);
    });
    return h;
  }

  alIngresar(cb: (t: string) => void): void {
    $("form-login").addEventListener("submit", e => { e.preventDefault(); cb($<HTMLInputElement>("token").value); });
  }
  alCambiarEstado(cb: (id: string, e: EstadoReserva) => void): void {
    this.lista.addEventListener("click", e => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-id]");
      if (b) cb(b.dataset.id!, b.dataset.estado as EstadoReserva);
    });
  }
  alCambiarPago(cb: (id: string, pago: EstadoPago) => void): void {
    this.lista.addEventListener("click", e => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-pago-id]");
      if (b) cb(b.dataset.pagoId!, b.dataset.pago as EstadoPago);
    });
  }
  alGuardarHorario(cb: () => void): void { $("btn-guardar").addEventListener("click", cb); }
  alBloquear(cb: (f: string) => void): void {
    $("btn-bloquear").addEventListener("click", () => cb($<HTMLInputElement>("fecha-bloqueo").value));
  }
  alDesbloquear(cb: (f: string) => void): void {
    $("bloqueos").addEventListener("click", e => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-desbloquear]");
      if (b) cb(b.dataset.desbloquear!);
    });
  }
  alEliminarCanceladasYNoAsistio(cb: () => void): void {
    $("btn-eliminar-canceladas-y-no-asistio").addEventListener("click", () => {
      if (window.confirm("¿Seguro que quieres borrar permanentemente todas las citas canceladas y las que no asistieron?")) cb();
    });
  }
}
