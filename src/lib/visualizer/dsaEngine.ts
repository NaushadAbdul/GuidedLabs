import type { DsaStep } from './types';

export function buildArrayOpsSteps(
  initial: number[],
  operation: 'access' | 'update' | 'insert' | 'delete',
  index: number,
  value: number
): DsaStep[] {
  const arr = [...initial];
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Initial Array',
      explanation: `Array starts with ${arr.length} elements at indices 0..${Math.max(0, arr.length - 1)}.`,
      array: [...arr],
      timeComplexity: operation === 'access' || operation === 'update' ? 'O(1)' : 'O(n)',
      spaceComplexity: 'O(1)',
    },
  ];

  const safeIdx = Math.max(0, Math.min(arr.length - (operation === 'insert' ? 0 : 1), index));

  if (operation === 'access') {
    steps.push({
      index: 1,
      operation: `Access arr[${safeIdx}]`,
      explanation: `Directly jump to index ${safeIdx} using contiguous memory offset. Value is ${arr[safeIdx]}.`,
      array: [...arr],
      activeIndices: [safeIdx],
      resultText: `arr[${safeIdx}] = ${arr[safeIdx]}`,
      timeComplexity: 'O(1)',
      spaceComplexity: 'O(1)',
    });
  } else if (operation === 'update') {
    const prev = arr[safeIdx];
    arr[safeIdx] = value;
    steps.push({
      index: 1,
      operation: `Update arr[${safeIdx}] = ${value}`,
      explanation: `Overwrite element at index ${safeIdx} from ${prev} to ${value} in constant time.`,
      array: [...arr],
      activeIndices: [safeIdx],
      resultText: `Updated index ${safeIdx}: ${prev} -> ${value}`,
      timeComplexity: 'O(1)',
      spaceComplexity: 'O(1)',
    });
  } else if (operation === 'insert') {
    steps.push({
      index: 1,
      operation: `Shift Elements Right`,
      explanation: `Elements from index ${safeIdx} to ${arr.length - 1} shift one slot right to open space at index ${safeIdx}.`,
      array: [...arr],
      comparedIndices: Array.from({ length: Math.max(0, arr.length - safeIdx) }, (_, i) => safeIdx + i),
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
    });
    arr.splice(safeIdx, 0, value);
    steps.push({
      index: 2,
      operation: `Insert ${value} at Index ${safeIdx}`,
      explanation: `Placed ${value} into index ${safeIdx}. New array length is ${arr.length}.`,
      array: [...arr],
      activeIndices: [safeIdx],
      resultText: `Result: [${arr.join(', ')}]`,
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
    });
  } else {
    const removed = arr[safeIdx];
    steps.push({
      index: 1,
      operation: `Mark Index ${safeIdx} (${removed})`,
      explanation: `Select element ${removed} at index ${safeIdx} for removal.`,
      array: [...arr],
      activeIndices: [safeIdx],
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
    });
    arr.splice(safeIdx, 1);
    steps.push({
      index: 2,
      operation: 'Shift Remaining Left',
      explanation: `Removed ${removed} and shifted trailing elements left to close the gap. New length is ${arr.length}.`,
      array: [...arr],
      comparedIndices: Array.from({ length: Math.max(0, arr.length - safeIdx) }, (_, i) => safeIdx + i),
      resultText: `Result: [${arr.join(', ')}]`,
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
    });
  }

  return steps;
}

export function buildLinearSearchSteps(input: number[], target: number): DsaStep[] {
  const arr = [...input];
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Start Linear Search',
      explanation: `Search for ${target} by checking elements one by one from index 0 to ${arr.length - 1}.`,
      array: [...arr],
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
    },
  ];

  for (let i = 0; i < arr.length; i++) {
    const match = arr[i] === target;
    steps.push({
      index: steps.length,
      operation: `Compare arr[${i}] (${arr[i]}) == ${target}`,
      explanation: match
        ? `Match found! Element ${target} is located at index ${i}.`
        : `${arr[i]} does not equal ${target}, so move to index ${i + 1}.`,
      array: [...arr],
      comparedIndices: [i],
      foundIndex: match ? i : undefined,
      resultText: match ? `Found ${target} at index ${i}` : undefined,
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
    });
    if (match) return steps;
  }

  steps.push({
    index: steps.length,
    operation: 'Search Complete (Not Found)',
    explanation: `Checked all ${arr.length} elements without finding ${target}.`,
    array: [...arr],
    resultText: `${target} not found`,
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
  });
  return steps;
}

