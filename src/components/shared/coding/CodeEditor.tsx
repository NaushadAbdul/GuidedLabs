'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Keyboard } from 'lucide-react';
import type { SupportedLanguage } from '@/types/database';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[260px] items-center justify-center bg-[#FAF9F7] font-mono text-xs text-[#647888]">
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
          className: 'bg-[#F9E3E1] border-l-2 border-[#D9827C]',
          inlineClassName: 'font-semibold',
        },
      },
    ]);
  }, [highlightedLine]);

  return (
    <div
      className={`flex flex-col overflow-hidden bg-[#FAF9F7] ${
        frameless ? '' : 'rounded-lg border border-[#A9BCC9]'
      } ${isFullHeight ? 'h-full' : ''}`}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-[#B8CAD6] bg-[#C8D8E3] px-2 pt-1.5 text-[11px] text-[#2C4252]">
        <div className="flex items-center gap-1.5">
          <span className="rounded-t-md border border-b-0 border-[#B8CAD6] border-t-2 border-t-[#E8A09A] bg-[#FAF9F7] px-3 py-1 font-mono text-[11px] font-semibold uppercase text-[#243B4B]">
            {language}
          </span>
          {highlightedLine && (
            <span className="mb-1 rounded bg-[#F2B8B5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#2E1918]">
              Visualizing Line {highlightedLine}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 pb-1 pr-1">
          {onRunShortcut && (
            <span className="hidden text-[#445C6E] sm:inline">Ctrl/Cmd + Enter to Run</span>
          )}
          <button
            type="button"
            onClick={() => setPlainMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[#2C4252] transition hover:bg-white/50"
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
          className={`w-full resize-y bg-[#FAF9F7] p-4 font-mono text-[14.5px] font-normal leading-6 text-[#1E293B] focus:outline-none ${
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
            theme="asist-iris-light"
            value={value}
            onChange={(val) => onChange(val ?? '')}
            beforeMount={(monaco) => {
              monaco.editor.defineTheme('asist-iris-light', {
                base: 'vs',
                inherit: true,
                rules: [
                  { token: 'comment', foreground: '6C8294', fontStyle: 'italic' },
                  { token: 'keyword', foreground: '3B608C', fontStyle: 'bold' },
                  { token: 'string', foreground: '5A7D3B' },
                  { token: 'number', foreground: 'A8583B' },
                  { token: 'type', foreground: '2F6D6E' },
                  { token: 'delimiter', foreground: '4A5F70' },
                ],
                colors: {
                  'editor.background': '#FAF9F7',
                  'editor.foreground': '#1F2D3A',
                  'editorLineNumber.foreground': '#8094A4',
                  'editorLineNumber.activeForeground': '#3B576C',
                  'editor.lineHighlightBackground': '#EFF4F7',
                  'editor.selectionBackground': '#D2E2EE',
                  'editorCursor.foreground': '#2C4252',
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
