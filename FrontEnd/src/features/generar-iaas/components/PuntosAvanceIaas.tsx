// propios
import type { EstadoGenerarIaas } from '@/features/generar-iaas/hooks/useGenerarIaas';

const ETIQUETA = { completa: 'Completa', capturando: 'Por guardar', parcial: 'Incompleta', vacia: 'Sin entregar' };

/** Los 6 datos de una unidad (su Excel y 5 denominadores) como puntos, y en qué va. */
const PuntosAvanceIaas = ({ iaas, unidad }: { iaas: EstadoGenerarIaas; unidad: string }) => {
  const { estado, faltan, puntos } = iaas.avanceUnidad(unidad);
  const conCuenta = (estado === 'capturando' || estado === 'parcial') && faltan > 0;
  return (
    <div className="ia-avance">
      <span className={`ia-estado ia-estado--${estado}`}>{conCuenta ? `Faltan ${faltan}` : ETIQUETA[estado]}</span>
      <span className="ia-puntos" aria-hidden="true">
        {puntos.map((p, i) => <i key={i} className={`ia-punto ia-punto--${p}`} />)}
      </span>
    </div>
  );
};

export default PuntosAvanceIaas;
