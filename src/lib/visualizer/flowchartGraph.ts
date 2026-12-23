import type { SupportedLanguage } from '@/types/database';

export type FlowNodeKind = 'start' | 'end' | 'process' | 'decision' | 'output';

export interface FlowNode {
  id: string;
  kind: FlowNodeKind;
  label: string;
  lineNumber: number | null;
  x: number; // center X
  y: number; // center Y
  width: number;
  height: number;
}

export interface FlowEdge {
  id: string;
  fromId: string;
  toId: string;
  points: { x: number; y: number }[];
  label?: 'true' | 'false';
  labelPos?: { x: number; y: number };
}

export interface FlowWalkStep {
  nodeId: string;
  edgeId?: string;
  lineNumber: number | null;
  label: string;
}

export interface FlowchartGraph {
  width: number;
  height: number;
  nodes: FlowNode[];
  edges: FlowEdge[];
  walkSteps: FlowWalkStep[];
}

type AstStmt =
  | {
      type: 'simple';
      kind: 'process' | 'output';
      label: string;
      lineNumber: number;
    }
  | {
      type: 'loop';
      label: string;
      lineNumber: number;
      body: AstStmt[];
    }
  | {
      type: 'if';
      label: string;
      lineNumber: number;
      thenBody: AstStmt[];
      elseBody: AstStmt[];
    };

interface RawLine {
  lineNumber: number;
  indent: number;
  trimmed: string;
}

function classifySimpleKind(line: string, language: SupportedLanguage): 'process' | 'output' {
  const t = line.trim();
  if (language === 'sql') {
    if (/^(SELECT|SHOW|DESCRIBE)/i.test(t)) return 'output';
    return 'process';
  }
  if (language === 'html' || language === 'css') {
    return /^<(h[1-6]|p|span|div|main|section|button|a|img|ul|li)\b/i.test(t) ? 'output' : 'process';
  }
  if (
    /^(print|console\.(log|info|warn|error)|printf|puts|putchar|cout\s*<<|System\.out\.print(ln)?|alert|document\.write)\b/.test(
      t
    ) ||
    /\b(input|scanf|cin\s*>>|prompt)\b/.test(t) ||
    /^return\b/.test(t)
  ) {
    return 'output';
  }
  return 'process';
}

