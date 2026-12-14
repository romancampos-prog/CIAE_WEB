// react
import { useState } from 'react';
// propios
import type { EstadoCapturaIndoqc } from '@/features/generar-indoqc/hooks/useCapturaIndoqc';

interface PropsGuiaConsultaIndoqc {
  iq: EstadoCapturaIndoqc;
}

/** Qué poner en INDOQ Central para el mes elegido y dónde pegar la tabla que muestra. */
const GuiaConsultaIndoqc = ({ iq }: PropsGuiaConsultaIndoqc) => {
  const [textoPegado, setTextoPegado] = useState('');
  const { indicador, captura } = iq;
  if (!indicador) return null;

  const pasos: [string, string | undefined][] = [
    ['Menú', indicador.menu],
    ['Tipo de reporte', indicador.tipoReporte],
    ['FechaInicial', captura?.fechaInicial],
    ['FechaFinal', captura?.fechaFinal],
    ['Unidades', indicador.filtroUnidades],
  ];

  return (
    <aside className="iq-guia">
      <h2 className="iq-guia-titulo">Cómo consultarlo en INDOQ Central</h2>
      <dl className="iq-pasos">
        {pasos.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="iq-paso">
            <dt>{etiqueta}</dt>
            <dd>{valor ?? '…'}</dd>
          </div>
        ))}
      </dl>
      <p className="iq-guia-nota">
        Denominador = columna <strong>{indicador.columnaDenominador}</strong>; numerador = columna <strong>{indicador.columnaNumerador}</strong>.
      </p>

      <div className="iq-pegar">
        <label htmlFor="iq-texto-pegado" className="iq-pegar-etiqueta">Pegar la tabla de INDOQC</label>
        <p id="iq-pegar-ayuda" className="iq-pegar-ayuda">
          Selecciona la tabla completa en INDOQC (con sus encabezados), cópiala y pégala aquí: se llenan las unidades solas.
        </p>
        <textarea
          id="iq-texto-pegado"
          className="iq-pegar-texto"
          aria-describedby="iq-pegar-ayuda"
          rows={4}
          value={textoPegado}
          onChange={e => setTextoPegado(e.target.value)}
          placeholder="Unidad   Cve Presupuestal   Solicitudes   …"
        />
        <button
          type="button"
          className="iq-boton iq-boton--secundario"
          disabled={!textoPegado.trim() || iq.leyendoTabla}
          onClick={() => { iq.pegarTabla(textoPegado); setTextoPegado(''); }}
        >
          {iq.leyendoTabla ? 'Leyendo…' : 'Llenar con la tabla'}
        </button>
      </div>
    </aside>
  );
};

export default GuiaConsultaIndoqc;
