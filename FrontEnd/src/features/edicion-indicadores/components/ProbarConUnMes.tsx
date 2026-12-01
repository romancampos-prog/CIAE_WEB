// react
import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
// propios
import { edicionIndicadoresApi } from '@/api/edicion/edicionIndicadoresApi';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { BloqueIndicador, UnidadProbada } from '@/types/api/edicion/edicion';
import { IconoCerrar } from '@/components/icons';
import { MESES_LARGOS_ARR } from '@/features/indicadores';
import { aniosHastaHoy, anioDelMesAnterior } from '@/utils/anios';

interface Props {
  clave: string;
  carpeta: string;
  borrador: BloqueIndicador;
  onCerrar: () => void;
}

const numero = (valor: number | null | undefined) => (valor === null || valor === undefined ? '—' : valor.toLocaleString('es-MX'));
const cambio = (u: UnidadProbada) => !!u.guardado && (u.guardado.resultado !== u.resultado || u.guardado.color !== u.color);

/**
 * Corre lo editado con un mes del FTP sin guardar nada (los mismos pasos de Generar) y lo pone junto a lo
 * que ya está generado de ese mes: así se ve el efecto de un cambio antes de guardarlo.
 */
const ProbarConUnMes = ({ clave, carpeta, borrador, onCerrar }: Props) => {
  const mesAnterior = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).getMonth() + 1;
  const [ano, setAno] = useState(anioDelMesAnterior());
  const [mes, setMes] = useState(mesAnterior);
  const [soloCambios, setSoloCambios] = useState(false);
  const prueba = useMutation({ mutationFn: () => edicionIndicadoresApi.probar(clave, carpeta, borrador, ano, mes) });
  const datos = prueba.data?.data;
  const unidades = (datos?.unidades ?? []).filter(u => !soloCambios || cambio(u));
  const restricciones = Object.values(datos?.restricciones ?? {});

  const probar = (e: FormEvent) => { e.preventDefault(); prueba.mutate(); };

  return (
    <div className="ei-capa" onClick={e => e.target === e.currentTarget && !prueba.isPending && onCerrar()}>
      <div className="ei-modal ei-modal--ancho" role="dialog" aria-modal="true" aria-labelledby="ei-probar-t">
        <div className="ei-modal-cab">
          <h2 id="ei-probar-t">Probar {clave} con un mes</h2>
          <button type="button" className="ei-x" onClick={onCerrar} aria-label="Cerrar" disabled={prueba.isPending}><IconoCerrar tamano={16} /></button>
        </div>
        <div className="ei-modal-cuerpo">
          <form className="ei-frase" onSubmit={probar}>
            Con
            <select className="ei-inp ei-auto" value={mes} aria-label="Mes" onChange={e => setMes(Number(e.target.value))}>
              {MESES_LARGOS_ARR.map((nombre, i) => <option key={nombre} value={i + 1}>{nombre}</option>)}
            </select>
            de
            <select className="ei-inp ei-auto" value={ano} aria-label="Año" onChange={e => setAno(Number(e.target.value))}>
              {aniosHastaHoy(2).map(a => <option key={a} value={a}>{a}</option>)}
            </select>
            <button type="submit" className="ei-boton ei-boton--principal ei-chico" disabled={prueba.isPending}>{prueba.isPending ? 'Leyendo el FTP…' : 'Probar'}</button>
          </form>
          <p className="ei-ayuda">Lee los reportes del FTP de las unidades como Generar (tarda lo mismo) y no guarda nada: ni el mapeo ni BD_CIAE.</p>

          {prueba.isError && <p className="ei-error">{mensajeDeError(prueba.error, 'No se pudo probar')}</p>}

          {datos && (
            <>
              <p className={`ei-aviso ${datos.hayGuardado && datos.cambian ? 'ei-aviso--aviso' : 'ei-aviso--ok'}`}>{prueba.data?.message}</p>

              {restricciones.length > 0 && (
                <details className="ei-avanzado" open>
                  <summary>Avisos de la extracción ({restricciones.length})</summary>
                  <ul className="ei-lista-cambios">
                    {restricciones.map(r => (
                      <li key={r.nombreError}><b>{r.nombreError}</b> · {Object.keys(r.unidades).length} unidad(es): {Object.keys(r.unidades).slice(0, 6).join(', ')}{Object.keys(r.unidades).length > 6 ? '…' : ''}
                        <br /><span className="ei-nota">{Object.values(r.unidades)[0]?.[0]?.ruta}</span></li>
                    ))}
                  </ul>
                </details>
              )}

              {datos.hayGuardado && (
                <label className="ei-check"><input type="checkbox" checked={soloCambios} onChange={e => setSoloCambios(e.target.checked)} /> Solo las unidades que cambian ({datos.cambian})</label>
              )}
              <div className="ei-tabla-scroll">
                <table className="ei-tabla-prueba">
                  <thead>
                    <tr>
                      <th>Unidad</th>
                      {datos.hayGuardado && <th>Generado hoy</th>}
                      <th>Con lo editado</th>
                      <th>Numerador / denominador</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unidades.map(u => (
                      <tr key={u.unidad} className={cambio(u) ? 'ei-fila-cambia' : undefined}>
                        <td>{u.unidad}</td>
                        {datos.hayGuardado && <td><span className={`ei-punto ei-punto--${(u.guardado?.color ?? 'Gris').toLowerCase()}`} />{numero(u.guardado?.resultado)}</td>}
                        <td><span className={`ei-punto ei-punto--${u.color.toLowerCase()}`} />{numero(u.resultado)}{u.errorCalculo && <span className="ei-nota"> · {u.errorCalculo}</span>}</td>
                        <td className="ei-nota">{numero(u.numerador)} / {numero(u.denominador)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        <div className="ei-modal-pie">
          <button type="button" className="ei-boton" onClick={onCerrar} disabled={prueba.isPending}>Cerrar</button>
        </div>
      </div>
    </div>
  );
};

export default ProbarConUnMes;
