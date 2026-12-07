import {AlertTriangle, FolderTree, Package, Terminal, X} from 'lucide-react';
import {motion} from 'motion/react';
import {TD_EASE} from './CustomControls';

interface SetupGuideModalProps {
  onClose: () => void;
}

export function SetupGuideModal({onClose}: SetupGuideModalProps) {
  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.18, ease: TD_EASE}}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{backgroundColor: 'rgba(0, 0, 0, 0.65)', backdropFilter: 'blur(6px)'}}
    >
      <motion.div
        initial={{opacity: 0, scale: 0.96, y: 10}}
        animate={{opacity: 1, scale: 1, y: 0}}
        exit={{opacity: 0, scale: 0.96, y: 10}}
        transition={{duration: 0.2, ease: TD_EASE}}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Windows Electron Build and Setup Guide"
        className="td-theme-surface flex flex-col w-full max-w-2xl max-h-[85vh] border overflow-hidden"
        style={{
          borderRadius: 'var(--td-radius-popup)',
          backgroundColor: 'var(--td-surface)',
          borderColor: 'var(--td-border-strong)',
          boxShadow: 'var(--td-inner-highlight), var(--td-shadow-popup)',
          color: 'var(--td-text)',
        }}
      >
        <div
          className="flex items-center justify-between border-b shrink-0"
          style={{
            padding: 'var(--td-space-4) var(--td-space-6)',
            borderColor: 'var(--td-border)',
          }}
        >
          <div>
            <h2
              className="td-heading"
              style={{
                margin: 0,
                fontSize: 'var(--td-text-20)',
                fontWeight: 'var(--td-weight-semibold)',
              }}
            >
              Windows Desktop Setup & .exe Guide
            </h2>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: 'var(--td-text-12)',
                color: 'var(--td-text-muted)',
              }}
            >
              Run TaskDot natively on Windows 10/11 or build an installer.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup guide"
            className="td-focus-ring inline-flex items-center justify-center cursor-pointer border"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--td-radius-control)',
              backgroundColor: 'var(--td-elevated)',
              borderColor: 'var(--td-border)',
              color: 'var(--td-text-muted)',
            }}
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div
          className="td-scroll flex-1 space-y-6"
          style={{padding: 'var(--td-space-6)'}}
        >
          {/* Step 1: Beginner Windows Run Guide */}
          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <Terminal
                size={16}
                strokeWidth={1.5}
                style={{color: 'var(--td-accent-text)'}}
              />
              <h3
                style={{
                  margin: 0,
                  fontSize: 'var(--td-text-14)',
                  fontWeight: 'var(--td-weight-semibold)',
                }}
              >
                1. Run on Windows in Development Mode
              </h3>
            </div>
            <ol
              className="space-y-1.5 pl-5 m-0"
              style={{
                fontSize: 'var(--td-text-13)',
                color: 'var(--td-text-muted)',
                lineHeight: '1.6',
              }}
            >
              <li>
                Install <strong style={{color: 'var(--td-text)'}}>Node.js LTS</strong> from nodejs.org (check the box to add Node to PATH).
              </li>
              <li>
                Open PowerShell or Command Prompt inside the downloaded project folder.
              </li>
              <li>
                Install dependencies, including Electron tooling:
              </li>
            </ol>
            <pre
              className="border overflow-x-auto"
              style={{
                padding: 'var(--td-space-3)',
                borderRadius: 'var(--td-radius-control)',
                backgroundColor: 'var(--td-bg)',
                borderColor: 'var(--td-border)',
                fontSize: 'var(--td-text-12)',
                color: 'var(--td-text)',
                margin: 0,
              }}
            >
{`npm install
npm install -D electron electron-builder concurrently wait-on
npm run electron:dev`}
            </pre>
          </section>

          {/* Step 2: Build .exe */}
          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <Package
                size={16}
                strokeWidth={1.5}
                style={{color: 'var(--td-accent-text)'}}
              />
              <h3
                style={{
                  margin: 0,
                  fontSize: 'var(--td-text-14)',
                  fontWeight: 'var(--td-weight-semibold)',
                }}
              >
                2. Build an Installable Windows .exe
              </h3>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 'var(--td-text-13)',
                color: 'var(--td-text-muted)',
                lineHeight: '1.5',
              }}
            >
              Compile the Vite production bundle and package the NSIS Windows installer with electron-builder:
            </p>
            <pre
              className="border overflow-x-auto"
              style={{
                padding: 'var(--td-space-3)',
                borderRadius: 'var(--td-radius-control)',
                backgroundColor: 'var(--td-bg)',
                borderColor: 'var(--td-border)',
                fontSize: 'var(--td-text-12)',
                color: 'var(--td-text)',
                margin: 0,
              }}
            >
{`npm run dist`}
            </pre>
            <p
              style={{
                margin: 0,
                fontSize: 'var(--td-text-12)',
                color: 'var(--td-text-muted)',
              }}
            >
              Output installer appears in <code style={{color: 'var(--td-text)'}}>release/TaskDot Setup 1.0.0.exe</code>.
            </p>
          </section>

          {/* Step 3: Project Files */}
          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <FolderTree
                size={16}
                strokeWidth={1.5}
                style={{color: 'var(--td-accent-text)'}}
              />
              <h3
                style={{
                  margin: 0,
                  fontSize: 'var(--td-text-14)',
                  fontWeight: 'var(--td-weight-semibold)',
                }}
              >
                3. Desktop Electron Architecture Included
              </h3>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 'var(--td-text-13)',
                color: 'var(--td-text-muted)',
                lineHeight: '1.5',
              }}
            >
              Complete source files are included in <code style={{color: 'var(--td-text)'}}>electron/</code> (main process, <code style={{color: 'var(--td-text)'}}>contextBridge</code> preload, atomic JSON userData store, tray controller, multi-monitor window positioning) and <code style={{color: 'var(--td-text)'}}>electron-builder.yml</code>.
            </p>
          </section>

          {/* Step 4: 3 Common Issues */}
          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <AlertTriangle
                size={16}
                strokeWidth={1.5}
                style={{color: 'var(--td-priority-med-text)'}}
              />
              <h3
                style={{
                  margin: 0,
                  fontSize: 'var(--td-text-14)',
                  fontWeight: 'var(--td-weight-semibold)',
                }}
              >
                4. Three Common Windows Electron Issues & Fixes
              </h3>
            </div>
            <div className="space-y-2">
              {[
                {
                  title: 'Transparent window shadow clipping or black edges',
                  fix: 'TaskDot uses a 184×116px transparent BrowserWindow around the 56×56px orb and progress ring (leaving generous glow and tooltip room) with solid translucent surfaces when Windows disables DWM transparency.',
                },
                {
                  title: 'Floating widget hides behind fullscreen or taskbar',
                  fix: 'Call win.setAlwaysOnTop(true, "screen-saver") and win.setVisibleOnAllWorkspaces(true) after window creation, and re-assert on focus/show.',
                },
                {
                  title: 'Widget lost off-screen when disconnecting a monitor',
                  fix: 'On startup and drag-end, query screen.getDisplayNearestPoint() and clamp coordinates into display.workArea before calling setPosition().',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="border"
                  style={{
                    padding: 'var(--td-space-3)',
                    borderRadius: 'var(--td-radius-control)',
                    backgroundColor: 'var(--td-elevated)',
                    borderColor: 'var(--td-border)',
                  }}
                >
                  <div
                    style={{
                      fontSize: 'var(--td-text-13)',
                      fontWeight: 'var(--td-weight-semibold)',
                      color: 'var(--td-text)',
                    }}
                  >
                    {item.title}
                  </div>
                  <div
                    style={{
                      marginTop: '4px',
                      fontSize: 'var(--td-text-12)',
                      color: 'var(--td-text-muted)',
                      lineHeight: '1.5',
                    }}
                  >
                    {item.fix}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </motion.div>
    </motion.div>
  );
}
