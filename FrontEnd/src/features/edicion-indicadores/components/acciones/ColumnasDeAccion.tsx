// react
import { useState } from 'react';
// propios
import ModalConfirmarPassword from '@/components/ui/modal/ModalConfirmarPassword';
import { IconoMas, IconoSubir } from '@/components/icons';
import { catalogosEdicionApi } from '@/api/edicion/catalogosEdicionApi';
import { mensajeDeError } from '@/api/cliente/mensajeDeError';
import type { EstadoEditorAcciones } from '@/features/edicion-indicadores/hooks/useEditorAcciones';
import type { ReporteDeAccion } from '@/types/api/edicion/acciones';

interface PropsColumnasDeAccion {
  acciones: EstadoEditorAcciones;
  reporte: ReporteDeAccion;
  iconos: string[];
}

const NOMBRE_ICONO: Record<string, string> = {
  unidad: 'Unidad', calendario: 'Calendario', credencial: 'Credencial', etiqueta: 'Etiqueta', persona: 'Persona', clave: 'Clave',
};
const LETRA = /^[A-Z]{1,3}$/;

/** Las columnas que se guardan de cada fila y guardar una nueva (mejor leyendo su encabezado de un archivo de ejemplo). */
const ColumnasDeAccion = ({ acciones, reporte, iconos }: PropsColumnasDeAccion) => {
  const [abierto, setAbierto] = useState(false);
  const [letra, setLetra] = useState('');
  const [nombre, setNombre] = useState('');
  const [icono, setIcono] = useState('');
  const [etiqueta, setEtiqueta] = useState('');
  const [ejemplo, setEjemplo] = useState<Record<string, string> | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [errorEjemplo, setErrorEjemplo] = useState('');
  const [confirmando, setConfirmando] = useState(false);

  const letras = new Set(reporte.columnas.map(c => c.letra));
  const nombres = new Set(reporte.columnas.map(c => c.nombre));
  const letraLimpia = letra.trim().toUpperCase();
  const nombreLimpio = nombre.trim().replace(/\s+/g, ' ');
  const problema = !letraLimpia || !nombreLimpio ? ''
    : !LETRA.test(letraLimpia) ? `«${letraLimpia}» no es una letra de columna (A, V, AB…).`
    : letras.has(letraLimpia) ? `La columna ${letraLimpia} ya se guarda.`
    : nombres.has(nombreLimpio) ? `Ya hay una columna que se llama «${nombreLimpio}».` : '';
  const delEjemplo = ejemplo?.[letraLimpia];
  const noCoincide = !!ejemplo && !!delEjemplo && delEjemplo.trim() !== nombreLimpio;

  const leerEjemplo = async (archivo: File | undefined) => {
    if (!archivo) return;
    setLeyendo(true); setErrorEjemplo('');
    try {
      const leido = await catalogosEdicionApi.encabezadosDeEjemplo(archivo, reporte.encabezado);
      // Las hojas del reporte traen los mismos encabezados: basta con la primera que tenga
      setEjemplo(Object.values(leido.hojas).find(h => Object.keys(h).length) ?? {});
    } catch (error) {
      setErrorEjemplo(mensajeDeError(error, 'No pude leer ese archivo.'));
    } finally {
      setLeyendo(false);
    }
  };

  const cerrar = () => { setAbierto(false); setLetra(''); setNombre(''); setIcono(''); setEtiqueta(''); };

  return (
    <section className="eia-tarjeta" aria-labelledby={`eia-columnas-${reporte.codigo}`}>
      <header>
        <div>
          <h2 id={`eia-columnas-${reporte.codigo}`}>Columnas que se guardan</h2>
          <p className="ei-nota">De cada fila que pasa, solo estas columnas (encabezados en el renglón {reporte.encabezado}).</p>
        </div>
        <span className="ei-pildora ei-pildora--gris">{reporte.columnas.length}</span>
      </header>

      <div className="eia-tabla">
        {reporte.columnas.map(c => (
          <div key={c.letra} className="eia-columna">
            <b className="eia-letra">{c.letra}</b>
            <span className="eia-columna-nombre">{c.nombre}{c.etiqueta && <small> · se muestra «{c.etiqueta.replace('\n', ' ')}»</small>}</span>
            <span className="eia-marcas">
              {c.esFecha && <span className="ei-pildora ei-pildora--archivo">fecha</span>}
              {c.esClave && <span className="ei-pildora ei-pildora--ftp">clave</span>}
              {c.icono && <span className="ei-pildora ei-pildora--gris">{NOMBRE_ICONO[c.icono] ?? c.icono}</span>}
            </span>
          </div>
        ))}
      </div>

      {!abierto ? (
        <button type="button" className="ei-agregar" onClick={() => setAbierto(true)}><IconoMas tamano={15} /> Guardar una columna nueva</button>
      ) : (
        <div className="eia-formulario">
          <div className="eia-ejemplo">
            <label className="ei-boton ei-chico">
              <IconoSubir tamano={14} /> {leyendo ? 'Leyendo…' : ejemplo ? 'Leer otro archivo' : `Leer encabezados de un ${reporte.codigo}`}
              <input type="file" accept=".xlsx,.xls" hidden onChange={e => { void leerEjemplo(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <span className="ei-nota">Recomendado: así el nombre queda exactamente como en el reporte. El archivo no se guarda.</span>
          </div>
          {errorEjemplo && <p className="ei-error">{errorEjemplo}</p>}
          {ejemplo && (
            <label className="ei-campo"><span className="ei-lab">Columna del archivo de ejemplo</span>
              <select className="ei-inp" value={delEjemplo && !noCoincide ? letraLimpia : ''} onChange={e => { setLetra(e.target.value); setNombre(ejemplo[e.target.value] ?? ''); }}>
                <option value="">Elige una columna…</option>
                {Object.entries(ejemplo).filter(([l, n]) => n && !letras.has(l)).map(([l, n]) => <option key={l} value={l}>{l} · {n}</option>)}
              </select></label>
          )}

          <div className="eia-dos eia-dos--letra">
            <label className="ei-campo"><span className="ei-lab">Letra</span>
              <input className="ei-inp ei-letra" value={letra} maxLength={3} onChange={e => setLetra(e.target.value)} placeholder="E" /></label>
            <label className="ei-campo"><span className="ei-lab">Nombre (igual que el encabezado)</span>
              <input className="ei-inp" value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Delegación" /></label>
          </div>
          <div className="eia-dos">
            <label className="ei-campo"><span className="ei-lab">Ícono en la tarjeta (opcional)</span>
              <select className="ei-inp" value={icono} onChange={e => setIcono(e.target.value)}>
                <option value="">Documento (el de siempre)</option>
                {iconos.map(i => <option key={i} value={i}>{NOMBRE_ICONO[i] ?? i}</option>)}
              </select></label>
            <label className="ei-campo"><span className="ei-lab">Se muestra como (opcional)</span>
              <input className="ei-inp" value={etiqueta} maxLength={40} onChange={e => setEtiqueta(e.target.value)} placeholder={nombreLimpio || 'Igual que el nombre'} /></label>
          </div>

          {problema && <p className="ei-error">{problema}</p>}
          {noCoincide && <p className="ei-error">En el archivo de ejemplo la columna {letraLimpia} dice «{delEjemplo}», no «{nombreLimpio}». Si no coincide, la extracción de esa unidad falla.</p>}
          {!ejemplo && nombreLimpio && !problema && <p className="ei-aviso ei-aviso--aviso">Revisa que «{nombreLimpio}» sea exactamente el encabezado de la columna {letraLimpia || '?'} del {reporte.codigo}: si no coincide, la extracción de esa unidad falla.</p>}
          <p className="ei-nota">Se guarda desde la próxima extracción; los meses ya extraídos no cambian.</p>
          <div className="eia-acciones">
            <button type="button" className="ei-boton" onClick={cerrar}>Cancelar</button>
            <button type="button" className="ei-boton ei-boton--principal" disabled={!letraLimpia || !nombreLimpio || !!problema || noCoincide} onClick={() => setConfirmando(true)}>
              Guardar columna {LETRA.test(letraLimpia) ? letraLimpia : ''}
            </button>
          </div>
        </div>
      )}

      <ModalConfirmarPassword
        isOpen={confirmando}
        titulo={`Guardar la columna ${letraLimpia} en ${reporte.codigo}`}
        subtitulo={`«${nombreLimpio}». Escribe tu contraseña de admin para guardar el cambio en el mapeo de Acciones.`}
        enviando={acciones.agregarColumna.isPending}
        error={acciones.agregarColumna.isError ? mensajeDeError(acciones.agregarColumna.error) : ''}
        color="#0b5445"
        confirmLabel="Guardar"
        onClose={() => { setConfirmando(false); acciones.agregarColumna.reset(); }}
        onConfirm={password => acciones.agregarColumna.mutate(
          { reporte: reporte.codigo, letra: letraLimpia, nombre: nombreLimpio, icono: icono || null, etiqueta: etiqueta.trim() || null, password },
          { onSuccess: () => { setConfirmando(false); cerrar(); } },
        )}
      />
    </section>
  );
};

export default ColumnasDeAccion;
