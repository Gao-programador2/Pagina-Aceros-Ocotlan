import { Link } from '@heroui/react';
import { Fragment } from 'react';
import { motion } from 'motion/react';

/**
 * Título tipo ruta: Blog / Editor
 * Los segmentos con `href` (URL externa) son clicables.
 *
 * @param {{ segmentos: Array<{ label: string, href?: string }>, className?: string }} props
 */
export function TituloRuta({ segmentos, className = '' }) {
  return (
    <motion.h1
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`flex flex-wrap items-baseline text-xl font-bold leading-tight break-words text-accent sm:text-2xl lg:text-3xl xl:text-4xl ${className}`}
    >
      {segmentos.map((segmento, indice) => {
        const esUltimo = indice === segmentos.length - 1;
        const contenido =
          segmento.href && !esUltimo ? (
            <Link
              href={segmento.href}
              target="_blank"
              rel="noreferrer"
              className="text-accent transition-opacity hover:opacity-70"
            >
              {segmento.label}
            </Link>
          ) : (
            <span>{segmento.label}</span>
          );

        return (
          <Fragment key={`${segmento.label}-${indice}`}>
            {indice > 0 ? (
              <span className="mx-1.5 font-semibold text-accent/70 sm:mx-2" aria-hidden="true">
                /
              </span>
            ) : null}
            {contenido}
          </Fragment>
        );
      })}
    </motion.h1>
  );
}
