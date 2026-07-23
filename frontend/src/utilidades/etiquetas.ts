import type { TipoMantenimiento, Modalidad } from '../tipos';

// Textos legibles para los valores tipo enum del backend, centralizados para
// que se muestren igual en toda la app.

export const etiquetaTipoMantenimiento: Record<TipoMantenimiento, string> = {
  PREVENTIVO: 'Preventivo',
  CORRECTIVO: 'Correctivo',
};

export const etiquetaModalidad: Record<Modalidad, string> = {
  CONTRATO: 'Contrato',
  POST_VENTA: 'Post-venta',
};