function cleanLabel(raw: string, maxLen = 30): string {
  let s = raw.trim();
  // Remove trailing semicolons or opening braces
  s = s.replace(/\s*\{\s*$/, '').replace(/;\s*$/, '').trim();
  if (s.length > maxLen) {
    return `${s.slice(0, maxLen - 1)}…`;
  }
  return s;
}

function cleanConditionLabel(raw: string): string {
  let s = raw.trim();
  // Remove trailing colon or brace
  s = s.replace(/:\s*$/, '').replace(/\s*\{\s*$/, '').trim();
  // Strip leading `if`, `elif`, `else if`, `while` keywords for concise decision diamond,
  // but keep `for ...` intact (matching `for i in range(1, 6)`).
  s = s.replace(/^(else\s+if|elif|if|while)\s+/i, '').trim();
  // Unwrap outer parentheses for C/JS conditions like `(a >= 18)`
  if (s.startsWith('(') && s.endsWith(')')) {
    s = s.slice(1, -1).trim();
  }
  if (s.length > 28) {
    return `${s.slice(0, 27)}…`;
  }
  return s;
}

function preprocessLines(code: string, language: SupportedLanguage): RawLine[] {
  const normalized = code.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const out: RawLine[] = [];
  let inBlockComment = false;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNumber = i + 1;
    let working = raw;

    if (language !== 'python' && language !== 'sql') {
      if (inBlockComment) {
        const endIdx = working.indexOf('*/');
        if (endIdx === -1) continue;
        working = working.slice(endIdx + 2);
        inBlockComment = false;
      }
      while (working.includes('/*')) {
        const startIdx = working.indexOf('/*');
        const endIdx = working.indexOf('*/', startIdx + 2);
        if (endIdx === -1) {
          working = working.slice(0, startIdx);
          inBlockComment = true;
          break;
        }
        working = working.slice(0, startIdx) + working.slice(endIdx + 2);
      }
    }

    const indent = working.search(/\S/);
    if (indent === -1) continue;

    let trimmed = working.trim();
    if (!trimmed) continue;

    if (language === 'python') {
      if (trimmed.startsWith('#')) continue;
    } else if (language === 'sql') {
      if (trimmed.startsWith('--')) continue;
    } else if (language === 'html' || language === 'css') {
      if (trimmed.startsWith('<!--')) continue;
    } else {
      if (trimmed.startsWith('//')) continue;
      // Strip C/Java boilerplate headers and pure entry-point wrapper lines
      if (
        /^#include\b/.test(trimmed) ||
        /^using\s+namespace\b/.test(trimmed) ||
        /^import\s+java\./.test(trimmed) ||
        /^public\s+class\b/.test(trimmed) ||
        /^(int|void)\s+main\s*\(/.test(trimmed) ||
        /^public\s+static\s+void\s+main\s*\(/.test(trimmed)
      ) {
        continue;
      }
    }

    // Remove inline comments for cleaner labels (outside quotes roughly)
    if (language === 'python') {
      const hashIdx = trimmed.indexOf(' #');
      if (hashIdx !== -1) trimmed = trimmed.slice(0, hashIdx).trim();
    } else if (language !== 'html' && language !== 'css' && language !== 'sql') {
      const slashIdx = trimmed.indexOf(' //');
      if (slashIdx !== -1) trimmed = trimmed.slice(0, slashIdx).trim();
    }

    if (!trimmed) continue;
    out.push({ lineNumber, indent, trimmed });
  }

  return out;
}

function parsePythonAst(lines: RawLine[], startIdx = 0, minIndent = 0): { stmts: AstStmt[]; nextIdx: number } {
  const stmts: AstStmt[] = [];
  let i = startIdx;

  while (i < lines.length) {
    const cur = lines[i];
    if (cur.indent < minIndent) break;

    const t = cur.trimmed;

    if (/^(for|while)\b/.test(t) && t.endsWith(':')) {
      const bodyStart = i + 1;
      const bodyIndent = bodyStart < lines.length ? lines[bodyStart].indent : cur.indent + 4;
      let body: AstStmt[] = [];
      let nextIdx = bodyStart;
      if (bodyStart < lines.length && bodyIndent > cur.indent) {
        const res = parsePythonAst(lines, bodyStart, bodyIndent);
        body = res.stmts;
        nextIdx = res.nextIdx;
      }
      stmts.push({
        type: 'loop',
        label: cleanConditionLabel(t),
        lineNumber: cur.lineNumber,
        body,
      });
      i = nextIdx;
      continue;
    }

    if (/^if\b/.test(t) && t.endsWith(':')) {
      const buildIfChain = (idx: number): { node: AstStmt; nextIdx: number } => {
        const condLine = lines[idx];
        const bodyStart = idx + 1;
        const bodyIndent = bodyStart < lines.length ? lines[bodyStart].indent : condLine.indent + 4;
        let thenBody: AstStmt[] = [];
        let cursor = bodyStart;
        if (bodyStart < lines.length && bodyIndent > condLine.indent) {
          const res = parsePythonAst(lines, bodyStart, bodyIndent);
          thenBody = res.stmts;
          cursor = res.nextIdx;
        }

        let elseBody: AstStmt[] = [];
        if (cursor < lines.length && lines[cursor].indent === condLine.indent) {
          const nextTrimmed = lines[cursor].trimmed;
          if (/^elif\b/.test(nextTrimmed) && nextTrimmed.endsWith(':')) {
            const elifRes = buildIfChain(cursor);
            elseBody = [elifRes.node];
            cursor = elifRes.nextIdx;
          } else if (/^else\s*:/.test(nextTrimmed)) {
            const elseStart = cursor + 1;
            const elseIndent = elseStart < lines.length ? lines[elseStart].indent : condLine.indent + 4;
            if (elseStart < lines.length && elseIndent > condLine.indent) {
              const res = parsePythonAst(lines, elseStart, elseIndent);
              elseBody = res.stmts;
              cursor = res.nextIdx;
            } else {
              cursor = elseStart;
            }
          }
        }

        return {
          node: {
            type: 'if',
            label: cleanConditionLabel(condLine.trimmed),
            lineNumber: condLine.lineNumber,
            thenBody,
            elseBody,
          },
          nextIdx: cursor,
        };
      };

      const res = buildIfChain(i);
      stmts.push(res.node);
      i = res.nextIdx;
      continue;
    }

    // Standalone elif/else at unexpected indent: break back to parent
    if (/^(elif\b|else\s*:)/.test(t)) {
      break;
    }

    // Function definitions: render header and skip indented inner lines (or step over)
    if (/^def\s+/.test(t) && t.endsWith(':')) {
      stmts.push({
        type: 'simple',
        kind: 'process',
        label: cleanLabel(t.replace(/:$/, '')),
        lineNumber: cur.lineNumber,
      });
      const bodyStart = i + 1;
      if (bodyStart < lines.length && lines[bodyStart].indent > cur.indent) {
        const res = parsePythonAst(lines, bodyStart, lines[bodyStart].indent);
        i = res.nextIdx;
        continue;
      }
      i += 1;
      continue;
    }

    stmts.push({
      type: 'simple',
      kind: classifySimpleKind(t, 'python'),
      label: cleanLabel(t),
      lineNumber: cur.lineNumber,
    });
    i += 1;
  }

  return { stmts, nextIdx: i };
}

function parseBraceAst(
  lines: RawLine[],
  language: SupportedLanguage,
  startIdx = 0
): { stmts: AstStmt[]; nextIdx: number } {
  const stmts: AstStmt[] = [];
  let i = startIdx;

  while (i < lines.length) {
    const cur = lines[i];
    const t = cur.trimmed;

    if (t === '}' || t === '};') {
      return { stmts, nextIdx: i + 1 };
    }
    if (t === '{') {
      i += 1;
      continue;
    }
    if (/^(\}\s*)?else\b/.test(t)) {
      return { stmts, nextIdx: i };
    }

    // Loops: for (...) { ... } or while (...) { ... }
    if (/^(for|while)\s*\(/.test(t)) {
      let body: AstStmt[] = [];
      let nextIdx = i + 1;
      if (t.endsWith('{')) {
        const res = parseBraceAst(lines, language, i + 1);
        body = res.stmts;
        nextIdx = res.nextIdx;
      } else if (i + 1 < lines.length && lines[i + 1].trimmed === '{') {
        const res = parseBraceAst(lines, language, i + 2);
        body = res.stmts;
        nextIdx = res.nextIdx;
      } else if (i + 1 < lines.length) {
        body = [
          {
            type: 'simple',
            kind: classifySimpleKind(lines[i + 1].trimmed, language),
            label: cleanLabel(lines[i + 1].trimmed),
            lineNumber: lines[i + 1].lineNumber,
          },
        ];
        nextIdx = i + 2;
      }
      stmts.push({
        type: 'loop',
        label: cleanConditionLabel(t),
        lineNumber: cur.lineNumber,
        body,
      });
      i = nextIdx;
      continue;
    }

    // Conditionals: if (...) { ... } [else if (...) { ... }] [else { ... }]
    if (/^if\s*\(/.test(t)) {
      const parseIfChain = (idx: number): { node: AstStmt; nextIdx: number } => {
        const condLine = lines[idx];
        const ct = condLine.trimmed.replace(/^\}\s*else\s+/, '');
        let thenBody: AstStmt[] = [];
        let cursor = idx + 1;

        if (condLine.trimmed.endsWith('{')) {
          const res = parseBraceAst(lines, language, idx + 1);
          thenBody = res.stmts;
          cursor = res.nextIdx;
        } else if (idx + 1 < lines.length && lines[idx + 1].trimmed === '{') {
          const res = parseBraceAst(lines, language, idx + 2);
          thenBody = res.stmts;
          cursor = res.nextIdx;
        } else if (idx + 1 < lines.length) {
          thenBody = [
            {
              type: 'simple',
              kind: classifySimpleKind(lines[idx + 1].trimmed, language),
              label: cleanLabel(lines[idx + 1].trimmed),
              lineNumber: lines[idx + 1].lineNumber,
            },
          ];
          cursor = idx + 2;
        }

        let elseBody: AstStmt[] = [];
        // Note: parseBraceAst might have stopped AT `} else ...` (without consuming `}`) OR after `}`
        if (cursor < lines.length) {
          const nt = lines[cursor].trimmed;
          if (/^(\}\s*)?else\s+if\s*\(/.test(nt)) {
            const sub = parseIfChain(cursor);
            elseBody = [sub.node];
            cursor = sub.nextIdx;
          } else if (/^(\}\s*)?else\b/.test(nt)) {
            if (nt.endsWith('{')) {
              const res = parseBraceAst(lines, language, cursor + 1);
              elseBody = res.stmts;
              cursor = res.nextIdx;
            } else if (cursor + 1 < lines.length && lines[cursor + 1].trimmed === '{') {
              const res = parseBraceAst(lines, language, cursor + 2);
              elseBody = res.stmts;
              cursor = res.nextIdx;
            } else if (cursor + 1 < lines.length) {
              elseBody = [
                {
                  type: 'simple',
                  kind: classifySimpleKind(lines[cursor + 1].trimmed, language),
                  label: cleanLabel(lines[cursor + 1].trimmed),
                  lineNumber: lines[cursor + 1].lineNumber,
                },
              ];
              cursor = cursor + 2;
            } else {
              cursor += 1;
            }
          }
        }

        return {
          node: {
            type: 'if',
            label: cleanConditionLabel(ct),
            lineNumber: condLine.lineNumber,
            thenBody,
            elseBody,
          },
          nextIdx: cursor,
        };
      };

      const res = parseIfChain(i);
      stmts.push(res.node);
      i = res.nextIdx;
      continue;
    }

    // Skip stray closing brace on return/wrapper
    if (t.endsWith('}') && !t.startsWith('{')) {
      const cleaned = t.replace(/\}$/, '').trim();
      if (cleaned) {
        stmts.push({
          type: 'simple',
          kind: classifySimpleKind(cleaned, language),
          label: cleanLabel(cleaned),
          lineNumber: cur.lineNumber,
        });
      }
      return { stmts, nextIdx: i + 1 };
    }

    stmts.push({
      type: 'simple',
      kind: classifySimpleKind(t, language),
      label: cleanLabel(t),
      lineNumber: cur.lineNumber,
    });
    i += 1;
  }

  return { stmts, nextIdx: i };
}

function parseCodeToAst(code: string, language: SupportedLanguage): AstStmt[] {
  const lines = preprocessLines(code, language);
  if (lines.length === 0) return [];

  if (language === 'python') {
    return parsePythonAst(lines).stmts;
  }
  if (language === 'sql' || language === 'html' || language === 'css') {
    return lines.map((l) => ({
      type: 'simple',
      kind: classifySimpleKind(l.trimmed, language),
      label: cleanLabel(l.trimmed),
      lineNumber: l.lineNumber,
    }));
  }
  return parseBraceAst(lines, language).stmts;
}

// =========================================================================
// 2D Orthogonal Flowchart Layout Engine
// =========================================================================

const START_END_W = 104;
const START_END_H = 38;
const PROC_H = 44;
const IO_H = 46;
const DIAMOND_H = 72;
const V_GAP = 30;
const SIDE_PAD = 42;
const BRANCH_GAP = 40;

function measureProcessWidth(label: string): number {
  return Math.min(250, Math.max(150, Math.round(label.length * 8.2 + 38)));
}

function measureDiamondWidth(label: string): number {
  return Math.min(310, Math.max(196, Math.round(label.length * 9.5 + 88)));
}

interface LayoutBox {
  nodes: FlowNode[];
  edges: FlowEdge[];
  minX: number; // relative to entryX = 0
  maxX: number;
  height: number;
  entryNodeId: string;
  entryY: number; // top Y of entry node (usually 0)
  // Points that connect downward into the next sequential block
  exits: {
    fromId: string;
    x: number;
    y: number;
    viaCorner?: 'left-false' | 'merge';
    label?: 'true' | 'false';
    labelPos?: { x: number; y: number };
    prefixPoints?: { x: number; y: number }[];
  }[];
  walkSteps: FlowWalkStep[];
}

function translateBox(box: LayoutBox, dx: number, dy: number): LayoutBox {
  return {
    ...box,
    nodes: box.nodes.map((n) => ({ ...n, x: n.x + dx, y: n.y + dy })),
    edges: box.edges.map((e) => ({
      ...e,
      points: e.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
      labelPos: e.labelPos ? { x: e.labelPos.x + dx, y: e.labelPos.y + dy } : undefined,
    })),
    minX: box.minX + dx,
    maxX: box.maxX + dx,
    entryY: box.entryY + dy,
    exits: box.exits.map((ex) => ({
      ...ex,
      x: ex.x + dx,
      y: ex.y + dy,
      labelPos: ex.labelPos ? { x: ex.labelPos.x + dx, y: ex.labelPos.y + dy } : undefined,
      prefixPoints: ex.prefixPoints?.map((p) => ({ x: p.x + dx, y: p.y + dy })),
    })),
  };
}

export function buildFlowchartGraph(language: SupportedLanguage, code: string): FlowchartGraph {
  const ast = parseCodeToAst(code, language);
  let idSeq = 0;
  const nextId = (prefix: string) => `${prefix}-${++idSeq}`;

  function layoutSequence(stmts: AstStmt[]): LayoutBox | null {
    if (stmts.length === 0) return null;

    const nodes: FlowNode[] = [];
    const edges: FlowEdge[] = [];
    const walkSteps: FlowWalkStep[] = [];

    let curY = 0;
    let minX = 0;
    let maxX = 0;
    let prevBox: LayoutBox | null = null;
    let firstEntryNodeId = '';

    for (const stmt of stmts) {
      const box = layoutStmt(stmt);
      const shifted = translateBox(box, 0, curY);

      if (!firstEntryNodeId) firstEntryNodeId = shifted.entryNodeId;

      if (prevBox) {
        connectExitsToTarget(prevBox.exits, shifted.entryNodeId, 0, curY, edges, shifted.walkSteps[0]);
      }

      nodes.push(...shifted.nodes);
      edges.push(...shifted.edges);
      walkSteps.push(...shifted.walkSteps);

      minX = Math.min(minX, shifted.minX);
      maxX = Math.max(maxX, shifted.maxX);
      curY += shifted.height + V_GAP;
      prevBox = shifted;
    }

    const totalHeight = curY - V_GAP;

    return {
      nodes,
      edges,
      minX,
      maxX,
      height: totalHeight,
      entryNodeId: firstEntryNodeId,
      entryY: 0,
      exits: prevBox ? prevBox.exits : [],
      walkSteps,
    };
  }

  function connectExitsToTarget(
    exits: LayoutBox['exits'],
    targetId: string,
    targetX: number,
    targetY: number,
    outEdges: FlowEdge[],
    targetWalkStep?: FlowWalkStep
  ) {
    for (const ex of exits) {
      const edgeId = nextId('edge');
      const prefix = ex.prefixPoints ?? [{ x: ex.x, y: ex.y }];
      const lastPt = prefix[prefix.length - 1];
      let points: { x: number; y: number }[];
      if (Math.abs(lastPt.x - targetX) < 0.5) {
        points = [...prefix, { x: targetX, y: targetY }];
      } else {
        const turnY = Math.max(lastPt.y, targetY - 16);
        points = [
          ...prefix,
          { x: lastPt.x, y: turnY },
          { x: targetX, y: turnY },
          { x: targetX, y: targetY },
        ];
      }
      outEdges.push({
        id: edgeId,
        fromId: ex.fromId,
        toId: targetId,
        points,
        label: ex.label,
        labelPos: ex.labelPos,
      });
      if (targetWalkStep && !targetWalkStep.edgeId) {
        targetWalkStep.edgeId = edgeId;
      }
    }
  }

  function layoutStmt(stmt: AstStmt): LayoutBox {
    if (stmt.type === 'simple') {
      const id = nextId('node');
      const w = measureProcessWidth(stmt.label);
      const h = stmt.kind === 'output' ? IO_H : PROC_H;
      const node: FlowNode = {
        id,
        kind: stmt.kind,
        label: stmt.label,
        lineNumber: stmt.lineNumber,
        x: 0,
        y: h / 2,
        width: w,
        height: h,
      };
      return {
        nodes: [node],
        edges: [],
        minX: -w / 2,
        maxX: w / 2,
        height: h,
        entryNodeId: id,
        entryY: 0,
        exits: [{ fromId: id, x: 0, y: h }],
        walkSteps: [{ nodeId: id, lineNumber: stmt.lineNumber, label: stmt.label }],
      };
    }

    if (stmt.type === 'loop') {
      const diamondId = nextId('loop');
      const dw = measureDiamondWidth(stmt.label);
      const dh = DIAMOND_H;
      const diamondY = dh / 2;

      const diamond: FlowNode = {
        id: diamondId,
        kind: 'decision',
        label: stmt.label,
        lineNumber: stmt.lineNumber,
        x: 0,
        y: diamondY,
        width: dw,
        height: dh,
      };

      const rawBody = layoutSequence(stmt.body);
      const nodes: FlowNode[] = [diamond];
      const edges: FlowEdge[] = [];
      const walkSteps: FlowWalkStep[] = [
        { nodeId: diamondId, lineNumber: stmt.lineNumber, label: stmt.label },
      ];

      if (!rawBody) {
        const rightLoopX = dw / 2 + SIDE_PAD;
        const loopBackId = nextId('edge');
        edges.push({
          id: loopBackId,
          fromId: diamondId,
          toId: diamondId,
          label: 'true',
          labelPos: { x: 18, y: dh + 14 },
          points: [
            { x: 0, y: dh },
            { x: 0, y: dh + 18 },
            { x: rightLoopX, y: dh + 18 },
            { x: rightLoopX, y: diamondY },
            { x: dw / 2, y: diamondY },
          ],
        });

        const leftExitX = -dw / 2 - SIDE_PAD;
        const exitTurnY = dh + 32;
        return {
          nodes,
          edges,
          minX: leftExitX,
          maxX: rightLoopX,
          height: exitTurnY,
          entryNodeId: diamondId,
          entryY: 0,
          exits: [
            {
              fromId: diamondId,
              x: leftExitX,
              y: diamondY,
              label: 'false',
              labelPos: { x: -dw / 2 - 22, y: diamondY - 10 },
            },
          ],
          walkSteps,
        };
      }

      const bodyStartY = dh + V_GAP;
      const body = translateBox(rawBody, 0, bodyStartY);
      nodes.push(...body.nodes);
      edges.push(...body.edges);

      // Edge from diamond bottom -> body top ("true")
      const trueEdgeId = nextId('edge');
      edges.push({
        id: trueEdgeId,
        fromId: diamondId,
        toId: body.entryNodeId,
        label: 'true',
        labelPos: { x: 18, y: dh + V_GAP / 2 + 2 },
        points: [
          { x: 0, y: dh },
          { x: 0, y: bodyStartY },
        ],
      });

      const bodyBottom = bodyStartY + body.height;
      const rightChannelX = Math.max(dw / 2, body.maxX) + SIDE_PAD;
      const leftChannelX = Math.min(-dw / 2, body.minX) - SIDE_PAD;
      const loopTurnY = bodyBottom + 16;

      // Loop-back edges from body exits up the right side back into the diamond right tip
      let loopBackEdgeId = '';
      for (const ex of body.exits) {
        const edgeId = nextId('edge');
        if (!loopBackEdgeId) loopBackEdgeId = edgeId;
        edges.push({
          id: edgeId,
          fromId: ex.fromId,
          toId: diamondId,
          points: [
            { x: ex.x, y: ex.y },
            { x: ex.x, y: loopTurnY },
            { x: rightChannelX, y: loopTurnY },
            { x: rightChannelX, y: diamondY },
            { x: dw / 2, y: diamondY },
          ],
        });
      }

      // Build walkthrough animation: pass 1 -> loop back -> pass 2 -> exit false
      const bodyStepsPass1 = body.walkSteps.map((s, idx) => ({
        ...s,
        edgeId: idx === 0 ? trueEdgeId : s.edgeId,
      }));
      walkSteps.push(...bodyStepsPass1);
      walkSteps.push({
        nodeId: diamondId,
        edgeId: loopBackEdgeId,
        lineNumber: stmt.lineNumber,
        label: stmt.label,
      });

      // False exit starts at diamond left vertex and routes down leftChannelX
      // Reserve extra clearance below loopTurnY so `false` wire sits cleanly underneath
      const exitY = loopTurnY + 14;
      const exitEdgePoints = {
        fromId: diamondId,
        x: leftChannelX,
        y: exitY,
        label: 'false' as const,
        labelPos: { x: -dw / 2 - 22, y: diamondY - 10 },
      };

      // Prepend the horizontal segment from diamond left tip into the false exit!
      // Instead of storing only the endpoint, let's route diamond left tip -> leftChannelX -> exitY directly
      // by adjusting connectExitsToTarget? Even cleaner: create an explicit segment when connecting or
      // use a virtual anchor. Actually we can store custom prefix points or emit the full path!
      // Let's make exits directly hold `fromX, fromY` or emit via a small helper:
      // Wait: if `exits` stores `{ fromId, x: -dw/2, y: diamondY }` AND we route around `leftChannelX`?
      // Better: let's add `waypoints?: {x: number; y: number}[]` to exits!
      const falseExit = {
        fromId: diamondId,
        x: leftChannelX,
        y: exitY,
        label: 'false' as const,
        labelPos: { x: -dw / 2 - 22, y: diamondY - 10 },
        prefixPoints: [
          { x: -dw / 2, y: diamondY },
          { x: leftChannelX, y: diamondY },
          { x: leftChannelX, y: exitY },
        ],
      };

      void exitEdgePoints;

      return {
        nodes,
        edges,
        minX: leftChannelX,
        maxX: rightChannelX,
        height: exitY,
        entryNodeId: diamondId,
        entryY: 0,
        exits: [falseExit as LayoutBox['exits'][number]],
        walkSteps,
      };
    }

    // Conditional (`if` / `elif` / `else`)
    const diamondId = nextId('cond');
    const dw = measureDiamondWidth(stmt.label);
    const dh = DIAMOND_H;
    const diamondY = dh / 2;

    const diamond: FlowNode = {
      id: diamondId,
      kind: 'decision',
      label: stmt.label,
      lineNumber: stmt.lineNumber,
      x: 0,
      y: diamondY,
      width: dw,
      height: dh,
    };

    const nodes: FlowNode[] = [diamond];
    const edges: FlowEdge[] = [];
    const walkSteps: FlowWalkStep[] = [
      { nodeId: diamondId, lineNumber: stmt.lineNumber, label: stmt.label },
    ];

    const rawThen = layoutSequence(stmt.thenBody);
    const rawElse = layoutSequence(stmt.elseBody);

    // Case A: `if` without `else`
    if (!rawElse) {
      if (!rawThen) {
        return {
          nodes,
          edges,
          minX: -dw / 2,
          maxX: dw / 2,
          height: dh,
          entryNodeId: diamondId,
          entryY: 0,
          exits: [{ fromId: diamondId, x: 0, y: dh, label: 'true' }],
          walkSteps,
        };
      }

      const thenStartY = dh + V_GAP;
      const thenBox = translateBox(rawThen, 0, thenStartY);
      nodes.push(...thenBox.nodes);
      edges.push(...thenBox.edges);

      const trueEdgeId = nextId('edge');
      edges.push({
        id: trueEdgeId,
        fromId: diamondId,
        toId: thenBox.entryNodeId,
        label: 'true',
        labelPos: { x: 18, y: dh + V_GAP / 2 + 2 },
        points: [
          { x: 0, y: dh },
          { x: 0, y: thenStartY },
        ],
      });

      walkSteps.push(
        ...thenBox.walkSteps.map((s, idx) => ({
          ...s,
          edgeId: idx === 0 ? trueEdgeId : s.edgeId,
        }))
      );

      const leftChannelX = Math.min(-dw / 2, thenBox.minX) - SIDE_PAD;
      const thenBottom = thenStartY + thenBox.height;
      const mergeY = thenBottom + 18;

      const falseBypass = {
        fromId: diamondId,
        x: leftChannelX,
        y: mergeY,
        label: 'false' as const,
        labelPos: { x: -dw / 2 - 22, y: diamondY - 10 },
        prefixPoints: [
          { x: -dw / 2, y: diamondY },
          { x: leftChannelX, y: diamondY },
          { x: leftChannelX, y: mergeY },
        ],
      };

      return {
        nodes,
        edges,
        minX: leftChannelX,
        maxX: Math.max(dw / 2, thenBox.maxX),
        height: mergeY,
        entryNodeId: diamondId,
        entryY: 0,
        exits: [...thenBox.exits, falseBypass as LayoutBox['exits'][number]],
        walkSteps,
      };
    }

    // Case B: `if` + `else` (two columns: false/else on left, true/then on right)
    const thenBoxRaw = rawThen ?? {
      nodes: [],
      edges: [],
      minX: 0,
      maxX: 0,
      height: 0,
      entryNodeId: '',
      entryY: 0,
      exits: [],
      walkSteps: [],
    };

    const leftWidth = rawElse.maxX - rawElse.minX;
    const rightWidth = thenBoxRaw.maxX - thenBoxRaw.minX;
    const leftCenterX = -Math.max(dw / 2 + 24, BRANCH_GAP / 2 + rawElse.maxX);
    const rightCenterX = Math.max(dw / 2 + 24, BRANCH_GAP / 2 - thenBoxRaw.minX);
    const branchStartY = dh + V_GAP;

    const elseBox = translateBox(rawElse, leftCenterX, branchStartY);
    const thenBox = rawThen ? translateBox(thenBoxRaw, rightCenterX, branchStartY) : null;

    nodes.push(...elseBox.nodes);
    edges.push(...elseBox.edges);
    if (thenBox) {
      nodes.push(...thenBox.nodes);
      edges.push(...thenBox.edges);
    }

    // False edge (left)
    const falseEdgeId = nextId('edge');
    edges.push({
      id: falseEdgeId,
      fromId: diamondId,
      toId: elseBox.entryNodeId,
      label: 'false',
      labelPos: { x: (-dw / 2 + leftCenterX) / 2, y: diamondY - 10 },
      points: [
        { x: -dw / 2, y: diamondY },
        { x: leftCenterX, y: diamondY },
        { x: leftCenterX, y: branchStartY },
      ],
    });

    // True edge (right)
    let exits: LayoutBox['exits'] = [...elseBox.exits];
    let maxRight = Math.max(dw / 2, elseBox.maxX);
    if (thenBox) {
      const trueEdgeId = nextId('edge');
      edges.push({
        id: trueEdgeId,
        fromId: diamondId,
        toId: thenBox.entryNodeId,
        label: 'true',
        labelPos: { x: (dw / 2 + rightCenterX) / 2, y: diamondY - 10 },
        points: [
          { x: dw / 2, y: diamondY },
          { x: rightCenterX, y: diamondY },
          { x: rightCenterX, y: branchStartY },
        ],
      });
      exits = [...thenBox.exits, ...elseBox.exits];
      maxRight = Math.max(maxRight, thenBox.maxX);
      walkSteps.push(
        ...thenBox.walkSteps.map((s, idx) => ({
          ...s,
          edgeId: idx === 0 ? trueEdgeId : s.edgeId,
        }))
      );
    } else {
      exits.push({
        fromId: diamondId,
        x: rightCenterX,
        y: branchStartY,
        label: 'true',
        labelPos: { x: (dw / 2 + rightCenterX) / 2, y: diamondY - 10 },
      });
    }

    // Keep track of unused measurements cleanly
    void leftWidth;
    void rightWidth;

    const totalH = Math.max(
      branchStartY + elseBox.height,
      thenBox ? branchStartY + thenBox.height : branchStartY
    );

    return {
      nodes,
      edges,
      minX: Math.min(-dw / 2, elseBox.minX),
      maxX: maxRight,
      height: totalH,
      entryNodeId: diamondId,
      entryY: 0,
      exits,
      walkSteps,
    };
  }

  // Build Start -> Body -> End
  const startId = 'node-start';
  const endId = 'node-end';
  const startNode: FlowNode = {
    id: startId,
    kind: 'start',
    label: 'Start',
    lineNumber: null,
    x: 0,
    y: START_END_H / 2,
    width: START_END_W,
    height: START_END_H,
  };

  const allNodes: FlowNode[] = [startNode];
  const allEdges: FlowEdge[] = [];
  const walkSteps: FlowWalkStep[] = [
    { nodeId: startId, lineNumber: null, label: 'Start' },
  ];

  const bodyRaw = layoutSequence(ast);

  let endY = START_END_H + V_GAP;
  let minX = -START_END_W / 2;
  let maxX = START_END_W / 2;

  if (bodyRaw) {
    const bodyStartY = START_END_H + V_GAP;
    const body = translateBox(bodyRaw, 0, bodyStartY);
    allNodes.push(...body.nodes);
    allEdges.push(...body.edges);

    const startEdgeId = nextId('edge');
    allEdges.push({
      id: startEdgeId,
      fromId: startId,
      toId: body.entryNodeId,
      points: [
        { x: 0, y: START_END_H },
        { x: 0, y: bodyStartY },
      ],
    });

    walkSteps.push(
      ...body.walkSteps.map((s, idx) => ({
        ...s,
        edgeId: idx === 0 ? startEdgeId : s.edgeId,
      }))
    );

    const maxExitY = body.exits.reduce((acc, ex) => Math.max(acc, ex.y), bodyStartY + body.height);
    endY = maxExitY + V_GAP;
    minX = Math.min(minX, body.minX);
    maxX = Math.max(maxX, body.maxX);

    const endWalkStep: FlowWalkStep = { nodeId: endId, lineNumber: null, label: 'End' };

    for (const ex of body.exits as (LayoutBox['exits'][number] & {
      prefixPoints?: { x: number; y: number }[];
    })[]) {
      const edgeId = nextId('edge');
      const prefix = ex.prefixPoints ?? [{ x: ex.x, y: ex.y }];
      const lastPt = prefix[prefix.length - 1];
      let points: { x: number; y: number }[];
      if (Math.abs(lastPt.x) < 0.5) {
        points = [...prefix, { x: 0, y: endY }];
      } else {
        const turnY = Math.max(lastPt.y, endY - 14);
        points = [
          ...prefix,
          { x: lastPt.x, y: turnY },
          { x: 0, y: turnY },
          { x: 0, y: endY },
        ];
      }
      allEdges.push({
        id: edgeId,
        fromId: ex.fromId,
        toId: endId,
        points,
        label: ex.label,
        labelPos: ex.labelPos,
      });
      if (!endWalkStep.edgeId) endWalkStep.edgeId = edgeId;
    }

    walkSteps.push(endWalkStep);
  } else {
    const startToEndId = nextId('edge');
    allEdges.push({
      id: startToEndId,
      fromId: startId,
      toId: endId,
      points: [
        { x: 0, y: START_END_H },
        { x: 0, y: endY },
      ],
    });
    walkSteps.push({ nodeId: endId, edgeId: startToEndId, lineNumber: null, label: 'End' });
  }

  const endNode: FlowNode = {
    id: endId,
    kind: 'end',
    label: 'End',
    lineNumber: null,
    x: 0,
    y: endY + START_END_H / 2,
    width: START_END_W,
    height: START_END_H,
  };
  allNodes.push(endNode);

  // Normalize all coordinates with generous outer padding
  const PAD_X = 48;
  const PAD_Y = 28;
  const offsetX = -minX + PAD_X;
  const offsetY = PAD_Y;

  const finalNodes = allNodes.map((n) => ({
    ...n,
    x: n.x + offsetX,
    y: n.y + offsetY,
  }));

  const finalEdges = allEdges.map((e) => ({
    ...e,
    points: e.points.map((p) => ({ x: p.x + offsetX, y: p.y + offsetY })),
    labelPos: e.labelPos
      ? { x: e.labelPos.x + offsetX, y: e.labelPos.y + offsetY }
      : undefined,
  }));

  return {
    width: Math.max(340, Math.round(maxX - minX + PAD_X * 2)),
    height: Math.round(endY + START_END_H + PAD_Y * 2),
    nodes: finalNodes,
    edges: finalEdges,
    walkSteps,
  };
}

/**
 * Builds an accurate walkthrough path matching the actual lines executed
 * at runtime (following whichever true/false branches and loop counts ran).
 */
export function buildTraceWalkSteps(
  graph: FlowchartGraph,
  tracedLines: number[]
): FlowWalkStep[] {
  if (graph.nodes.length === 0 || tracedLines.length === 0) {
    return graph.walkSteps;
  }

  const startNode = graph.nodes.find((n) => n.kind === 'start');
  const endNode = graph.nodes.find((n) => n.kind === 'end');
  const nodeByLine = new Map<number, FlowNode>();
  for (const node of graph.nodes) {
    if (node.lineNumber != null && !nodeByLine.has(node.lineNumber)) {
      nodeByLine.set(node.lineNumber, node);
    }
  }

  const out: FlowWalkStep[] = [];
  let prevNode: FlowNode | undefined = startNode;
  if (startNode) {
    out.push({ nodeId: startNode.id, lineNumber: null, label: 'Start' });
  }

  for (const lineNo of tracedLines) {
    const node = nodeByLine.get(lineNo);
    if (!node) continue;
    if (prevNode && prevNode.id === node.id) continue;

    const edge = prevNode
      ? graph.edges.find((e) => e.fromId === prevNode!.id && e.toId === node.id)
      : undefined;

    out.push({
      nodeId: node.id,
      edgeId: edge?.id,
      lineNumber: node.lineNumber,
      label: node.label,
    });
    prevNode = node;
  }

  if (endNode && (!prevNode || prevNode.id !== endNode.id)) {
    const endEdge = prevNode
      ? graph.edges.find((e) => e.fromId === prevNode!.id && e.toId === endNode.id)
      : undefined;
    out.push({
      nodeId: endNode.id,
      edgeId: endEdge?.id,
      lineNumber: null,
      label: 'End',
    });
  }

  return out.length > 0 ? out : graph.walkSteps;
}