export function buildBinarySearchSteps(input: number[], target: number): DsaStep[] {
  const arr = [...input].sort((a, b) => a - b);
  let low = 0;
  let high = arr.length - 1;
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Sorted Array Ready',
      explanation: `Binary Search requires sorted order: [${arr.join(', ')}]. Initial range is [${low}, ${high}].`,
      array: [...arr],
      searchRange: [low, high],
      timeComplexity: 'O(log n)',
      spaceComplexity: 'O(1)',
    },
  ];

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const val = arr[mid];
    if (val === target) {
      steps.push({
        index: steps.length,
        operation: `Check mid=${mid} (arr[${mid}]=${val})`,
        explanation: `${val} equals target ${target}! Found at index ${mid}.`,
        array: [...arr],
        searchRange: [low, high],
        midIndex: mid,
        foundIndex: mid,
        resultText: `Found ${target} at index ${mid}`,
        timeComplexity: 'O(log n)',
        spaceComplexity: 'O(1)',
      });
      return steps;
    }

    if (val < target) {
      steps.push({
        index: steps.length,
        operation: `mid=${mid} (${val} < ${target})`,
        explanation: `Target is greater than ${val}, so discard left half [${low}..${mid}] and set low = ${mid + 1}.`,
        array: [...arr],
        searchRange: [low, high],
        midIndex: mid,
        timeComplexity: 'O(log n)',
        spaceComplexity: 'O(1)',
      });
      low = mid + 1;
    } else {
      steps.push({
        index: steps.length,
        operation: `mid=${mid} (${val} > ${target})`,
        explanation: `Target is less than ${val}, so discard right half [${mid}..${high}] and set high = ${mid - 1}.`,
        array: [...arr],
        searchRange: [low, high],
        midIndex: mid,
        timeComplexity: 'O(log n)',
        spaceComplexity: 'O(1)',
      });
      high = mid - 1;
    }
  }

  steps.push({
    index: steps.length,
    operation: 'Range Exhausted',
    explanation: `Search range collapsed (low=${low} > high=${high}). ${target} is not in the array.`,
    array: [...arr],
    resultText: `${target} not found`,
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
  });
  return steps;
}

export function buildBubbleSortSteps(input: number[]): DsaStep[] {
  const arr = [...input];
  const sorted = new Set<number>();
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Initial Array',
      explanation: `Bubble Sort repeatedly compares adjacent elements and bubbles the largest unsorted value to the right.`,
      array: [...arr],
      timeComplexity: 'O(n²)',
      spaceComplexity: 'O(1)',
    },
  ];

  for (let i = 0; i < arr.length - 1; i++) {
    for (let j = 0; j < arr.length - i - 1; j++) {
      const swap = arr[j] > arr[j + 1];
      steps.push({
        index: steps.length,
        operation: `Compare arr[${j}]=${arr[j]} and arr[${j + 1}]=${arr[j + 1]}`,
        explanation: swap
          ? `${arr[j]} > ${arr[j + 1]}, so swap them.`
          : `${arr[j]} <= ${arr[j + 1]}, already in order.`,
        array: [...arr],
        comparedIndices: [j, j + 1],
        sortedIndices: [...sorted],
        timeComplexity: 'O(n²)',
        spaceComplexity: 'O(1)',
      });
      if (swap) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        steps.push({
          index: steps.length,
          operation: `Swap indices ${j} & ${j + 1}`,
          explanation: `Array is now [${arr.join(', ')}].`,
          array: [...arr],
          activeIndices: [j, j + 1],
          sortedIndices: [...sorted],
          timeComplexity: 'O(n²)',
          spaceComplexity: 'O(1)',
        });
      }
    }
    sorted.add(arr.length - 1 - i);
  }
  sorted.add(0);

  steps.push({
    index: steps.length,
    operation: 'Sorting Complete',
    explanation: `All elements are sorted in ascending order: [${arr.join(', ')}].`,
    array: [...arr],
    sortedIndices: [...sorted],
    resultText: `Sorted: [${arr.join(', ')}]`,
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
  });
  return steps;
}

