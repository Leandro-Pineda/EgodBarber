/**
 * EgodBarber · Backend en Google Apps Script (script vinculado a tu Google Sheet)
 * Hojas: Reservas, Config.  Ejecuta inicializar() UNA vez.
 */
const COLS = ['id','nombre','correo','servicio','precio','dia','mes','anio','hora','estado','confirmada','rec24','rec1','creadoEn','pago'];
const NOMBRE_NEGOCIO = 'EgodBarber';
const PRECIOS_SERVICIO = {
  'Corte clásico': 5,
  'Corte + barba': 5,
  'Corte + barba + cejas': 5
};

/** 1) Ejecuta esta función una sola vez para crear hojas, clave y disparador. */
function inicializar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let r = ss.getSheetByName('Reservas') || ss.insertSheet('Reservas');
  r.clear(); r.appendRow(COLS);
  r.getRange('A:O').setNumberFormat('@');           // todo como texto (evita que 10:00 se vuelva fecha)
  r.setFrozenRows(1);
  let c = ss.getSheetByName('Config') || ss.insertSheet('Config');
  c.clear(); c.appendRow(['clave', 'valor']);
  c.getRange('B:B').setNumberFormat('@');
  c.appendRow(['horario', JSON.stringify({1:['09:00','10:00','11:00','14:00','15:00','16:00'],2:['09:00','10:00','11:00','14:00','15:00','16:00'],3:['09:00','10:00','11:00','14:00','15:00','16:00'],4:['09:00','10:00','11:00','14:00','15:00','16:00'],5:['09:00','10:00','11:00','14:00','15:00','16:00'],6:['09:00','10:00','11:00'],0:[]})]);
  c.appendRow(['bloqueos', '[]']);
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_TOKEN')) props.setProperty('ADMIN_TOKEN', 'CAMBIA-ESTA-CLAVE'); // cámbiala en Propiedades del script
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('enviarRecordatorios').timeBased().everyMinutes(10).create();
}

/* ---------- Utilidades ---------- */
const hoja = n => SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n);
const json = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const pad = n => String(n).padStart(2, '0');
function normalizarHora(valor, zona) {
  if (valor instanceof Date && !isNaN(valor.getTime()))
    return Utilities.formatDate(valor, zona || SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'HH:mm');
  const texto = String(valor == null ? '' : valor).trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(texto)) {
    const fecha = new Date(texto);
    if (!isNaN(fecha.getTime()))
      return Utilities.formatDate(fecha, zona || SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'HH:mm');
  }
  const coincidencia = texto.match(/\b(\d{1,2}):(\d{2})(?::\d{2})?/);
  return coincidencia ? `${pad(Number(coincidencia[1]))}:${coincidencia[2]}` : texto;
}

