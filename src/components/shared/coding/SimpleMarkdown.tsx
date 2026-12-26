import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded border border-border-subtle bg-bg-primary px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#2D6BA3] dark:text-[#4ADE80]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-text-primary">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function SimpleMarkdown({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const nodes: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLines = [];
      } else {
        nodes.push(
          <pre
            key={`code-${idx}`}
            className="my-2 overflow-x-auto rounded-lg border border-white/10 bg-[#131C18] p-3 font-mono text-xs leading-5 text-[#E2E8F0]"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
        inCodeBlock = false;
      }
      return;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      return;
    }

    if (!trimmed) return;

    if (trimmed.startsWith('### ')) {
      nodes.push(
        <h3 key={idx} className="mt-2 font-display text-sm font-bold text-text-primary">
          {trimmed.slice(4)}
        </h3>
      );
    } else if (trimmed.startsWith('- ') || /^\d+\.\s/.test(trimmed)) {
      const clean = trimmed.replace(/^(-\s+|\d+\.\s+)/, '');
      nodes.push(
        <div key={idx} className="flex items-start gap-2 text-xs leading-6 text-text-secondary">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2D6BA3] dark:bg-[#4ADE80]" />
          <span>{renderInline(clean)}</span>
        </div>
      );
    } else {
      nodes.push(
        <p key={idx} className="text-xs leading-6 text-text-secondary">
          {renderInline(trimmed)}
        </p>
      );
    }
  });

  return <div className="space-y-1.5">{nodes}</div>;
}
