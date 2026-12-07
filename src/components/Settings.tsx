import {ArrowLeft, Monitor, Moon, Sun} from 'lucide-react';
import {motion} from 'motion/react';
import {useState} from 'react';
import type {AppSettings, ThemePreference} from '../types/todo';
import {SegmentedControl, TD_EASE, ToggleSwitch} from './CustomControls';

const PRESET_EMOJIS = ['✅', '⚡', '🎯', '📌', '✨', '🚀', '📝', '🌿'];

interface SettingsProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onClose: () => void;
}

export function Settings({
  settings,
  onUpdateSettings,
  onClose,
}: SettingsProps) {
  const [customEmoji, setCustomEmoji] = useState(settings.widgetEmoji);

  const applyCustomEmoji = (raw: string) => {
    setCustomEmoji(raw);
    const trimmed = raw.trim();
    if (trimmed) {
      // Extract the first grapheme / emoji cluster safely
      const segmenter =
        typeof Intl !== 'undefined' && 'Segmenter' in Intl
          ? new Intl.Segmenter(undefined, {granularity: 'grapheme'})
          : null;
      const first = segmenter
        ? Array.from(segmenter.segment(trimmed))[0]?.segment
        : Array.from(trimmed)[0];
      if (first) {
        onUpdateSettings({widgetEmoji: first});
      }
    }
  };

  return (
    <motion.div
      initial={{opacity: 0, y: 8}}
      animate={{opacity: 1, y: 0}}
      exit={{opacity: 0, y: 8}}
      transition={{duration: 0.2, ease: TD_EASE}}
      className="space-y-6"
    >
      <div className="flex items-center gap-3">
        <motion.button
          type="button"
          whileHover={{x: -1}}
          whileTap={{scale: 0.97}}
          onClick={onClose}
          className="td-focus-ring inline-flex items-center gap-1.5 cursor-pointer border"
          style={{
            height: '32px',
            padding: '0 var(--td-space-3)',
            borderRadius: 'var(--td-radius-control)',
            backgroundColor: 'var(--td-surface)',
            borderColor: 'var(--td-border)',
            color: 'var(--td-text)',
            fontSize: 'var(--td-text-13)',
            fontWeight: 'var(--td-weight-medium)',
          }}
        >
          <ArrowLeft size={14} strokeWidth={1.5} />
          Back to tasks
        </motion.button>
        <h2
          className="td-heading"
          style={{
            margin: 0,
            fontSize: 'var(--td-text-20)',
            fontWeight: 'var(--td-weight-semibold)',
            color: 'var(--td-text)',
          }}
        >
          Settings
        </h2>
      </div>

      {/* Appearance Card */}
      <section
        className="td-theme-surface border space-y-4"
        style={{
          padding: 'var(--td-space-4)',
          borderRadius: 'var(--td-radius-card)',
          backgroundColor: 'var(--td-surface)',
          borderColor: 'var(--td-border)',
          boxShadow: 'var(--td-inner-highlight), var(--td-shadow-subtle)',
        }}
      >
        <div>
          <h3
            style={{
              margin: 0,
              fontSize: 'var(--td-text-14)',
              fontWeight: 'var(--td-weight-semibold)',
              color: 'var(--td-text)',
            }}
          >
            Appearance
          </h3>
          <p
            style={{
              marginTop: 'var(--td-space-1)',
              marginBottom: 0,
              fontSize: 'var(--td-text-12)',
              color: 'var(--td-text-muted)',
            }}
          >
            Sync with Windows system theme or pick your preferred surface.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {settings.theme === 'system' ? (
              <Monitor size={15} strokeWidth={1.5} style={{color: 'var(--td-text-muted)'}} />
            ) : settings.theme === 'dark' ? (
              <Moon size={15} strokeWidth={1.5} style={{color: 'var(--td-text-muted)'}} />
            ) : (
              <Sun size={15} strokeWidth={1.5} style={{color: 'var(--td-text-muted)'}} />
            )}
            <span
              style={{
                fontSize: 'var(--td-text-13)',
                fontWeight: 'var(--td-weight-medium)',
                color: 'var(--td-text)',
              }}
            >
              Color theme
            </span>
          </div>

          <SegmentedControl<ThemePreference>
            layoutId="settings-theme-segment"
            value={settings.theme}
            onChange={(theme) => onUpdateSettings({theme})}
            options={[
              {value: 'system', label: 'System'},
              {value: 'dark', label: 'Dark'},
              {value: 'light', label: 'Light'},
            ]}
          />
        </div>
      </section>

      {/* Floating Widget Card */}
      <section
        className="td-theme-surface border space-y-4"
        style={{
          padding: 'var(--td-space-4)',
          borderRadius: 'var(--td-radius-card)',
          backgroundColor: 'var(--td-surface)',
          borderColor: 'var(--td-border)',
          boxShadow: 'var(--td-inner-highlight), var(--td-shadow-subtle)',
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: 'var(--td-text-14)',
                fontWeight: 'var(--td-weight-semibold)',
                color: 'var(--td-text)',
              }}
            >
              Floating Widget Icon
            </h3>
            <p
              style={{
                marginTop: 'var(--td-space-1)',
                marginBottom: 0,
                fontSize: 'var(--td-text-12)',
                color: 'var(--td-text-muted)',
              }}
            >
              Choose the emoji displayed inside the always-on-top desktop orb.
            </p>
          </div>

          <div
            className="shrink-0 inline-flex items-center justify-center border"
            style={{
              width: '48px',
              height: '48px',
              borderRadius: 'var(--td-radius-pill)',
              background: 'var(--td-orb-bg)',
              borderColor: 'var(--td-orb-border)',
              boxShadow: 'var(--td-inner-highlight), var(--td-shadow-orb)',
              fontSize: '22px',
            }}
            aria-label={`Current widget icon: ${settings.widgetEmoji}`}
          >
            {settings.widgetEmoji}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESET_EMOJIS.map((emoji) => {
            const active = settings.widgetEmoji === emoji;
            return (
              <motion.button
                key={emoji}
                type="button"
                whileHover={{y: -1}}
                whileTap={{scale: 0.94}}
                onClick={() => {
                  setCustomEmoji(emoji);
                  onUpdateSettings({widgetEmoji: emoji});
                }}
                aria-label={`Use ${emoji} for widget`}
                aria-pressed={active}
                className="td-focus-ring inline-flex items-center justify-center cursor-pointer border transition-colors"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: 'var(--td-radius-control)',
                  backgroundColor: active
                    ? 'var(--td-accent-tint)'
                    : 'var(--td-elevated)',
                  borderColor: active
                    ? 'var(--td-accent-solid)'
                    : 'var(--td-border)',
                  fontSize: '18px',
                }}
              >
                {emoji}
              </motion.button>
            );
          })}

          <div className="flex items-center gap-2 ml-1">
            <input
              type="text"
              value={customEmoji}
              onChange={(e) => applyCustomEmoji(e.target.value)}
              maxLength={4}
              placeholder="Custom"
              aria-label="Custom widget emoji"
              className="td-input text-center border outline-none"
              style={{
                width: '68px',
                height: '40px',
                borderRadius: 'var(--td-radius-control)',
                backgroundColor: 'var(--td-bg)',
                borderColor: 'var(--td-border)',
                color: 'var(--td-text)',
                fontSize: 'var(--td-text-14)',
              }}
            />
          </div>
        </div>

        <div
          className="pt-4 border-t flex items-center justify-between gap-4"
          style={{borderColor: 'var(--td-border)'}}
        >
          <div>
            <div
              style={{
                fontSize: 'var(--td-text-13)',
                fontWeight: 'var(--td-weight-medium)',
                color: 'var(--td-text)',
              }}
            >
              Show widget
            </div>
            <div
              style={{
                fontSize: 'var(--td-text-12)',
                color: 'var(--td-text-muted)',
              }}
            >
              Keep the floating orb visible above desktop windows
            </div>
          </div>
          <ToggleSwitch
            checked={settings.showWidget}
            onChange={(showWidget) => onUpdateSettings({showWidget})}
            ariaLabel="Show floating widget"
          />
        </div>
      </section>

      {/* Desktop System Card */}
      <section
        className="td-theme-surface border"
        style={{
          padding: 'var(--td-space-4)',
          borderRadius: 'var(--td-radius-card)',
          backgroundColor: 'var(--td-surface)',
          borderColor: 'var(--td-border)',
          boxShadow: 'var(--td-inner-highlight), var(--td-shadow-subtle)',
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <div
              style={{
                fontSize: 'var(--td-text-13)',
                fontWeight: 'var(--td-weight-medium)',
                color: 'var(--td-text)',
              }}
            >
              Launch on Windows startup
            </div>
            <div
              style={{
                fontSize: 'var(--td-text-12)',
                color: 'var(--td-text-muted)',
              }}
            >
              Automatically start TaskDot in the system tray when you sign in
            </div>
          </div>
          <ToggleSwitch
            checked={settings.launchOnStartup}
            onChange={(launchOnStartup) => onUpdateSettings({launchOnStartup})}
            ariaLabel="Launch on Windows startup"
          />
        </div>
      </section>
    </motion.div>
  );
}