export function buildSelectionSortSteps(input: number[]): DsaStep[] {
  const arr = [...input];
  const sorted: number[] = [];
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Start Selection Sort',
      explanation: `Each pass finds the smallest element in the unsorted suffix and swaps it into the front.`,
      array: [...arr],
      timeComplexity: 'O(n²)',
      spaceComplexity: 'O(1)',
    },
  ];

  for (let i = 0; i < arr.length; i++) {
    let minIdx = i;
    for (let j = i + 1; j < arr.length; j++) {
      steps.push({
        index: steps.length,
        operation: `Compare arr[${j}]=${arr[j]} with min arr[${minIdx}]=${arr[minIdx]}`,
        explanation:
          arr[j] < arr[minIdx]
            ? `${arr[j]} is smaller, so update minIdx to ${j}.`
            : `Keep current minimum ${arr[minIdx]} at index ${minIdx}.`,
        array: [...arr],
        comparedIndices: [minIdx, j],
        sortedIndices: [...sorted],
        timeComplexity: 'O(n²)',
        spaceComplexity: 'O(1)',
      });
      if (arr[j] < arr[minIdx]) minIdx = j;
    }
    if (minIdx !== i) {
      [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
      steps.push({
        index: steps.length,
        operation: `Swap min into position ${i}`,
        explanation: `Placed smallest remaining element ${arr[i]} at sorted index ${i}.`,
        array: [...arr],
        activeIndices: [i, minIdx],
        sortedIndices: [...sorted],
        timeComplexity: 'O(n²)',
        spaceComplexity: 'O(1)',
      });
    }
    sorted.push(i);
  }

  steps.push({
    index: steps.length,
    operation: 'Sorting Complete',
    explanation: `Selection Sort finished: [${arr.join(', ')}].`,
    array: [...arr],
    sortedIndices: [...sorted],
    resultText: `Sorted: [${arr.join(', ')}]`,
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
  });
  return steps;
}

export function buildInsertionSortSteps(input: number[]): DsaStep[] {
  const arr = [...input];
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Start Insertion Sort',
      explanation: `Treat index 0 as sorted, then insert each next element into its proper position on the left.`,
      array: [...arr],
      sortedIndices: [0],
      timeComplexity: 'O(n²)',
      spaceComplexity: 'O(1)',
    },
  ];

  for (let i = 1; i < arr.length; i++) {
    const key = arr[i];
    let j = i - 1;
    steps.push({
      index: steps.length,
      operation: `Pick key = ${key} (index ${i})`,
      explanation: `Shift any larger elements in sorted prefix [0..${i - 1}] one slot to the right.`,
      array: [...arr],
      activeIndices: [i],
      sortedIndices: Array.from({ length: i }, (_, k) => k),
      timeComplexity: 'O(n²)',
      spaceComplexity: 'O(1)',
    });
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      steps.push({
        index: steps.length,
        operation: `Shift ${arr[j]} right`,
        explanation: `${arr[j]} > ${key}, so move it from index ${j} to ${j + 1}.`,
        array: [...arr],
        comparedIndices: [j, j + 1],
        timeComplexity: 'O(n²)',
        spaceComplexity: 'O(1)',
      });
      j--;
    }
    arr[j + 1] = key;
    steps.push({
      index: steps.length,
      operation: `Insert ${key} at index ${j + 1}`,
      explanation: `Prefix [0..${i}] is now sorted: [${arr.slice(0, i + 1).join(', ')}].`,
      array: [...arr],
      activeIndices: [j + 1],
      sortedIndices: Array.from({ length: i + 1 }, (_, k) => k),
      timeComplexity: 'O(n²)',
      spaceComplexity: 'O(1)',
    });
  }

  steps.push({
    index: steps.length,
    operation: 'Sorting Complete',
    explanation: `Insertion Sort finished: [${arr.join(', ')}].`,
    array: [...arr],
    sortedIndices: arr.map((_, i) => i),
    resultText: `Sorted: [${arr.join(', ')}]`,
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
  });
  return steps;
}

