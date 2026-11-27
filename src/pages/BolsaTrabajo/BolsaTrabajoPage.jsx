import { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { apiFetch } from '../../config/api.js';

const AZUL = '#1a4789';

const UBICACIONES = [
  'Jalisco',
  'Michoacán',
  'Nayarit',
  'Yucatán',
  'Nuevo León',
  'Baja California',
  'Coahuila',
];

const PUESTOS = [
  'Ventas',
  'Almacén',
  'Chofer / Operador',
  'Administración',
  'Recursos Humanos',
  'Atención a clientes',
  'Sistemas',
  'Operaciones',
  'Compras',
  'Otro',
];

const SELECT_CLASES =
  'h-12 w-full appearance-none rounded-xl border-0 bg-white py-2.5 pl-4 pr-12 text-sm font-medium text-[#1a4789] shadow-sm outline-none transition-shadow focus:ring-2 focus:ring-white/60 sm:h-14 sm:rounded-2xl sm:pl-5 sm:pr-14 sm:text-base';

function formatearSueldo(valor) {
  if (!valor) return null;
  const n = Number(String(valor).replace(/[^\d.]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return String(valor);
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(n);
}

/**
 * Bolsa de Trabajo: hero de búsqueda + resultados (lectura VPN MongoDB).
 */
function BolsaTrabajoPage() {
  const [ubicacion, setUbicacion] = useState('');
  const [puesto, setPuesto] = useState('');
  const [vacantes, setVacantes] = useState([]);
  const [buscado, setBuscado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const alBuscar = async (evento) => {
    evento.preventDefault();
    setCargando(true);
    setError('');
    setBuscado(true);

    try {
      const params = new URLSearchParams();
      if (ubicacion) params.set('ubicacion', ubicacion);
      if (puesto) params.set('puesto', puesto);
      const qs = params.toString();
      const data = await apiFetch(`/api/bolsa/vacantes${qs ? `?${qs}` : ''}`);
      setVacantes(Array.isArray(data) ? data : []);
    } catch (err) {
      setVacantes([]);
      const payload = err?.payload;
      if (payload) {
        console.error('[BolsaTrabajoPage] Mongo/VPN no disponible:', {
          code: payload.code,
          causa: payload.causa,
          detalle: payload.detalle,
          target: payload.target,
          lastErrorAt: payload.lastErrorAt,
        });
      } else {
        console.error('[BolsaTrabajoPage] error de búsqueda:', err);
      }
      setError(err?.message || 'No se pudieron cargar las vacantes.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <>
      <section className="relative -mt-[7.5rem] flex min-h-[78svh] flex-col overflow-hidden text-white md:-mt-32 md:min-h-[70vh]">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(160deg, #0d2f66 0%, ${AZUL} 45%, #163a70 100%)`,
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 20% 30%, rgba(255,255,255,0.12), transparent 55%), radial-gradient(ellipse 70% 50% at 85% 70%, rgba(0,0,0,0.25), transparent 50%)',
          }}
          aria-hidden="true"
        />

        <div className="relative flex flex-1 flex-col items-center justify-center px-4 pb-10 pt-[8.5rem] text-center sm:px-6 sm:pb-12 sm:pt-44 md:pt-48 lg:pt-52">
          <h1 className="max-w-4xl text-3xl font-bold leading-tight drop-shadow-md sm:text-4xl lg:text-5xl xl:text-[3.25rem]">
            Sé parte de la familia Aceros Ocotlán
          </h1>
          <p className="mt-3 text-base font-normal text-white/95 sm:mt-4 sm:text-lg lg:text-xl">
            Encuentra el trabajo ideal
          </p>

          <form
            onSubmit={alBuscar}
            className="mt-8 flex w-full max-w-4xl flex-col items-stretch gap-3 sm:mt-10 sm:flex-row sm:items-center sm:justify-center sm:gap-3 lg:gap-4"
          >
            <label className="relative min-w-0 flex-1 text-left">
              <span className="sr-only">Selecciona la ubicación</span>
              <select
                value={ubicacion}
                onChange={(e) => setUbicacion(e.target.value)}
                className={SELECT_CLASES}
                aria-label="Selecciona la ubicación"
              >
                <option value="">Selecciona la Ubicación</option>
                {UBICACIONES.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </select>
              <span
                className="pointer-events-none absolute inset-y-0 right-0 flex w-11 items-center justify-center border-l border-[#d8dee8] text-[#1a4789] sm:w-12"
                aria-hidden="true"
              >
                <ChevronDown size={20} strokeWidth={2} />
              </span>
            </label>

            <label className="relative min-w-0 flex-1 text-left">
              <span className="sr-only">Buscar por puesto</span>
              <select
                value={puesto}
                onChange={(e) => setPuesto(e.target.value)}
                className={SELECT_CLASES}
                aria-label="Buscar por puesto"
              >
                <option value="">Buscar por puesto</option>
                {PUESTOS.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </select>
              <span
                className="pointer-events-none absolute inset-y-0 right-0 flex w-11 items-center justify-center border-l border-[#d8dee8] text-[#1a4789] sm:w-12"
                aria-hidden="true"
              >
                <ChevronDown size={20} strokeWidth={2} />
              </span>
            </label>

            <button
              type="submit"
              aria-label="Buscar vacantes"
              disabled={cargando}
              className="flex h-12 w-full shrink-0 items-center justify-center rounded-xl bg-white text-[#1a4789] shadow-sm transition-colors hover:bg-white/90 disabled:opacity-60 sm:h-14 sm:w-14 sm:rounded-2xl"
            >
              <Search size={22} strokeWidth={2.25} />
            </button>
          </form>
        </div>

        <div className="relative z-10 w-full bg-black/55 backdrop-blur-[2px]">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-6 sm:py-6 lg:px-8">
            <p className="max-w-3xl text-left text-sm leading-relaxed text-white/95 sm:text-[15px]">
              <span className="font-bold">
                ¿La vacante que requieres no está disponible?
              </span>{' '}
              No te preocupes, puedes enviarnos tus datos y participar en nuestra base de
              datos; en cuanto tengamos una vacante compatible con tus habilidades te
              contactaremos.
            </p>
            <button
              type="button"
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-white px-7 py-2.5 text-sm font-bold text-[#1a4789] shadow-sm transition-colors hover:bg-white/90 sm:px-8 sm:py-3 sm:text-base"
            >
              Envía tu C.V.
            </button>
          </div>
        </div>
      </section>

      {buscado ? (
        <section className="bg-[#f4f6f9] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-xl font-bold text-[#1a4789] sm:text-2xl">
              Resultados de búsqueda
            </h2>

            {cargando ? (
              <p className="mt-4 text-sm text-[#5a6a7e]">Buscando vacantes…</p>
            ) : null}

            {error ? (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            {!cargando && !error && vacantes.length === 0 ? (
              <p className="mt-4 text-sm text-[#5a6a7e]">
                No hay vacantes con esos filtros por ahora.
              </p>
            ) : null}

            {!cargando && vacantes.length > 0 ? (
              <ul className="mt-6 space-y-4">
                {vacantes.map((v) => {
                  const sueldo = formatearSueldo(v.sueldo);
                  return (
                    <li
                      key={v._id || `${v.titulo}-${v.puesto}-${v.ubicacion}`}
                      className="border-b border-[#d8dee8] pb-4 last:border-0"
                    >
                      <h3 className="text-lg font-bold text-[#1a4789]">
                        {v.titulo || v.puesto || 'Vacante'}
                      </h3>
                      <p className="mt-1 text-sm text-[#5a6a7e]">
                        {[v.puesto, v.ubicacion, sueldo].filter(Boolean).join(' · ')}
                      </p>
                      {v.descripcion ? (
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#333]">
                          {v.descripcion}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}
    </>
  );
}

export default BolsaTrabajoPage;
