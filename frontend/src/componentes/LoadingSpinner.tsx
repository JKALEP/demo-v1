interface Props {
  /** Texto opcional al lado del spinner. */
  texto?: string;
  tamaño?: 'sm' | 'md' | 'lg';
  /** Si es true, centra el spinner en un contenedor de al menos 400px de alto. */
  fullPage?: boolean;
}

const TAMAÑOS: Record<NonNullable<Props['tamaño']>, string> = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-9 w-9 border-[3px]',
};

export default function LoadingSpinner({ texto, tamaño = 'md', fullPage = false }: Props) {
  const contenido = (
    <div className="inline-flex items-center gap-3">
      <span
        role="status"
        aria-label={texto ?? 'Cargando'}
        className={`${TAMAÑOS[tamaño]} animate-spin rounded-full border-slate-200 border-t-teal-600`}
      />
      {texto && <span className="text-sm text-slate-500">{texto}</span>}
    </div>
  );

  if (fullPage) {
    return <div className="flex min-h-[400px] items-center justify-center">{contenido}</div>;
  }
  return contenido;
}