function leerConfig() {
  const o = {};
  hoja('Config').getDataRange().getValues().slice(1).forEach(f => o[f[0]] = JSON.parse(f[1] || 'null'));
  return { horario: o.horario || {}, bloqueos: o.bloqueos || [] };
}
function escribirConfig(clave, valor) {
  const h = hoja('Config'); const datos = h.getDataRange().getValues();
  for (let i = 1; i < datos.length; i++) if (datos[i][0] === clave) { h.getRange(i + 1, 2).setValue(JSON.stringify(valor)); return; }
  h.appendRow([clave, JSON.stringify(valor)]);
}
function leerReservas() {
  const zona = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  return hoja('Reservas').getDataRange().getValues().slice(1).filter(f => f[0]).map(f => {
    const o = {}; COLS.forEach((c, i) => o[c] = c === 'hora' ? normalizarHora(f[i], zona) : f[i]); return o;
  });
}
function asegurarColumnaPago() {
  const h = hoja('Reservas');
  const columna = COLS.indexOf('pago') + 1;
  const encabezado = h.getRange(1, columna).getValue();
  if (encabezado && encabezado !== 'pago')
    throw new Error('La columna O de Reservas ya está ocupada; revisa la hoja antes de activar el registro de pagos.');
  if (encabezado !== 'pago') {
    h.getRange(1, columna).setValue('pago');
    h.getRange(1, columna, h.getMaxRows()).setNumberFormat('@');
  }
}
function esAdmin(token) { return token && token === PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN'); }
function fechaISO(r) { return `${r.anio}-${pad(r.mes)}-${pad(r.dia)}`; }

/* ---------- API web ---------- */
function doGet(e) {
  const p = e.parameter, a = p.action || 'publico';
  try {
    if (a === 'publico') {
      const cfg = leerConfig();
      const ocupadas = leerReservas().filter(r => r.estado === 'programada').map(r => ({ fecha: fechaISO(r), hora: r.hora }));
      return json({ ok: true, horario: cfg.horario, bloqueos: cfg.bloqueos, ocupadas });
    }
    if (a === 'admin') {
      if (!esAdmin(p.token)) return json({ ok: false, error: 'Clave incorrecta.' });
      asegurarColumnaPago();
      const cfg = leerConfig();
      return json({ ok: true, horario: cfg.horario, bloqueos: cfg.bloqueos, reservas: leerReservas() });
    }
    if (a === 'confirmar' || a === 'cancelar') return respuestaCorreo(a, p.id);
    return json({ ok: false, error: 'Acción desconocida.' });
  } catch (err) { return json({ ok: false, error: String(err) }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.action === 'crearReserva') return json(crearReserva(b.reserva));
    if (!esAdmin(b.token)) return json({ ok: false, error: 'Clave incorrecta.' });
    if (b.action === 'guardarConfig') { escribirConfig('horario', b.horario); escribirConfig('bloqueos', b.bloqueos); return json({ ok: true }); }
    if (b.action === 'cambiarEstado') return json(cambiarEstado(b.id, b.estado));
    if (b.action === 'cambiarPago') return json(cambiarPago(b.id, b.pago));
    if (b.action === 'eliminarCanceladasYNoAsistio') return json(eliminarCanceladasYNoAsistio());
    return json({ ok: false, error: 'Acción desconocida.' });
  } catch (err) { return json({ ok: false, error: String(err) }); }
  finally { lock.releaseLock(); }
}

function crearReserva(r) {
  asegurarColumnaPago();
  if (!Object.prototype.hasOwnProperty.call(PRECIOS_SERVICIO, r.servicio))
    return { ok: false, error: 'El servicio seleccionado no es válido.' };
  const cfg = leerConfig(); const fecha = `${r.anio}-${pad(r.mes)}-${pad(r.dia)}`;
  const diaSemana = new Date(r.anio, r.mes - 1, r.dia).getDay();
  if (cfg.bloqueos.includes(fecha)) return { ok: false, error: 'Ese día no hay servicio. Elige otro.' };
  if (!(cfg.horario[diaSemana] || []).includes(r.hora)) return { ok: false, error: 'Esa hora no está disponible.' };
  if (leerReservas().some(x => x.estado === 'programada' && fechaISO(x) === fecha && x.hora === r.hora))
    return { ok: false, error: 'Alguien acaba de tomar esa hora. Elige otra, ¡hay más espacios!' };
  const id = Utilities.getUuid();
  hoja('Reservas').appendRow([id, r.nombre, r.correo, r.servicio, PRECIOS_SERVICIO[r.servicio], r.dia, r.mes, r.anio, r.hora, 'programada', 'no', '', '', new Date().toISOString(), 'pagado']);
  correoConfirmacion({ id, nombre: r.nombre, correo: r.correo, servicio: r.servicio, dia: r.dia, mes: r.mes, anio: r.anio, hora: r.hora });
  return { ok: true, id };
}

function cambiarEstado(id, estado) {
  const h = hoja('Reservas'); const d = h.getDataRange().getValues();
  for (let i = 1; i < d.length; i++) if (d[i][0] === id) { h.getRange(i + 1, COLS.indexOf('estado') + 1).setValue(estado); return { ok: true }; }
  return { ok: false, error: 'Reserva no encontrada.' };
}

function cambiarPago(id, pago) {
  if (pago !== 'pagado' && pago !== 'fiado')
    return { ok: false, error: 'Estado de pago inválido.' };
  asegurarColumnaPago();
  const h = hoja('Reservas'); const d = h.getDataRange().getValues();
  for (let i = 1; i < d.length; i++) {
    if (d[i][0] === id) {
      h.getRange(i + 1, COLS.indexOf('pago') + 1).setValue(pago);
      return { ok: true };
    }
  }
  return { ok: false, error: 'Reserva no encontrada.' };
}

function eliminarCanceladasYNoAsistio() {
  asegurarColumnaPago();
  const h = hoja('Reservas'); const d = h.getDataRange().getValues();
  let eliminadas = 0;
  for (let i = d.length - 1; i >= 1; i--) {
    if (d[i][COLS.indexOf('estado')] === 'cancelada' || d[i][COLS.indexOf('estado')] === 'no_asistio') {
      h.deleteRow(i + 1);
      eliminadas++;
    }
  }
  return { ok: true, eliminadas };
}

/* ---------- Correos ---------- */
function urlWeb() { return ScriptApp.getService().getUrl(); }

function plantilla(titulo, mensaje, r, conBotones) {
  const base = `${urlWeb()}?id=${r.id}&action=`;
  const botones = conBotones ? `<p>
    <a href="${base}confirmar" style="background:#7c3aed;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Confirmo mi asistencia</a>
    &nbsp;<a href="${base}cancelar" style="background:#eee;color:#111;padding:12px 20px;border-radius:8px;text-decoration:none">Cancelar mi cita</a></p>` : '';
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #ddd;border-radius:12px;overflow:hidden">
    <div style="background:#0b0b0f;color:#fff;padding:18px;font-size:20px;font-weight:bold">${NOMBRE_NEGOCIO}</div>
    <div style="padding:22px"><h2 style="margin-top:0">${titulo}</h2><p>Hola ${r.nombre}, ${mensaje}</p>
    <p><b>${r.servicio}</b><br>📅 ${pad(r.dia)}/${pad(r.mes)}/${r.anio} · 🕒 ${r.hora}</p>${botones}
    <p style="color:#777;font-size:12px">Si cancelas a tiempo, otra persona puede tomar tu espacio. ¡Gracias!</p></div></div>`;
}

function correoConfirmacion(r) {
  MailApp.sendEmail({ to: r.correo, name: NOMBRE_NEGOCIO, subject: `Tu cita en ${NOMBRE_NEGOCIO} quedó agendada ✂️`,
    htmlBody: plantilla('¡Cita agendada!', 'tu cita quedó registrada. Te recordaremos un día antes y una hora antes.', r, true) });
}

/** Se ejecuta cada 10 min por el disparador: recordatorio 1 día antes y 1 hora antes. */
function enviarRecordatorios() {
  const h = hoja('Reservas'); const datos = h.getDataRange().getValues(); const ahora = new Date();
  const zona = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  for (let i = 1; i < datos.length; i++) {
    const r = {}; COLS.forEach((c, k) => r[c] = datos[i][k]);
    r.hora = normalizarHora(r.hora, zona);
    if (r.estado !== 'programada') continue;
    const [hh, mm] = String(r.hora).split(':').map(Number);
    const horas = (new Date(r.anio, r.mes - 1, r.dia, hh, mm) - ahora) / 36e5;
    if (horas <= 24 && horas > 2 && !r.rec24) {
      MailApp.sendEmail({ to: r.correo, name: NOMBRE_NEGOCIO, subject: 'Mañana tienes tu cita · ¿confirmas?',
        htmlBody: plantilla('Tu cita es mañana', 'te esperamos mañana. ¿Nos confirmas o prefieres cancelar?', r, true) });
      h.getRange(i + 1, COLS.indexOf('rec24') + 1).setValue('si');
    } else if (horas <= 1.25 && horas > 0 && !r.rec1) {
      MailApp.sendEmail({ to: r.correo, name: NOMBRE_NEGOCIO, subject: 'Tu cita es en 1 hora ⏰',
        htmlBody: plantilla('Falta 1 hora', 'tu cita es en aproximadamente una hora. ¡Te esperamos!', r, true) });
      h.getRange(i + 1, COLS.indexOf('rec1') + 1).setValue('si');
    }
  }
}

function respuestaCorreo(accion, id) {
  const h = hoja('Reservas'); const d = h.getDataRange().getValues();
  for (let i = 1; i < d.length; i++) if (d[i][0] === id) {
    if (accion === 'confirmar') h.getRange(i + 1, COLS.indexOf('confirmada') + 1).setValue('si');
    else h.getRange(i + 1, COLS.indexOf('estado') + 1).setValue('cancelada');
    const msg = accion === 'confirmar' ? '¡Gracias por confirmar! Te esperamos.' : 'Tu cita fue cancelada. Cuando quieras, reserva de nuevo.';
    return HtmlService.createHtmlOutput(`<div style="font-family:Arial;text-align:center;padding:40px"><h2>${msg}</h2><p>${NOMBRE_NEGOCIO}</p></div>`);
  }
  return HtmlService.createHtmlOutput('<p>No encontramos esa cita.</p>');
}
