// react
import { useEffect, useState } from 'react';

// Adorno del panel del login: no representa datos.
const BARRAS = [40, 62, 54, 88, 80, 112, 104, 146];
const PUNTOS = [[70, 128], [140, 140], [210, 96], [280, 108], [350, 70], [420, 82], [500, 30]];
const LINEA = [[0, 150], ...PUNTOS].map(punto => punto.join(',')).join(' ');

// La línea tarda TRAZO en dibujarse; barras y puntos aparecen conforme pasa por ellos.
const INICIO = 0.6;
const TRAZO = 2.8;
// Debe durar lo mismo que la animación cl-ciclo de login.css.
const CICLO_MS = 9000;

const GraficaDecorativa = () => {
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    const reloj = setInterval(() => setVuelta(anterior => anterior + 1), CICLO_MS);
    return () => clearInterval(reloj);
  }, []);

  return (
    <div className="cl-grafica" aria-hidden="true">
      {/* Al cambiar la key se vuelve a montar y las animaciones CSS empiezan de nuevo. */}
      <svg key={vuelta} width="100%" height="100%" viewBox="-10 0 520 190" preserveAspectRatio="xMidYMax meet">
        {BARRAS.map((alto, i) => (
          <rect key={alto} className="cl-barra" style={{ animationDelay: `${INICIO + (TRAZO * i) / BARRAS.length}s` }} x={18 + i * 62} y={180 - alto} width="26" height={alto} rx="6" />
        ))}
        <polyline className="cl-traza" style={{ animationDelay: `${INICIO}s`, animationDuration: `${TRAZO}s` }} points={LINEA} pathLength={1} />
        {PUNTOS.map(([x, y], i) => (
          <circle key={x} className="cl-punto" style={{ animationDelay: `${INICIO + (TRAZO * (i + 1)) / PUNTOS.length}s` }} cx={x} cy={y} r="5" />
        ))}
      </svg>
    </div>
  );
};

export default GraficaDecorativa;
