'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Keyboard } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';
import type { SupportedLanguage } from '@/types/database';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[260px] items-center justify-center bg-bg-primary font-mono text-xs text-text-muted">
      Loading code editor...
    </div>
  ),
});

const MONACO_LANG_MAP: Record<SupportedLanguage, string> = {
  python: 'python',
  javascript: 'javascript',
  html: 'html',
  css: 'css',
  sql: 'sql',
  c: 'c',
  cpp: 'cpp',
  java: 'java',
};

export function CodeEditor({
  language,
  value,
  onChange,
  onRunShortcut,
  highlightedLine,
  height = '340px',
  label = 'Source code editor',
}: {
  language: SupportedLanguage;
  value: string;
  onChange: (next: string) => void;
  onRunShortcut?: () => void;
  highlightedLine?: number | null;
  height?: string;
  label?: string;
}) {
  const { theme } = useTheme();
  const [plainMode, setPlainMode] = useState(false);
  const isFullHeight = height === '100%';

  const editorRef = useRef<{
    deltaDecorations: (oldDecos: string[], newDecos: unknown[]) => string[];
    revealLineInCenter: (line: number) => void;
  } | null>(null);
  const monacoRef = useRef<{
    Range: new (a: number, b: number, c: number, d: number) => unknown;
  } | null>(null);
  const decorationIdsRef = useRef<string[]>([]);

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    if (!highlightedLine || highlightedLine < 1) {
      decorationIdsRef.current = editor.deltaDecorations(decorationIdsRef.current, []);
      return;
    }

    editor.revealLineInCenter(highlightedLine);
    decorationIdsRef.current = editor.deltaDecorations(decorationIdsRef.current, [
      {
        range: new monaco.Range(highlightedLine, 1, highlightedLine, 1),
        options: {
          isWholeLine: true,
          className: 'bg-indigo-500/20 border-l-2 border-indigo-400',
          inlineClassName: 'font-semibold',
        },
      },
    ]);
  }, [highlightedLine]);

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-bg-primary ${
        isFullHeight ? 'h-full' : ''
      }`}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border-subtle bg-bg-elevated px-3 py-1.5 text-[11px] text-text-muted">
        <div className="flex items-center gap-2">
          <span className="font-mono uppercase">{language}</span>
          {highlightedLine && (
            <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300">
              Visualizing Line {highlightedLine}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {onRunShortcut && (
            <span className="hidden sm:inline">Ctrl/Cmd + Enter to Run</span>
          )}
          <button
            type="button"
            onClick={() => setPlainMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
            title="Toggle accessible plain-text editor (recommended for mobile or screen readers)"
          >
            <Keyboard className="h-3 w-3" />
            <span>{plainMode ? 'Rich Editor' : 'Accessible Mode'}</span>
          </button>
        </div>
      </div>

      {plainMode ? (
        <textarea
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onRunShortcut) {
              e.preventDefault();
              onRunShortcut();
            }
          }}
          style={isFullHeight ? { minHeight: '260px' } : { height, minHeight: height }}
          spellCheck={false}
          className={`w-full resize-y bg-bg-primary p-4 font-mono text-[14.5px] font-normal leading-6 text-text-code focus:outline-none ${
            isFullHeight ? 'flex-1' : ''
          }`}
        />
      ) : (
        <div
          className={isFullHeight ? 'min-h-[260px] flex-1' : 'w-full'}
          style={isFullHeight ? { height: '100%' } : { height, minHeight: height }}
        >
          <MonacoEditor
            height={isFullHeight ? '100%' : height}
            language={MONACO_LANG_MAP[language] || 'plaintext'}
            theme={theme === 'dark' ? 'asist-dark' : 'light'}
            value={value}
            onChange={(val) => onChange(val ?? '')}
            beforeMount={(monaco) => {
              monaco.editor.defineTheme('asist-dark', {
                base: 'vs-dark',
                inherit: true,
                rules: [],
                colors: {
                  'editor.background': '#070B14',
                  'editor.foreground': '#E2E8F0',
                },
              });
            }}
            onMount={(editor, monaco) => {
              editorRef.current = editor as unknown as typeof editorRef.current;
              monacoRef.current = monaco as unknown as typeof monacoRef.current;
              if (onRunShortcut) {
                editor.addCommand(
                  monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
                  () => onRunShortcut()
                );
              }
            }}
            options={{
              minimap: { enabled: false },
              fontFamily: "var(--font-mono), 'JetBrains Mono', ui-monospace, monospace",
              fontSize: 14.5,
              fontWeight: '400',
              lineHeight: 22,
              tabSize: 4,
              scrollBeyondLastLine: false,
              automaticLayout: true,
              wordWrap: 'on',
              padding: { top: 12, bottom: 12 },
            }}
          />
        </div>
      )}
    </div>
  );
}