export function buildMergeSortSteps(input: number[]): DsaStep[] {
  const arr = [...input];
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Start Merge Sort',
      explanation: `Divide-and-conquer algorithm: split recursively into halves, then merge sorted halves back together.`,
      array: [...arr],
      timeComplexity: 'O(n log n)',
      spaceComplexity: 'O(n)',
    },
  ];

  function mergeSort(l: number, r: number) {
    if (l >= r) return;
    const m = Math.floor((l + r) / 2);
    mergeSort(l, m);
    mergeSort(m + 1, r);

    const left = arr.slice(l, m + 1);
    const right = arr.slice(m + 1, r + 1);
    let i = 0;
    let j = 0;
    let k = l;

    steps.push({
      index: steps.length,
      operation: `Merge [${left.join(', ')}] and [${right.join(', ')}]`,
      explanation: `Compare front elements of both sorted subarrays and place the smaller value into index ${l}..${r}.`,
      array: [...arr],
      comparedIndices: Array.from({ length: r - l + 1 }, (_, x) => l + x),
      timeComplexity: 'O(n log n)',
      spaceComplexity: 'O(n)',
    });

    while (i < left.length && j < right.length) {
      if (left[i] <= right[j]) {
        arr[k++] = left[i++];
      } else {
        arr[k++] = right[j++];
      }
    }
    while (i < left.length) arr[k++] = left[i++];
    while (j < right.length) arr[k++] = right[j++];

    steps.push({
      index: steps.length,
      operation: `Merged range [${l}..${r}]`,
      explanation: `Range [${l}..${r}] is now sorted: [${arr.slice(l, r + 1).join(', ')}].`,
      array: [...arr],
      activeIndices: Array.from({ length: r - l + 1 }, (_, x) => l + x),
      timeComplexity: 'O(n log n)',
      spaceComplexity: 'O(n)',
    });
  }

  mergeSort(0, arr.length - 1);
  steps.push({
    index: steps.length,
    operation: 'Sorting Complete',
    explanation: `Merge Sort finished in guaranteed O(n log n) time: [${arr.join(', ')}].`,
    array: [...arr],
    sortedIndices: arr.map((_, idx) => idx),
    resultText: `Sorted: [${arr.join(', ')}]`,
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
  });
  return steps;
}

export function buildStackDemoSteps(val: number): DsaStep[] {
  const s = [10, 20];
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Initial Stack',
      explanation: 'Stack follows LIFO (Last In, First Out). Top element is 20.',
      stack: [...s],
      timeComplexity: 'O(1)',
      spaceComplexity: 'O(n)',
    },
  ];
  s.push(val);
  steps.push({
    index: 1,
    operation: `Push(${val})`,
    explanation: `Added ${val} onto the top of the stack. Top is now ${val}.`,
    stack: [...s],
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(n)',
  });
  steps.push({
    index: 2,
    operation: 'Peek()',
    explanation: `Inspect top element without removing it: returns ${s[s.length - 1]}.`,
    stack: [...s],
    resultText: `Peek -> ${s[s.length - 1]}`,
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(n)',
  });
  const popped = s.pop();
  steps.push({
    index: 3,
    operation: `Pop() -> ${popped}`,
    explanation: `Removed top element ${popped}. New top element is ${s[s.length - 1] ?? 'empty'}.`,
    stack: [...s],
    resultText: `Popped ${popped}`,
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(n)',
  });
  return steps;
}

export function buildQueueDemoSteps(val: number): DsaStep[] {
  const q = [10, 20];
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Initial Queue',
      explanation: 'Queue follows FIFO (First In, First Out). Front is 10, rear is 20.',
      queue: [...q],
      timeComplexity: 'O(1)',
      spaceComplexity: 'O(n)',
    },
  ];
  q.push(val);
  steps.push({
    index: 1,
    operation: `Enqueue(${val})`,
    explanation: `Added ${val} to the rear of the queue. Front stays ${q[0]}.`,
    queue: [...q],
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(n)',
  });
  const removed = q.shift();
  steps.push({
    index: 2,
    operation: `Dequeue() -> ${removed}`,
    explanation: `Served front element ${removed}. Next at front is ${q[0] ?? 'empty'}.`,
    queue: [...q],
    resultText: `Dequeued ${removed}`,
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(n)',
  });
  return steps;
}

export function buildLinkedListSteps(newVal: number): DsaStep[] {
  const nodes = [10, 20, 30];
  const render = (arr: number[], activeIdx = -1) =>
    arr.map((v, i) => ({
      id: `n-${i}`,
      value: v,
      active: i === activeIdx,
      nextLabel: i === arr.length - 1 ? 'NULL' : `Node(${arr[i + 1]})`,
    }));

  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Initial Singly Linked List',
      explanation: 'Each node stores a value and a `next` link pointing to the following node (ending at NULL).',
      linkedList: render(nodes),
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(n)',
    },
    {
      index: 1,
      operation: `Traverse to Tail Node`,
      explanation: `Follow next pointers from head (10) -> 20 -> 30 (tail where next == NULL).`,
      linkedList: render(nodes, 2),
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
    },
  ];
  nodes.push(newVal);
  steps.push({
    index: 2,
    operation: `Link New Tail Node (${newVal})`,
    explanation: `Update Node(30).next from NULL to Node(${newVal}), and set Node(${newVal}).next = NULL.`,
    linkedList: render(nodes, 3),
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
  });
  nodes.splice(1, 1);
  steps.push({
    index: 3,
    operation: 'Delete Middle Node (20)',
    explanation: `Bypass Node(20) by pointing Node(10).next directly to Node(30).`,
    linkedList: render(nodes, 0),
    resultText: `List: ${nodes.join(' -> ')} -> NULL`,
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
  });
  return steps;
}

