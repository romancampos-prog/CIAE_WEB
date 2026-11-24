// propios
import type { PropsIcono } from './tipos';

// Editor de indicadores: qué hacer (cambiar / agregar / ruta) y de dónde sale cada lado del indicador.

const Base = ({ tamano = 18, children, ...props }: PropsIcono) => (
  <svg width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} aria-hidden="true" {...props}>
    {children}
  </svg>
);

export const IconoLapiz = (props: PropsIcono) => (
  <Base {...props}><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></Base>
);

export const IconoMas = (props: PropsIcono) => (
  <Base {...props}><path d="M12 5v14M5 12h14"/></Base>
);

export const IconoRuta = (props: PropsIcono) => (
  <Base {...props}><path d="M12 3v18"/><path d="M5 6h11l3 3-3 3H5z"/></Base>
);

export const IconoHojaEnBlanco = (props: PropsIcono) => (
  <Base {...props}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></Base>
);

export const IconoFuenteFtp = (props: PropsIcono) => (
  <Base {...props}><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></Base>
);

export const IconoFuenteArchivo = (props: PropsIcono) => (
  <Base {...props}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></Base>
);

export const IconoFuentePoblacion = (props: PropsIcono) => (
  <Base {...props}><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.3A5 5 0 0 1 21 19"/></Base>
);

export const IconoFuenteCaptura = (props: PropsIcono) => (
  <Base {...props}><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/></Base>
);

export const IconoSinFuente = (props: PropsIcono) => (
  <Base {...props}><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></Base>
);
