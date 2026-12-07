import { Alert } from '@heroui/react';
import { AnimatePresence, motion } from 'motion/react';
import { alertMotion } from '../lib/motion.js';

/**
 * Alerta de éxito / error con entrada animada.
 * @param {{ error?: string, mensaje?: string }} props
 */
export function FeedbackAlert({ error = '', mensaje = '' }) {
  const texto = error || mensaje;
  const status = error ? 'danger' : 'success';

  return (
    <AnimatePresence mode="wait">
      {texto ? (
        <motion.div key={`${status}-${texto}`} {...alertMotion} className="mb-4 overflow-hidden">
          <Alert status={status}>
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>{texto}</Alert.Title>
            </Alert.Content>
          </Alert>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
