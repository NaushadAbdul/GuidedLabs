'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { AstNodeArtifact, SourceSpan } from '@/lib/compiler-viz/types';

function AstNodeBranch({
  node,
  depth,
  selectedId,
  forceExpandState,
  onSelectNode,
}: {
  node: AstNodeArtifact;
  depth: number;
  selectedId: string | null;
  forceExpandState: 'all' | 'collapsed' | 'default';
  onSelectNode: (node: AstNodeArtifact) => void;
}) {
  const [expanded, setExpanded] = useState<boolean>(depth < 2);

  useEffect(() => {
    if (forceExpandState === 'all') setExpanded(true);
    else if (forceExpandState === 'collapsed') setExpanded(depth === 0);
    else setExpanded(depth < 2);
  }, [forceExpandState, depth, node.id]);

  const hasChildren = node.children.length > 0;
  const isSelected = selectedId === node.id;

  return (
    <div className="select-none">
      <div
        role="treeitem"
        aria-expanded={hasChildren ? expanded : undefined}
        aria-selected={isSelected}
        onClick={() => onSelectNode(node)}
        className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs transition ${
          isSelected
            ? 'border border-[#38BDF8]/60 bg-[#173566] text-white'
            : 'text-slate-200 hover:bg-white/5'
        }`}
        style={{ paddingLeft: `${depth * 14 + 6}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            aria-label={expanded ? `Collapse ${node.label}` : `Expand ${node.label}`}
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((v) => !v);
            }}
            className="rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            {expanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        ) : (
          <span className="inline-block w-4 text-center text-[10px] text-slate-500">•</span>
        )}

        <span className="font-mono font-semibold text-[#7DD3FC]">{node.label}</span>

        {node.detail && (
          <span className="truncate font-mono text-[11px] text-slate-400">{node.detail}</span>
        )}

        {node.span && (
          <span className="ml-auto shrink-0 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            L{node.span.startLine}:{node.span.startCol}
          </span>
        )}
      </div>

      {hasChildren && expanded && (
        <div role="group" className="border-l border-white/10" style={{ marginLeft: `${depth * 14 + 13}px` }}>
          {node.children.map((child) => (
            <AstNodeBranch
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              forceExpandState={forceExpandState}
              onSelectNode={onSelectNode}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function AstTreeView({
  root,
  selectedId,
  onSelectNode,
}: {
  root: AstNodeArtifact;
  selectedId: string | null;
  onSelectNode: (node: AstNodeArtifact, span: SourceSpan | null) => void;
}) {
  const [expandMode, setExpandMode] = useState<'default' | 'all' | 'collapsed'>('default');

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 text-[11px]">
        <span className="text-slate-300">
          Click any AST node to highlight its exact source span.
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExpandMode('all')}
            className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-medium text-slate-200 hover:bg-white/10"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setExpandMode('collapsed')}
            className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-medium text-slate-200 hover:bg-white/10"
          >
            Collapse All
          </button>
        </div>
      </div>

      <div role="tree" aria-label="Abstract Syntax Tree" className="max-h-[300px] overflow-y-auto pr-1">
        <AstNodeBranch
          node={root}
          depth={0}
          selectedId={selectedId}
          forceExpandState={expandMode}
          onSelectNode={(n) => onSelectNode(n, n.span)}
        />
      </div>
    </div>
  );
}
