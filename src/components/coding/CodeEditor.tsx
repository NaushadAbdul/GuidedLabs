'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Keyboard } from 'lucide-react';
import type { SupportedLanguage } from '@/types/database';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[260px] items-center justify-center bg-[#131C18] font-mono text-xs text-[#94A3B8]">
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
  frameless = false,
}: {
  language: SupportedLanguage;
  value: string;
  onChange: (next: string) => void;
  onRunShortcut?: () => void;
  highlightedLine?: number | null;
  height?: string;
  label?: string;
  frameless?: boolean;
}) {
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
      className={`flex flex-col overflow-hidden bg-[#131C18] ${
        frameless ? '' : 'rounded-lg border border-border-subtle'
      } ${isFullHeight ? 'h-full' : ''}`}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#0D2E21] px-3 py-1.5 text-[11px] text-[#EAF2EC]">
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold uppercase">{language}</span>
          {highlightedLine && (
            <span className="rounded bg-[#285640] px-1.5 py-0.5 font-mono text-[10px] text-white">
              Visualizing Line {highlightedLine}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {onRunShortcut && (
            <span className="hidden text-[#C5D2D0] sm:inline">Ctrl/Cmd + Enter to Run</span>
          )}
          <button
            type="button"
            onClick={() => setPlainMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[#EAF2EC] hover:bg-white/10"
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
          className={`w-full resize-y bg-[#131C18] p-4 font-mono text-[14.5px] font-normal leading-6 text-[#E2E8F0] focus:outline-none ${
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
            theme="asist-dark"
            value={value}
            onChange={(val) => onChange(val ?? '')}
            beforeMount={(monaco) => {
              monaco.editor.defineTheme('asist-dark', {
                base: 'vs-dark',
                inherit: true,
                rules: [],
                colors: {
                  'editor.background': '#131C18',
                  'editor.foreground': '#E2E8F0',
                  'editorLineNumber.foreground': '#77847C',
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
