// Paleta categórica para identificar sedes por color, consistente en TODA la app.
// Cualquier página (Gantt, y las que vengan) debe pedir el color por aquí, para
// que una sede tenga SIEMPRE el mismo color (p. ej. UTP siempre igual).
//
// Los 14 colores fueron validados con el script de la skill `dataviz`
// (validate_palette.js, modo light sobre superficie clara): pasan la banda de
// luminosidad, el piso de croma, la separación CVD (peor par adyacente ΔE 9.1,
// objetivo ≥8) y el piso de visión normal (16.7, ≥15). El color NUNCA es el
// único canal de identidad: cada celda ocupada lleva tooltip con el nombre de
// la sede y siempre se muestra una leyenda color→sede.
export const PALETA_SEDES = [
  '#2a78d6', // azul
  '#eb6834', // naranja
  '#1baf7a', // aqua
  '#eda100', // ámbar
  '#e87ba4', // rosa
  '#008300', // verde
  '#4a3aa7', // violeta
  '#e34948', // rojo
  '#0d9488', // teal oscuro
  '#9333ea', // púrpura
  '#65a30d', // lima
  '#0284c7', // celeste
  '#b45309', // marrón
  '#db2777', // magenta
] as const;

/**
 * Color fijo de una sede a partir de su `id` (identidad estable en la BD).
 * Se usa el id — no la posición en un array, que cambia según los datos del mes —
 * para que el color sea el mismo en cualquier pantalla y con cualquier filtro.
 * Con 14 sedes (ids 1–14) y 14 colores el mapeo es 1:1; si hubiera más sedes
 * que colores, el módulo hace que se repitan (ampliar la paleta lo resuelve).
 */
export function colorDeSede(sedeId: number): string {
  const indice = ((sedeId - 1) % PALETA_SEDES.length + PALETA_SEDES.length) % PALETA_SEDES.length;
  return PALETA_SEDES[indice];
}
