export type VisualizerLanguage = 'python' | 'c';

export interface VariableSnapshot {
  name: string;
  type: string;
  value: string;
  changed?: boolean;
  previousValue?: string;
  note?: string;
}

export interface CallStackFrame {
  fnName: string;
  args: string;
  locals: { name: string; value: string }[];
  returnValue?: string;
  active?: boolean;
}

export interface ConceptualMemoryCell {
  address: string;
  label: string;
  value: string;
  pointsTo?: string;
  highlight?: boolean;
}

export interface ExecutionStep {
  stepNumber: number;
  label: string;
  line: number; // 1-based line number highlighted in editor
  explanation: string;
  conditionResult?: 'True' | 'False';
  variables: VariableSnapshot[];
  output: string;
  callStack?: CallStackFrame[];
  memory?: ConceptualMemoryCell[];
  status?: 'running' | 'completed' | 'error';
  highlightArray?: {
    name: string;
    items: (string | number)[];
    activeIndex?: number;
  };
}

export interface VisualizerProgram {
  id: string;
  language: VisualizerLanguage;
  category: string;
  title: string;
  description: string;
  code: string;
  expectedOutput: string;
  steps: ExecutionStep[];
  matchingLessonSlugs?: string[];
  conceptualMemoryNote?: string;
}

export type DsaCategory =
  | 'arrays'
  | 'searching'
  | 'sorting'
  | 'stack'
  | 'queue'
  | 'linked-list'
  | 'tree'
  | 'graph';

export interface DsaStep {
  index: number;
  operation: string;
  explanation: string;
  array?: number[];
  activeIndices?: number[];
  comparedIndices?: number[];
  sortedIndices?: number[];
  searchRange?: [number, number];
  midIndex?: number;
  foundIndex?: number;
  stack?: number[];
  queue?: number[];
  linkedList?: { id: string; value: number; active?: boolean; nextLabel?: string }[];
  treeNodes?: { value: number; parent: number | null; side: 'root' | 'left' | 'right'; active?: boolean }[];
  treeOrder?: number[];
  graphVisited?: string[];
  graphFrontier?: string[];
  graphActiveEdge?: [string, string];
  graphOrder?: string[];
  resultText?: string;
  timeComplexity: string;
  spaceComplexity: string;
}
