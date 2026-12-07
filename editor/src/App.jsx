import { Tabs } from '@heroui/react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { pageFade } from './lib/motion.js';
import EditorPage from './pages/Blog/EditorPage.jsx';
import EditorPageJob from './pages/BolsaJob/EditorPageJob.jsx';
import VisualizaCV from './pages/BolsaJob/VisualizaCV.jsx';

/**
 * Panel interno. Blog y bolsa de trabajo; el acceso admin está protegido por IP en el backend.
 */
export default function App() {
  const [seccion, setSeccion] = useState('blog');
  const [vistaBolsa, setVistaBolsa] = useState('editor');

  return (
    <div className="min-h-screen bg-background">
      <nav className="sticky top-0 z-20 border-b border-border/80 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6">
          <Tabs
            selectedKey={seccion}
            onSelectionChange={(key) => setSeccion(String(key))}
            className="w-full max-w-md"
          >
            <Tabs.ListContainer>
              <Tabs.List aria-label="Secciones del editor">
                <Tabs.Tab id="blog">
                  Blog
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="bolsa">
                  Bolsa de trabajo
                  <Tabs.Indicator />
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>
        </div>
      </nav>

      <AnimatePresence mode="wait">
        {seccion === 'blog' ? (
          <motion.div key="blog" {...pageFade}>
            <EditorPage />
          </motion.div>
        ) : (
          <motion.div key="bolsa" {...pageFade}>
            <div className="border-b border-border/60 bg-surface/70">
              <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6">
                <Tabs
                  selectedKey={vistaBolsa}
                  onSelectionChange={(key) => setVistaBolsa(String(key))}
                  variant="secondary"
                  className="w-full max-w-sm"
                >
                  <Tabs.ListContainer>
                    <Tabs.List aria-label="Vistas de bolsa">
                      <Tabs.Tab id="editor">
                        Vacantes
                        <Tabs.Indicator />
                      </Tabs.Tab>
                      <Tabs.Tab id="cvs">
                        C.V. recibidos
                        <Tabs.Indicator />
                      </Tabs.Tab>
                    </Tabs.List>
                  </Tabs.ListContainer>
                </Tabs>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {vistaBolsa === 'editor' ? (
                <motion.div key="vacantes" {...pageFade}>
                  <EditorPageJob />
                </motion.div>
              ) : (
                <motion.div key="cvs" {...pageFade}>
                  <VisualizaCV />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
