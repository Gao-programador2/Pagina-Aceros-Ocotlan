import { Button, Card, Input, Label, Surface, TextField } from '@heroui/react';
import { Download, Eye, FileText, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { FeedbackAlert } from '../../components/FeedbackAlert.jsx';
import { TituloRuta } from '../../components/TituloRuta.jsx';
import { listContainer, listItem, pageFade } from '../../lib/motion.js';

const BOLSA_PUBLICA = String(import.meta.env.VITE_PUBLIC_BOLSA_URL || '').replace(/\/$/, '');
const STORAGE_KEY = 'aceros-editor-bolsa-cvs';

function leerCvsGuardados() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function formatearFecha(valor) {
  if (!valor) return '—';
  try {
    return new Date(valor).toLocaleString('es-MX', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

function valorCampo(valor) {
  const texto = String(valor ?? '').trim();
  return texto || '—';
}

/** Exporta los C.V. recibidos a un archivo JSON descargable. */
function exportarDatosCv(cvs) {
  const blob = new Blob([JSON.stringify(cvs, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `cvs-recibidos-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

/**
 * Panel interno para revisar C.V. enviados desde la bolsa pública.
 */
function VisualizaCV() {
  const [cvs, setCvs] = useState(() => leerCvsGuardados());
  const [idActivo, setIdActivo] = useState(null);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cvs));
    } catch {
      /* ignore quota */
    }
  }, [cvs]);

  const seleccionado = cvs.find((item) => item.id === idActivo) || null;

  const seleccionar = (registro) => {
    setIdActivo(registro.id);
    setMensaje('');
  };

  const eliminar = () => {
    if (!seleccionado) return;
    const ok = window.confirm(`¿Eliminar el C.V. de ${seleccionado.nombre || 'este candidato'}?`);
    if (!ok) return;

    setCvs((prev) => prev.filter((item) => item.id !== seleccionado.id));
    setIdActivo(null);
    setMensaje('C.V. eliminado.');
  };

  const abrirArchivo = () => {
    if (!seleccionado?.cvUrl) return;
    window.open(seleccionado.cvUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="relative pb-10 pt-6 sm:pt-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6">
          <TituloRuta
            segmentos={[
              { label: 'Bolsa de trabajo', href: BOLSA_PUBLICA || undefined },
              { label: 'C.V. recibidos' },
            ]}
          />
          <p className="mt-3 max-w-6xl text-left text-sm leading-relaxed text-muted sm:text-base">
            Consulta los datos y el archivo de curriculum que envían los candidatos desde la bolsa
            pública.
          </p>
        </div>

        <FeedbackAlert mensaje={mensaje} />

        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
          <Button
            variant="outline"
            isDisabled={cvs.length === 0}
            onPress={() => exportarDatosCv(cvs)}
          >
            <Download size={16} />
            Exportar datos
          </Button>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr] lg:gap-6">
          <Surface className="rounded-2xl px-4 py-5 sm:px-5 sm:py-6" variant="secondary">
            <h2 className="mb-4 text-base font-bold text-accent sm:text-lg">
              Solicitudes ({cvs.length})
            </h2>

            {cvs.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">
                Aún no hay C.V. recibidos. Cuando un candidato envíe su curriculum desde la bolsa
                pública, aparecerá aquí.
              </p>
            ) : (
              <motion.ul
                className="flex flex-col gap-3"
                variants={listContainer}
                initial="initial"
                animate="animate"
              >
                {cvs.map((registro) => {
                  const activo = registro.id === idActivo;
                  return (
                    <motion.li key={registro.id} variants={listItem} layout>
                      <button
                        type="button"
                        onClick={() => seleccionar(registro)}
                        className={`w-full rounded-xl p-3 text-left transition-all duration-200 sm:p-3.5 ${
                          activo
                            ? 'bg-surface shadow-md ring-2 ring-accent/40'
                            : 'bg-surface-tertiary hover:bg-surface/90'
                        }`}
                      >
                        <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                          {valorCampo(registro.nombre)}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {valorCampo(registro.puesto)}
                          {registro.ubicacion ? ` · ${registro.ubicacion}` : ''}
                        </p>
                        <p className="mt-1 text-xs text-muted/80">
                          {formatearFecha(registro.enviadoEn)}
                        </p>
                      </button>
                    </motion.li>
                  );
                })}
              </motion.ul>
            )}
          </Surface>

          <Card className="rounded-2xl p-0 shadow-sm">
            <div className="px-4 py-5 sm:px-6 sm:py-6">
              <Card.Header className="mb-4 p-0">
                <Card.Title className="text-base font-bold text-accent sm:text-lg">
                  Detalle del C.V.
                </Card.Title>
              </Card.Header>

              <AnimatePresence mode="wait">
                {!seleccionado ? (
                  <motion.p
                    key="empty"
                    {...pageFade}
                    className="py-10 text-center text-sm text-muted"
                  >
                    Selecciona una solicitud para ver los datos del candidato y el archivo adjunto.
                  </motion.p>
                ) : (
                  <motion.div
                    key={seleccionado.id}
                    {...pageFade}
                    className="flex flex-col gap-4"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField className="w-full">
                        <Label>Nombre completo</Label>
                        <Input
                          fullWidth
                          readOnly
                          variant="secondary"
                          value={valorCampo(seleccionado.nombre)}
                        />
                      </TextField>
                      <TextField className="w-full">
                        <Label>Teléfono</Label>
                        <Input
                          fullWidth
                          readOnly
                          variant="secondary"
                          value={valorCampo(seleccionado.telefono)}
                        />
                      </TextField>
                    </div>

                    <TextField className="w-full">
                      <Label>Correo electrónico</Label>
                      <Input
                        fullWidth
                        readOnly
                        variant="secondary"
                        value={valorCampo(seleccionado.correo)}
                      />
                    </TextField>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField className="w-full">
                        <Label>Ubicación de interés</Label>
                        <Input
                          fullWidth
                          readOnly
                          variant="secondary"
                          value={valorCampo(seleccionado.ubicacion)}
                        />
                      </TextField>
                      <TextField className="w-full">
                        <Label>Puesto de interés</Label>
                        <Input
                          fullWidth
                          readOnly
                          variant="secondary"
                          value={valorCampo(seleccionado.puesto)}
                        />
                      </TextField>
                    </div>

                    <TextField className="w-full">
                      <Label>Fecha de envío</Label>
                      <Input
                        fullWidth
                        readOnly
                        variant="secondary"
                        value={formatearFecha(seleccionado.enviadoEn)}
                      />
                    </TextField>

                    <div>
                      <Label className="mb-1.5">Archivo C.V. / documento</Label>
                      <div className="rounded-xl border border-dashed border-border bg-surface-secondary/60 p-4">
                        {seleccionado.cvNombre || seleccionado.cvUrl ? (
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="flex min-w-0 flex-1 items-center gap-3 rounded-lg bg-surface px-3 py-2.5 ring-1 ring-border">
                              <FileText size={18} className="shrink-0 text-accent" />
                              <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                                {seleccionado.cvNombre || 'Documento adjunto'}
                              </span>
                            </div>
                            {seleccionado.cvUrl ? (
                              <Button onPress={abrirArchivo}>
                                <Eye size={16} />
                                Ver archivo
                              </Button>
                            ) : (
                              <p className="text-xs text-muted">Archivo sin enlace disponible.</p>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-2 rounded-xl bg-surface-tertiary px-3 py-6 text-muted">
                            <FileText size={22} />
                            <span className="text-xs">Sin archivo adjunto</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 flex justify-end">
                      <Button variant="danger-soft" onPress={eliminar}>
                        <Trash2 size={16} />
                        Eliminar
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

export default VisualizaCV;
