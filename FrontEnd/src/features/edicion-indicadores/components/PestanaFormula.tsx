// react
import { useState } from 'react';
// propios
import type { BloqueIndicador, Operacion } from '@/types/api/edicion/edicion';
import { armarFormulaSencilla, ejemploDeFormula, leerFormulaSencilla, reportesFtp, tipoDeFuente, type Lado } from '@/features/edicion-indicadores/utils/edicionIndicador';

interface Props {
  indicador: BloqueIndicador;
  onCambiar: (receta: (b: BloqueIndicador) => void) => void;
}

const TIPOS_DE_RESULTADO: [string, string][] = [
  ['100', 'Porcentaje (× 100)'], ['1000', 'Tasa por 1,000 (× 1,000)'], ['10000', 'Tasa por 10,000 (× 10,000)'], ['100000', 'Tasa por 100,000 (× 100,000)'], ['1', 'Sin multiplicar'],
];
const OPERACION_INICIAL: Operacion = { numerador: 'numerador', denominador: 'denominador', resultado: armarFormulaSencilla('100', '2') };

/** Resultado = numerador ÷ denominador × factor, con sus decimales; una fórmula especial se escribe a mano. */
const PestanaFormula = ({ indicador, onCambiar }: Props) => {
  const operacion = indicador.reporte?.operacion ?? OPERACION_INICIAL;
  const sencilla = leerFormulaSencilla(operacion.resultado);
  const [aMano, setAMano] = useState(!sencilla);

  const nombreDe = (lado: Lado) => {
    const bloque = indicador.reporte?.[lado];
    if (tipoDeFuente(bloque) === 'ftp') { const codigos = Object.keys(reportesFtp(bloque ?? {})); return codigos.join(' + ') || 'Reporte del FTP'; }
    return ({ archivo: 'Archivo que subo', poblacion: 'Población InfoSalud', captura: 'Captura manual', censo: 'Censo DM', ftp: '' } as const)[tipoDeFuente(bloque)];
  };
  const cambiar = (receta: (o: Operacion) => void) => onCambiar(b => {
    b.reporte = { ...(b.reporte ?? {}) };
    const o = { ...(b.reporte.operacion ?? OPERACION_INICIAL) };
    receta(o); b.reporte.operacion = o;
  });

  return (
    <div className="ei-panel">
      <div className="ei-paso"><b>1</b>Cómo se calcula el resultado</div>
      <div className="ei-ecuacion">
        <span className="ei-caja">Numerador<small>{nombreDe('numerador')}</small></span>
        <span className="ei-operador">÷</span>
        <span className="ei-caja">Denominador<small>{nombreDe('denominador')}</small></span>
        {!aMano && sencilla && sencilla.factor !== '1' && <><span className="ei-operador">×</span><span className="ei-caja">{Number(sencilla.factor).toLocaleString('es-MX')}</span></>}
      </div>

      {aMano || !sencilla ? (
        <>
          <p className="ei-aviso ei-aviso--aviso">Esta fórmula es especial y se escribe a mano.</p>
          {(['numerador', 'denominador', 'resultado'] as const).map(k => (
            <label key={k} className="ei-campo"><span className="ei-lab">{k === 'resultado' ? 'Resultado' : `Cómo se arma el ${k}`}</span>
              <input className="ei-inp ei-mono" value={operacion[k] ?? ''} onChange={e => cambiar(o => { o[k] = e.target.value; })} /></label>
          ))}
          {sencilla && <button type="button" className="ei-boton ei-chico ei-alinear-inicio" onClick={() => setAMano(false)}>Volver a la forma sencilla</button>}
        </>
      ) : (
        <>
          <div className="ei-dos-col">
            <label className="ei-campo"><span className="ei-lab">Tipo de resultado</span>
              <select className="ei-inp" value={sencilla.factor} onChange={e => cambiar(o => { o.resultado = armarFormulaSencilla(e.target.value, sencilla.decimales); })}>
                {TIPOS_DE_RESULTADO.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select></label>
            <label className="ei-campo"><span className="ei-lab">Decimales</span>
              <select className="ei-inp" value={sencilla.decimales} onChange={e => cambiar(o => { o.resultado = armarFormulaSencilla(sencilla.factor, e.target.value); })}>
                {['0', '1', '2', '3'].map(d => <option key={d} value={d}>{d}</option>)}
              </select></label>
          </div>
          <button type="button" className="ei-boton-texto ei-alinear-inicio" onClick={() => setAMano(true)}>Necesito una fórmula especial (escribirla a mano)</button>
        </>
      )}
      <p className="ei-aviso ei-aviso--info">Ejemplo: si el numerador es 37 y el denominador 54,812, el resultado es <b>{ejemploDeFormula(operacion.resultado)}</b>.</p>
    </div>
  );
};

export default PestanaFormula;
