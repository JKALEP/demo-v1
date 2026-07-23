// Formato de dinero en soles (PEN), centralizado para que los montos se
// muestren igual en toda la app. Los montos llegan del backend como number.

const formateadorSoles = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** number -> "S/ 1,234.00". */
export function formatearSoles(monto: number): string {
  return formateadorSoles.format(monto);
}
