// Helpers de fechas. El backend manda fechas como ISO en medianoche UTC
// (p. ej. "2026-07-22T00:00:00.000Z"). Trabajamos siempre con la parte UTC
// para evitar que el huso horario del navegador corra el día.

/** ISO del backend -> "YYYY-MM-DD" (para inputs type="date" y comparaciones). */
export function aValorInput(iso: string): string {
  return iso.slice(0, 10);
}

/** ISO del backend -> "DD/MM/YYYY" (para mostrar al usuario). */
export function formatearFecha(iso: string): string {
  const [anio, mes, dia] = iso.slice(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
}

/** Días inclusivos entre dos fechas ISO (ambos extremos cuentan). */
export function diasEntre(inicioIso: string, finIso: string): number {
  const MS_POR_DIA = 1000 * 60 * 60 * 24;
  const inicio = new Date(inicioIso.slice(0, 10)).getTime();
  const fin = new Date(finIso.slice(0, 10)).getTime();
  return Math.round((fin - inicio) / MS_POR_DIA) + 1;
}

/** "YYYY-MM-DD" de hoy (para valores por defecto de los inputs de fecha). */
export function hoyValorInput(): string {
  return new Date().toISOString().slice(0, 10);
}

const MESES_CORTOS = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

/** "YYYY-MM" -> "Jul 26" (etiqueta compacta para ejes/columnas de mes). */
export function formatearMesCorto(mes: string): string {
  const [anio, m] = mes.split('-');
  return `${MESES_CORTOS[Number(m) - 1]} ${anio.slice(2)}`;
}
