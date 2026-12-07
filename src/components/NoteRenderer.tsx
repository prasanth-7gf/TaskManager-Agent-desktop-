import {Fragment} from 'react';
import {
  isElectronRuntime,
  sanitizeExternalUrl,
  taskdotBridge,
} from '../bridge/taskdotBridge';

const URL_REGEX = /(https?:\/\/[^\s<>"']+)/g;

function renderInlineLinks(text: string) {
  const parts = text.split(URL_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^https?:\/\//.test(part)) {
      // Strip trailing punctuation often attached to URLs in prose
      const match = part.match(/^(.*?)([.,;:!?)]*)$/);
      const rawUrl = match ? match[1] : part;
      const trailing = match ? match[2] : '';
      const safeUrl = sanitizeExternalUrl(rawUrl);

      if (safeUrl) {
        return (
          <Fragment key={idx}>
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                if (isElectronRuntime()) {
                  e.preventDefault();
                  taskdotBridge.openExternal(safeUrl);
                }
              }}
              className="td-focus-ring underline decoration-indigo-400/50 underline-offset-2 transition-colors hover:opacity-85"
              style={{
                color: 'var(--td-accent-text)',
                borderRadius: '3px',
                wordBreak: 'break-word',
              }}
            >
              {rawUrl}
            </a>
            {trailing}
          </Fragment>
        );
      }
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

interface NoteRendererProps {
  notes: string;
}

/**
 * Renders per-task notes with preserved line breaks, "- " bullets,
 * and clickable auto-linked http/https URLs (routed to shell.openExternal in Electron).
 */
export function NoteRenderer({notes}: NoteRendererProps) {
  if (!notes.trim()) {
    return null;
  }

  const lines = notes.split(/\r?\n/);

  return (
    <div
      className="space-y-1 select-text"
      style={{
        fontSize: 'var(--td-text-13)',
        lineHeight: '1.55',
        color: 'var(--td-text)',
      }}
    >
      {lines.map((line, index) => {
        if (line.startsWith('- ')) {
          const content = line.slice(2);
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span
                aria-hidden="true"
                className="shrink-0 mt-2"
                style={{
                  width: '5px',
                  height: '5px',
                  borderRadius: 'var(--td-radius-pill)',
                  backgroundColor: 'var(--td-accent-text)',
                }}
              />
              <span className="min-w-0 break-words">
                {renderInlineLinks(content)}
              </span>
            </div>
          );
        }

        if (line.trim() === '') {
          return <div key={index} style={{height: '6px'}} />;
        }

        return (
          <p key={index} className="m-0 break-words">
            {renderInlineLinks(line)}
          </p>
        );
      })}
    </div>
  );
}