export function buildBstSteps(insertVal: number): DsaStep[] {
  const baseNodes: { value: number; parent: number | null; side: 'root' | 'left' | 'right'; active?: boolean }[] = [
    { value: 50, parent: null, side: 'root' },
    { value: 30, parent: 50, side: 'left' },
    { value: 70, parent: 50, side: 'right' },
    { value: 20, parent: 30, side: 'left' },
    { value: 40, parent: 30, side: 'right' },
  ];

  const steps: DsaStep[] = [
    {
      index: 0,
      operation: 'Initial Binary Search Tree',
      explanation: 'Every node keeps smaller values in its left subtree and larger values in its right subtree.',
      treeNodes: baseNodes.map((n) => ({ ...n })),
      timeComplexity: 'O(log n) avg',
      spaceComplexity: 'O(n)',
    },
  ];

  const side: 'left' | 'right' = insertVal < 50 ? 'left' : 'right';
  const parent = insertVal < 50 ? (insertVal < 30 ? 20 : 40) : 70;
  const attachSide: 'left' | 'right' = insertVal < parent ? 'left' : 'right';

  steps.push({
    index: 1,
    operation: `Compare ${insertVal} with Root (50)`,
    explanation: `${insertVal} is ${insertVal < 50 ? 'smaller' : 'greater'} than 50, so branch ${side}.`,
    treeNodes: baseNodes.map((n) => ({ ...n, active: n.value === 50 })),
    timeComplexity: 'O(log n) avg',
    spaceComplexity: 'O(1)',
  });

  const updated = [
    ...baseNodes.map((n) => ({ ...n, active: n.value === parent })),
    { value: insertVal, parent, side: attachSide, active: true },
  ];
  const inorder = updated.map((n) => n.value).sort((a, b) => a - b);

  steps.push({
    index: 2,
    operation: `Insert ${insertVal} as ${attachSide} child of ${parent}`,
    explanation: `Attached ${insertVal} under node ${parent}. Inorder traversal yields sorted order: [${inorder.join(', ')}].`,
    treeNodes: updated,
    treeOrder: inorder,
    resultText: `Inorder: ${inorder.join(' -> ')}`,
    timeComplexity: 'O(log n) avg',
    spaceComplexity: 'O(n)',
  });
  return steps;
}

export function buildGraphSteps(mode: 'bfs' | 'dfs'): DsaStep[] {
  const adj: Record<string, string[]> = {
    A: ['B', 'C'],
    B: ['D', 'E'],
    C: ['F'],
    D: [],
    E: ['F'],
    F: [],
  };
  const visited = new Set<string>();
  const order: string[] = [];
  const frontier: string[] = ['A'];
  const steps: DsaStep[] = [
    {
      index: 0,
      operation: `Start ${mode.toUpperCase()} at Node A`,
      explanation:
        mode === 'bfs'
          ? 'BFS uses a FIFO queue to explore level by level.'
          : 'DFS uses a LIFO stack to explore one branch deeply before backtracking.',
      graphVisited: [],
      graphFrontier: [...frontier],
      graphOrder: [],
      timeComplexity: 'O(V + E)',
      spaceComplexity: 'O(V)',
    },
  ];

  while (frontier.length > 0) {
    const curr = mode === 'bfs' ? frontier.shift()! : frontier.pop()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    order.push(curr);

    const neighbors = mode === 'bfs' ? adj[curr] : [...adj[curr]].reverse();
    for (const next of neighbors) {
      if (!visited.has(next)) {
        frontier.push(next);
      }
    }

    steps.push({
      index: steps.length,
      operation: `Visit Node ${curr}`,
      explanation: `Added ${curr} to traversal order. Frontier now holds [${frontier.join(', ') || 'empty'}].`,
      graphVisited: [...visited],
      graphFrontier: [...frontier],
      graphActiveEdge: adj[curr][0] ? [curr, adj[curr][0]] : undefined,
      graphOrder: [...order],
      resultText: `Order: ${order.join(' -> ')}`,
      timeComplexity: 'O(V + E)',
      spaceComplexity: 'O(V)',
    });
  }

  return steps;
}
