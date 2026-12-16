import { NavLink } from 'react-router-dom'
import { usePipeline } from '@/features/dengue/context/PipelineContext';
// propios
import { IconoChevronIzquierda } from '@/components/icons';
import { useRol } from '@/features/auth';

const NAV = [
  { to: '/CIAE/Epidemiologia/dengue',                  icono: '📂', label: 'Carga de datos',   bloqueable: false, soloEdicion: true },
  { to: '/CIAE/Epidemiologia/dengue/canal',            icono: '📊', label: 'Canal endémico',   bloqueable: true  },
  { to: '/CIAE/Epidemiologia/dengue/mapa/residencia',  icono: '🗺️', label: 'Mapa residencia',  bloqueable: true  },
  { to: '/CIAE/Epidemiologia/dengue/mapa/unidad',      icono: '🗺️', label: 'Mapa unidad',      bloqueable: true  },
  { to: '/CIAE/Epidemiologia/dengue/mapa/confirmados', icono: '🗺️', label: 'Mapa confirmados', bloqueable: true  },
  { to: '/CIAE/Epidemiologia/dengue/alertas',          icono: '⚠️', label: 'Alertas SisCep',   bloqueable: true  },
  { to: '/CIAE/Epidemiologia/dengue/duplicados',       icono: '⧉',  label: 'Duplicados',       bloqueable: true  },
]

/**
 * Sidebar de navegación del módulo Epidemiología.
 * Soporta modo colapsado (solo iconos). Deshabilita las rutas de reporte
 * mientras el pipeline está en ejecución para evitar lecturas de datos parciales.
 */
export default function DengueSidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { estado } = usePipeline()
  const corriendo  = !!estado?.corriendo
  const { puedeEditarEpi } = useRol()
  // Quien solo ve Dengue no tiene Carga de datos (subir bases y correr el pipeline)
  const opciones = NAV.filter(o => puedeEditarEpi || !o.soloEdicion)

  // En mobile el sidebar es un overlay: se cierra solo al elegir un módulo
  const cerrarSiMobile = () => {
    if (!collapsed && typeof window !== 'undefined' && window.innerWidth <= 768) onToggle()
  }

  return (
    <nav className={`epi-sidebar${collapsed ? ' epi-sidebar--collapsed' : ''}`}>

      <button className="epi-sidebar-toggle" onClick={onToggle} title={collapsed ? 'Expandir' : 'Colapsar'}>
        <IconoChevronIzquierda style={{ transition: 'transform 0.3s', transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)' }} />
      </button>

      {!collapsed && (
        <div className="epi-sidebar-label">Módulos</div>
      )}

      <div className="epi-nav-list">
        {opciones.map(({ to, icono, label, bloqueable }) => {
          const deshabilitado = bloqueable && corriendo

          if (deshabilitado) {
            return (
              <div
                key={to}
                className="epi-nav-link"
                title={collapsed ? label : 'Pipeline en ejecución…'}
                style={{
                  opacity: 0.38,
                  cursor: 'not-allowed',
                  pointerEvents: 'none',
                  userSelect: 'none',
                }}
              >
                <span className="epi-nav-icon">{icono}</span>
                {!collapsed && <span className="epi-nav-text">{label}</span>}
              </div>
            )
          }

          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/CIAE/Epidemiologia/dengue'}
              className={({ isActive }) => `epi-nav-link${isActive ? ' active' : ''}`}
              title={collapsed ? label : ''}
              onClick={cerrarSiMobile}
            >
              <span className="epi-nav-icon">{icono}</span>
              {!collapsed && <span className="epi-nav-text">{label}</span>}
            </NavLink>
          )
        })}
      </div>

      {corriendo && !collapsed && (
        <div style={{
          margin: '8px 10px 0',
          padding: '8px 10px',
          borderRadius: 10,
          background: 'rgba(var(--oro-rgb),0.1)',
          border: '1px solid rgba(var(--oro-rgb),0.25)',
          fontSize: 10,
          color: 'var(--oro-texto)',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}>
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--epi-dorado)',
            animation: 'epi-pulse 1.5s ease infinite',
            flexShrink: 0,
          }} />
          Pipeline en ejecución…
        </div>
      )}

    </nav>
  )
}
