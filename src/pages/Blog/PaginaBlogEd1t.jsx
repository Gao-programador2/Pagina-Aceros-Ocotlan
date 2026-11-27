import { Link } from 'react-router-dom';

/**
 * DESHABILITADO por seguridad.
 * El editor de blog vive en Aceros-Ocotlan-Editor (API con allowlist de IP).
 * No enrutar esta página en AppRoutes.
 */
function PaginaBlogEd1t() {
  return (
    <section className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-xl font-bold text-[#1a4789]">Editor no disponible aquí</h1>
      <p className="mt-3 text-sm leading-relaxed text-[#555]">
        La administración del blog se hace solo desde el panel interno protegido. Este sitio
        público es de lectura.
      </p>
      <Link to="/blog" className="mt-6 inline-block text-sm font-medium text-[#1a4789] underline">
        Volver al blog
      </Link>
    </section>
  );
}

export default PaginaBlogEd1t;
