'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  buildArrayOpsSteps,
  buildBinarySearchSteps,
  buildBstSteps,
  buildBubbleSortSteps,
  buildGraphSteps,
  buildInsertionSortSteps,
  buildLinearSearchSteps,
  buildLinkedListSteps,
  buildMergeSortSteps,
  buildQueueDemoSteps,
  buildSelectionSortSteps,
  buildStackDemoSteps,
} from '@/lib/visualizer/dsaEngine';
import type { DsaCategory, DsaStep } from '@/lib/visualizer/types';

const DSA_TABS: { id: DsaCategory; label: string }[] = [
  { id: 'arrays', label: 'Arrays' },
  { id: 'searching', label: 'Searching' },
  { id: 'sorting', label: 'Sorting' },
  { id: 'stack', label: 'Stack' },
  { id: 'queue', label: 'Queue' },
  { id: 'linked-list', label: 'Linked List' },
  { id: 'tree', label: 'BST Tree' },
  { id: 'graph', label: 'Graphs' },
];

export function DsaVisualizerPanel() {
  const [category, setCategory] = useState<DsaCategory>('sorting');
  const [sortAlgo, setSortAlgo] = useState<'bubble' | 'selection' | 'insertion' | 'merge'>('bubble');
  const [searchAlgo, setSearchAlgo] = useState<'linear' | 'binary'>('binary');
  const [arrayOp, setArrayOp] = useState<'access' | 'update' | 'insert' | 'delete'>('insert');
  const [graphMode, setGraphMode] = useState<'bfs' | 'dfs'>('bfs');
  const [rawArray, setRawArray] = useState('42, 17, 65, 23, 8, 54');
  const [targetVal, setTargetVal] = useState(23);
  const [opIndex, setOpIndex] = useState(2);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const parsedArray = useMemo(() => {
    const nums = rawArray
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .slice(0, 10);
    return nums.length >= 2 ? nums : [42, 17, 65, 23, 8];
  }, [rawArray]);

  const steps: DsaStep[] = useMemo(() => {
    switch (category) {
      case 'arrays':
        return buildArrayOpsSteps(parsedArray, arrayOp, opIndex, targetVal);
      case 'searching':
        return searchAlgo === 'linear'
          ? buildLinearSearchSteps(parsedArray, targetVal)
          : buildBinarySearchSteps(parsedArray, targetVal);
      case 'sorting':
        if (sortAlgo === 'selection') return buildSelectionSortSteps(parsedArray);
        if (sortAlgo === 'insertion') return buildInsertionSortSteps(parsedArray);
        if (sortAlgo === 'merge') return buildMergeSortSteps(parsedArray);
        return buildBubbleSortSteps(parsedArray);
      case 'stack':
        return buildStackDemoSteps(targetVal);
      case 'queue':
        return buildQueueDemoSteps(targetVal);
      case 'linked-list':
        return buildLinkedListSteps(targetVal);
      case 'tree':
        return buildBstSteps(targetVal);
      case 'graph':
        return buildGraphSteps(graphMode);
    }
  }, [category, parsedArray, arrayOp, opIndex, targetVal, searchAlgo, sortAlgo, graphMode]);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [category, sortAlgo, searchAlgo, arrayOp, graphMode, rawArray, targetVal, opIndex]);

  useEffect(() => {
    if (!playing) return;
    if (stepIdx >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStepIdx((s) => Math.min(steps.length - 1, s + 1)), 900);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, steps.length]);

  const current = steps[stepIdx] ?? steps[0];
  const progressPct = steps.length > 1 ? Math.round((stepIdx / (steps.length - 1)) * 100) : 100;

  return (
    <div className="space-y-5">
      {/* Category Selector */}
      <div className="flex flex-wrap gap-2">
        {DSA_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setCategory(t.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              category === t.id
                ? 'border-[#123B2A] bg-[#123B2A] text-white'
                : 'border-border-subtle bg-bg-secondary text-text-secondary hover:bg-bg-elevated hover:text-text-heading'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Controls Bar */}
      <div className="grid gap-3 rounded-xl border border-border-subtle bg-bg-secondary p-4 sm:grid-cols-2 lg:grid-cols-4">
        {(category === 'arrays' || category === 'searching' || category === 'sorting') && (
          <div>
            <label htmlFor="dsa-arr" className="block text-[11px] font-semibold uppercase text-text-muted">
              Input Values (comma-separated)
            </label>
            <input
              id="dsa-arr"
              type="text"
              value={rawArray}
              onChange={(e) => setRawArray(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border-subtle bg-bg-primary px-3 py-1.5 font-mono text-xs text-text-primary focus:border-[#1769AA] focus:outline-none"
            />
          </div>
        )}

        {category === 'sorting' && (
          <div>
            <label htmlFor="dsa-sort" className="block text-[11px] font-semibold uppercase text-text-muted">
              Sorting Algorithm
            </label>
            <select
              id="dsa-sort"
              value={sortAlgo}
              onChange={(e) => setSortAlgo(e.target.value as typeof sortAlgo)}
              className="mt-1 w-full rounded-lg border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs text-text-primary"
            >
              <option value="bubble">Bubble Sort</option>
              <option value="selection">Selection Sort</option>
              <option value="insertion">Insertion Sort</option>
              <option value="merge">Merge Sort</option>
            </select>
          </div>
        )}

        {category === 'searching' && (
          <div>
            <label htmlFor="dsa-search" className="block text-[11px] font-semibold uppercase text-text-muted">
              Search Algorithm
            </label>
            <select
              id="dsa-search"
              value={searchAlgo}
              onChange={(e) => setSearchAlgo(e.target.value as typeof searchAlgo)}
              className="mt-1 w-full rounded-lg border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs text-text-primary"
            >
              <option value="binary">Binary Search</option>
              <option value="linear">Linear Search</option>
            </select>
          </div>
        )}

        {category === 'arrays' && (
          <>
            <div>
              <label htmlFor="dsa-arrop" className="block text-[11px] font-semibold uppercase text-text-muted">
                Operation
              </label>
              <select
                id="dsa-arrop"
                value={arrayOp}
                onChange={(e) => setArrayOp(e.target.value as typeof arrayOp)}
                className="mt-1 w-full rounded-lg border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs text-text-primary"
              >
                <option value="access">Access by Index</option>
                <option value="update">Update Element</option>
                <option value="insert">Insert Element</option>
                <option value="delete">Delete Element</option>
              </select>
            </div>
            <div>
              <label htmlFor="dsa-idx" className="block text-[11px] font-semibold uppercase text-text-muted">
                Index
              </label>
              <input
                id="dsa-idx"
                type="number"
                min={0}
                max={9}
                value={opIndex}
                onChange={(e) => setOpIndex(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border-subtle bg-bg-primary px-3 py-1.5 font-mono text-xs text-text-primary"
              />
            </div>
          </>
        )}

        {category === 'graph' && (
          <div>
            <label htmlFor="dsa-graph" className="block text-[11px] font-semibold uppercase text-text-muted">
              Traversal Mode
            </label>
            <select
              id="dsa-graph"
              value={graphMode}
              onChange={(e) => setGraphMode(e.target.value as typeof graphMode)}
              className="mt-1 w-full rounded-lg border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs text-text-primary"
            >
              <option value="bfs">Breadth-First Search (BFS)</option>
              <option value="dfs">Depth-First Search (DFS)</option>
            </select>
          </div>
        )}

        {category !== 'sorting' && category !== 'graph' && (
          <div>
            <label htmlFor="dsa-val" className="block text-[11px] font-semibold uppercase text-text-muted">
              {category === 'searching' ? 'Search Target' : 'Value'}
            </label>
            <input
              id="dsa-val"
              type="number"
              value={targetVal}
              onChange={(e) => setTargetVal(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-border-subtle bg-bg-primary px-3 py-1.5 font-mono text-xs text-text-primary"
            />
          </div>
        )}
      </div>

      {/* Stage */}
      <div className="rounded-xl border border-border-subtle bg-bg-secondary p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#285640]">
              Step {stepIdx + 1} of {steps.length}
            </p>
            <h2 className="font-display text-lg font-bold text-text-heading">
              {current.operation}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md border border-border-subtle bg-bg-primary px-2.5 py-1 font-mono text-text-secondary">
              Time: <strong className="text-text-heading">{current.timeComplexity}</strong>
            </span>
            <span className="rounded-md border border-border-subtle bg-bg-primary px-2.5 py-1 font-mono text-text-secondary">
              Space: <strong className="text-text-heading">{current.spaceComplexity}</strong>
            </span>
          </div>
        </div>

        {/* Visual Canvas */}
        <div className="flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-white/10 bg-[#131C18] p-6 text-[#E2E8F0]">
          {current.array && (
            <div className="flex flex-wrap items-end justify-center gap-3">
              {current.array.map((val, idx) => {
                const isFound = current.foundIndex === idx;
                const isActive = current.activeIndices?.includes(idx) || current.midIndex === idx;
                const isCompared = current.comparedIndices?.includes(idx);
                const isSorted = current.sortedIndices?.includes(idx);
                const inRange =
                  current.searchRange &&
                  idx >= current.searchRange[0] &&
                  idx <= current.searchRange[1];

                const boxColor = isFound
                  ? 'border-[#4ADE80] bg-[#14532D] text-white'
                  : isActive
                    ? 'border-[#B68A45] bg-[#4A3B19] text-white'
                    : isCompared
                      ? 'border-[#60A5FA] bg-[#1E3A5F] text-white'
                      : isSorted
                        ? 'border-[#287D46] bg-[#14261D] text-[#4ADE80]'
                        : inRange
                          ? 'border-white/30 bg-[#1E2B25] text-white'
                          : 'border-white/15 bg-[#0F1714] text-[#CBD5E1]';

                return (
                  <div key={`${idx}-${val}`} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-lg border-2 font-mono text-sm font-bold transition-all duration-300 ${boxColor}`}
                    >
                      {val}
                    </div>
                    <span className="font-mono text-[10px] text-[#94A3B8]">
                      [{idx}]{current.midIndex === idx ? ' mid' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {current.stack && (
            <div className="flex flex-col-reverse items-center gap-2">
              {current.stack.map((val, idx) => {
                const isTop = idx === current.stack!.length - 1;
                return (
                  <div
                    key={idx}
                    className={`flex h-11 w-32 items-center justify-between rounded-lg border-2 px-3 font-mono text-sm font-bold ${
                      isTop
                        ? 'border-[#4ADE80] bg-[#14532D] text-white'
                        : 'border-white/20 bg-[#0F1714] text-[#E2E8F0]'
                    }`}
                  >
                    <span>{val}</span>
                    {isTop && <span className="text-[10px] text-[#86EFAC]">TOP</span>}
                  </div>
                );
              })}
            </div>
          )}

          {current.queue && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {current.queue.map((val, idx) => {
                const isFront = idx === 0;
                const isRear = idx === current.queue!.length - 1;
                return (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <div
                      className={`flex h-12 w-16 items-center justify-center rounded-lg border-2 font-mono text-sm font-bold ${
                        isFront
                          ? 'border-[#4ADE80] bg-[#14532D] text-white'
                          : isRear
                            ? 'border-[#B68A45] bg-[#4A3B19] text-white'
                            : 'border-white/20 bg-[#0F1714] text-[#E2E8F0]'
                      }`}
                    >
                      {val}
                    </div>
                    <span className="font-mono text-[10px] text-[#94A3B8]">
                      {isFront ? 'FRONT' : isRear ? 'REAR' : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {current.linkedList && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {current.linkedList.map((node) => (
                <React.Fragment key={node.id}>
                  <div
                    className={`flex items-center overflow-hidden rounded-lg border-2 font-mono text-xs ${
                      node.active
                        ? 'border-[#4ADE80] bg-[#14532D] text-white'
                        : 'border-white/20 bg-[#0F1714] text-[#E2E8F0]'
                    }`}
                  >
                    <span className="px-3 py-2 font-bold">{node.value}</span>
                    <span className="border-l border-white/15 bg-black/25 px-2 py-2 text-[10px] text-[#94A3B8]">
                      next
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[#94A3B8]">→</span>
                </React.Fragment>
              ))}
              <span className="rounded border border-white/15 bg-[#0F1714] px-2.5 py-2 font-mono text-xs text-[#94A3B8]">
                NULL
              </span>
            </div>
          )}

          {current.treeNodes && (
            <div className="space-y-4 text-center">
              <div className="flex flex-wrap justify-center gap-2.5">
                {current.treeNodes.map((node) => (
                  <div
                    key={node.value}
                    className={`rounded-lg border-2 px-3 py-2 font-mono text-xs font-bold ${
                      node.active
                        ? 'border-[#4ADE80] bg-[#14532D] text-white'
                        : 'border-white/20 bg-[#0F1714] text-[#E2E8F0]'
                    }`}
                  >
                    <div>{node.value}</div>
                    <div className="text-[9px] font-normal text-[#94A3B8]">
                      {node.parent === null ? 'ROOT' : `${node.side} of ${node.parent}`}
                    </div>
                  </div>
                ))}
              </div>
              {current.treeOrder && (
                <p className="font-mono text-xs text-[#4ADE80]">
                  Inorder traversal: {current.treeOrder.join(' → ')}
                </p>
              )}
            </div>
          )}

          {current.graphVisited && (
            <div className="space-y-4 text-center">
              <div className="flex flex-wrap justify-center gap-3">
                {['A', 'B', 'C', 'D', 'E', 'F'].map((nodeId) => {
                  const visited = current.graphVisited?.includes(nodeId);
                  const inFrontier = current.graphFrontier?.includes(nodeId);
                  return (
                    <div
                      key={nodeId}
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-2 font-mono text-sm font-bold ${
                        visited
                          ? 'border-[#4ADE80] bg-[#14532D] text-white'
                          : inFrontier
                            ? 'border-[#B68A45] bg-[#4A3B19] text-white'
                            : 'border-white/20 bg-[#0F1714] text-[#94A3B8]'
                      }`}
                    >
                      {nodeId}
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap justify-center gap-4 font-mono text-xs">
                <span className="text-[#4ADE80]">
                  Visited: [{current.graphOrder?.join(' → ') || 'none'}]
                </span>
                <span className="text-[#FDE68A]">
                  Frontier: [{current.graphFrontier?.join(', ') || 'empty'}]
                </span>
              </div>
              <p className="text-[11px] text-[#94A3B8]">
                Edges: A→B, A→C, B→D, B→E, C→F, E→F
              </p>
            </div>
          )}
        </div>

        {/* Explanation & Result */}
        <div className="rounded-lg border border-border-subtle bg-bg-primary p-4">
          <p className="text-sm leading-relaxed text-text-primary">{current.explanation}</p>
          {current.resultText && (
            <p className="mt-2 font-mono text-xs font-semibold text-[#123B2A] dark:text-[#4ADE80]">
              {current.resultText}
            </p>
          )}
        </div>

        {/* Progress & Playback Controls */}
        <div className="space-y-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
            <div
              className="h-full rounded-full bg-[#123B2A] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx((i) => Math.max(0, i - 1));
              }}
              disabled={stepIdx === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-semibold text-text-primary hover:bg-bg-elevated disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Step Backward
            </button>

            <button
              type="button"
              onClick={() => {
                if (stepIdx >= steps.length - 1) setStepIdx(0);
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#123B2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D2E21]"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              {playing ? 'Pause' : stepIdx >= steps.length - 1 ? 'Replay' : 'Play'}
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx((i) => Math.min(steps.length - 1, i + 1));
              }}
              disabled={stepIdx >= steps.length - 1}
              className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-semibold text-text-primary hover:bg-bg-elevated disabled:opacity-40"
            >
              Step Forward <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx(0);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-medium text-text-secondary hover:bg-bg-elevated"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
