import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Firestore } from 'firebase-admin/firestore';
import { getSupabaseServiceKey, getSupabaseUrl } from './config';

type DocData = Record<string, unknown>;
type WhereOp = '==' | '!=' | '<' | '<=' | '>' | '>=' | 'in' | 'not-in' | 'array-contains';

interface FilterSpec {
  field: string;
  op: WhereOp;
  value: unknown;
}

interface OrderSpec {
  field: string;
  direction: 'asc' | 'desc';
}

interface StoredRow {
  id: string;
  collection_name: string;
  parent_path: string;
  doc_id: string;
  data: DocData;
  created_at?: string;
  updated_at?: string;
}

const KNOWN_TABLES = new Set([
  'profiles',
  'roll_numbers',
  'courses',
  'course_modules',
  'course_lessons',
  'lesson_progress',
  'exercise_submissions',
  'assignments',
  'assignment_submissions',
  'xp_transactions',
  'learning_streaks',
  'student_achievements',
  'student_skills',
  'student_projects',
  'learning_roadmaps',
  'assessment_attempts',
  'certificates',
  'leaderboard_public',
  'announcements',
  'platform_settings',
  'admin_audit_logs',
  'ai_usage_logs',
  'ai_course_jobs',
  'code_execution_logs',
  'saved_code',
  'projects',
  'exams',
  'module_exams',
  'course_exams',
]);

function resolveTableForPath(path: string): string {
  const segments = path.split('/').filter(Boolean);
  if (segments.length >= 5 && segments[0] === 'courses' && segments[2] === 'modules' && segments[4] === 'lessons') {
    return 'course_lessons';
  }
  if (segments.length >= 3 && segments[0] === 'courses' && segments[2] === 'modules') {
    return 'course_modules';
  }
  const root = segments[0] ?? 'profiles';
  return KNOWN_TABLES.has(root) ? root : 'profiles';
}

function resolveTablesForCollectionGroup(groupName: string): string[] {
  switch (groupName) {
    case 'lessons':
      return ['lesson_progress'];
    case 'badges':
      return ['student_achievements'];
    case 'exams':
      return ['exams', 'module_exams', 'course_exams'];
    case 'projects':
      return ['student_projects'];
    case 'modules':
      return ['course_modules'];
    case 'course_lessons':
      return ['course_lessons'];
    default:
      return KNOWN_TABLES.has(groupName) ? [groupName] : [];
  }
}

function getNestedValue(obj: DocData, fieldPath: string): unknown {
  if (fieldPath === '__name__') return obj.id;
  const parts = fieldPath.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function setNestedValue(target: DocData, fieldPath: string, value: unknown): void {
  const parts = fieldPath.split('.');
  let cur: Record<string, unknown> = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!cur[key] || typeof cur[key] !== 'object' || Array.isArray(cur[key])) {
      cur[key] = {};
    }
    cur = cur[key] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]] = value;
}

function deepClone<T>(val: T): T {
  if (val === null || val === undefined || typeof val !== 'object') return val;
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(val);
  }
  return JSON.parse(JSON.stringify(val)) as T;
}

function matchesFilter(docId: string, data: DocData, filter: FilterSpec): boolean {
  const actual = filter.field === '__name__' ? docId : getNestedValue(data, filter.field);
  const expected = filter.value;

  switch (filter.op) {
    case '==':
      return actual === expected;
    case '!=':
      return actual !== expected;
    case '<':
      return actual != null && expected != null && (actual as string | number) < (expected as string | number);
    case '<=':
      return actual != null && expected != null && (actual as string | number) <= (expected as string | number);
    case '>':
      return actual != null && expected != null && (actual as string | number) > (expected as string | number);
    case '>=':
      return actual != null && expected != null && (actual as string | number) >= (expected as string | number);
    case 'in':
      return Array.isArray(expected) && expected.includes(actual);
    case 'not-in':
      return Array.isArray(expected) && !expected.includes(actual);
    case 'array-contains':
      return Array.isArray(actual) && actual.includes(expected);
    default:
      return false;
  }
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b));
}

let cachedClient: SupabaseClient | null = null;
let cachedClientKey = '';

function getClient(): SupabaseClient {
  const url = getSupabaseUrl();
  const key = getSupabaseServiceKey();
  if (!url || !key) {
    throw new Error('Supabase URL or Service Role Key is not configured.');
  }
  const cacheSig = `${url}:${key.slice(-8)}`;
  if (!cachedClient || cachedClientKey !== cacheSig) {
    cachedClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedClientKey = cacheSig;
  }
  return cachedClient;
}

class SupabaseDocSnapshot {
  readonly id: string;
  readonly ref: SupabaseDocRef;
  readonly exists: boolean;
  private readonly rawData: DocData | undefined;

  constructor(ref: SupabaseDocRef, data: DocData | undefined) {
    this.ref = ref;
    this.id = ref.id;
    this.exists = data !== undefined;
    this.rawData = data ? deepClone(data) : undefined;
  }

  data(): DocData | undefined {
    return this.rawData ? deepClone(this.rawData) : undefined;
  }

  get(fieldPath: string): unknown {
    return this.rawData ? getNestedValue(this.rawData, fieldPath) : undefined;
  }
}

class SupabaseQuerySnapshot {
  readonly docs: SupabaseDocSnapshot[];
  readonly size: number;
  readonly empty: boolean;

  constructor(docs: SupabaseDocSnapshot[]) {
    this.docs = docs;
    this.size = docs.length;
    this.empty = docs.length === 0;
  }

  forEach(callback: (doc: SupabaseDocSnapshot) => void): void {
    this.docs.forEach(callback);
  }
}

class SupabaseDocRef {
  readonly path: string;
  readonly id: string;
  private readonly parentPath: string;
  private readonly collectionName: string;
  private readonly tableName: string;

  constructor(collectionPath: string, docId: string) {
    const cleanParent = collectionPath.replace(/^\/+|\/+$/g, '');
    const parts = cleanParent.split('/').filter(Boolean);
    this.parentPath = cleanParent;
    this.collectionName = parts[parts.length - 1] ?? '';
    this.id = docId;
    this.path = `${cleanParent}/${docId}`;
    this.tableName = resolveTableForPath(this.path);
  }

  collection(subCollectionName: string): SupabaseCollectionRef {
    return new SupabaseCollectionRef(`${this.path}/${subCollectionName}`);
  }

  async get(): Promise<SupabaseDocSnapshot> {
    const client = getClient();
    const { data, error } = await client
      .from(this.tableName)
      .select('data')
      .eq('id', this.path)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase GET ${this.path} failed: ${error.message}`);
    }
    return new SupabaseDocSnapshot(this, data ? (data.data as DocData) : undefined);
  }

  async set(docData: DocData, options?: { merge?: boolean }): Promise<void> {
    const client = getClient();
    let payload: DocData = deepClone(docData);

    if (options?.merge) {
      const existing = await this.get();
      if (existing.exists) {
        payload = { ...(existing.data() ?? {}), ...payload };
      }
    }

    const row: StoredRow = {
      id: this.path,
      collection_name: this.collectionName,
      parent_path: this.parentPath === this.collectionName ? '' : this.parentPath,
      doc_id: this.id,
      data: payload,
      updated_at: new Date().toISOString(),
    };

    const { error } = await client.from(this.tableName).upsert(row, { onConflict: 'id' });
    if (error) {
      throw new Error(`Supabase SET ${this.path} failed: ${error.message}`);
    }
  }

  async update(updates: DocData): Promise<void> {
    const client = getClient();
    const existing = await this.get();
    if (!existing.exists) {
      throw new Error(`Document does not exist: ${this.path}`);
    }
    const merged = existing.data() ?? {};
    for (const [key, val] of Object.entries(updates)) {
      if (key.includes('.')) {
        setNestedValue(merged, key, deepClone(val));
      } else {
        merged[key] = deepClone(val);
      }
    }

    const { error } = await client
      .from(this.tableName)
      .update({ data: merged, updated_at: new Date().toISOString() })
      .eq('id', this.path);

    if (error) {
      throw new Error(`Supabase UPDATE ${this.path} failed: ${error.message}`);
    }
  }

  async delete(): Promise<void> {
    const client = getClient();
    const { error } = await client.from(this.tableName).delete().eq('id', this.path);
    if (error) {
      throw new Error(`Supabase DELETE ${this.path} failed: ${error.message}`);
    }
  }
}

const SAFE_JSON_FIELD_REGEX = /^[a-zA-Z0-9_]+$/;

function applyJsonFilter(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: any,
  filter: FilterSpec
): { query: typeof query; pushed: boolean } {
  const { field, op, value } = filter;
  if (field === '__name__' && op === '==' && typeof value === 'string') {
    return { query: query.eq('doc_id', value), pushed: true };
  }
  // Only push flat, alphanumeric JSONB scalar equality/in filters; nested or non-identifier paths stay in JS filter
  if (!SAFE_JSON_FIELD_REGEX.test(field) || field === '__name__') {
    return { query, pushed: false };
  }
  const col = `data->>${field}`;
  if (op === '==' && (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')) {
    return { query: query.eq(col, String(value)), pushed: true };
  }
  if (
    op === 'in' &&
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 30 &&
    value.every((v) => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
  ) {
    return { query: query.in(col, value.map(String)), pushed: true };
  }
  return { query, pushed: false };
}

class SupabaseQuery {
  protected readonly collectionPath: string;
  protected readonly isGroup: boolean;
  protected readonly filters: FilterSpec[];
  protected readonly orders: OrderSpec[];
  protected readonly limitCount: number | null;

  constructor(
    collectionPath: string,
    isGroup: boolean,
    filters: FilterSpec[] = [],
    orders: OrderSpec[] = [],
    limitCount: number | null = null
  ) {
    this.collectionPath = collectionPath.replace(/^\/+|\/+$/g, '');
    this.isGroup = isGroup;
    this.filters = filters;
    this.orders = orders;
    this.limitCount = limitCount;
  }

  where(field: string, op: WhereOp, value: unknown): SupabaseQuery {
    return new SupabaseQuery(
      this.collectionPath,
      this.isGroup,
      [...this.filters, { field, op, value }],
      this.orders,
      this.limitCount
    );
  }

  orderBy(field: string, direction: 'asc' | 'desc' = 'asc'): SupabaseQuery {
    return new SupabaseQuery(
      this.collectionPath,
      this.isGroup,
      this.filters,
      [...this.orders, { field, direction }],
      this.limitCount
    );
  }

  limit(n: number): SupabaseQuery {
    return new SupabaseQuery(this.collectionPath, this.isGroup, this.filters, this.orders, n);
  }

  count(): { get: () => Promise<{ data: () => { count: number } }> } {
    return {
      get: async () => {
        if (!this.isGroup && this.orders.length === 0 && this.limitCount === null) {
          const client = getClient();
          const table = resolveTableForPath(this.collectionPath);
          const parentFilter = this.collectionPath.includes('/') ? this.collectionPath : '';
          let q = client
            .from(table)
            .select('id', { count: 'exact', head: true })
            .eq('parent_path', parentFilter);
          let allPushed = true;
          for (const f of this.filters) {
            const res = applyJsonFilter(q, f);
            q = res.query;
            if (!res.pushed) allPushed = false;
          }
          if (allPushed) {
            const { count, error } = await q;
            if (!error && typeof count === 'number') {
              return { data: () => ({ count }) };
            }
          }
        }
        const snap = await this.get();
        return {
          data: () => ({ count: snap.size }),
        };
      },
    };
  }

  async get(): Promise<SupabaseQuerySnapshot> {
    const client = getClient();
    const rows: StoredRow[] = [];

    if (this.isGroup) {
      const tables = resolveTablesForCollectionGroup(this.collectionPath);
      const groupCollectionFilter =
        this.collectionPath === 'course_lessons' ? 'lessons' : this.collectionPath;
      const results = await Promise.all(
        tables.map(async (table) => {
          let q = client
            .from(table)
            .select('id, collection_name, parent_path, doc_id, data')
            .eq('collection_name', groupCollectionFilter);
          for (const f of this.filters) {
            q = applyJsonFilter(q, f).query;
          }
          const { data, error } = await q;
          if (error) {
            throw new Error(`Supabase GROUP GET ${this.collectionPath} (${table}) failed: ${error.message}`);
          }
          return (data ?? []) as StoredRow[];
        })
      );
      for (const batch of results) rows.push(...batch);
    } else {
      const table = resolveTableForPath(this.collectionPath);
      const isTopLevel = !this.collectionPath.includes('/');
      const parentFilter = isTopLevel ? '' : this.collectionPath;

      let q = client
        .from(table)
        .select('id, collection_name, parent_path, doc_id, data')
        .eq('parent_path', parentFilter);

      let allPushed = true;
      for (const f of this.filters) {
        const res = applyJsonFilter(q, f);
        q = res.query;
        if (!res.pushed) allPushed = false;
      }

      if (allPushed && this.orders.length === 0 && this.limitCount !== null && this.limitCount >= 0) {
        q = q.limit(this.limitCount);
      }

      const { data, error } = await q;

      if (error) {
        throw new Error(`Supabase GET ${this.collectionPath} failed: ${error.message}`);
      }
      rows.push(...((data ?? []) as StoredRow[]));
    }

    let matched = rows.filter((row) =>
      this.filters.every((f) => matchesFilter(row.doc_id, row.data ?? {}, f))
    );

    if (this.orders.length > 0) {
      matched = [...matched].sort((a, b) => {
        for (const order of this.orders) {
          const av = order.field === '__name__' ? a.doc_id : getNestedValue(a.data ?? {}, order.field);
          const bv = order.field === '__name__' ? b.doc_id : getNestedValue(b.data ?? {}, order.field);
          const cmp = compareValues(av, bv);
          if (cmp !== 0) {
            return order.direction === 'desc' ? -cmp : cmp;
          }
        }
        return 0;
      });
    }

    if (this.limitCount !== null && this.limitCount >= 0) {
      matched = matched.slice(0, this.limitCount);
    }

    const docs = matched.map((row) => {
      const docParent = row.parent_path || row.collection_name;
      const ref = new SupabaseDocRef(docParent, row.doc_id);
      return new SupabaseDocSnapshot(ref, row.data ?? {});
    });

    return new SupabaseQuerySnapshot(docs);
  }
}

class SupabaseCollectionRef extends SupabaseQuery {
  readonly id: string;
  readonly path: string;

  constructor(collectionPath: string) {
    super(collectionPath, false);
    const parts = this.collectionPath.split('/').filter(Boolean);
    this.id = parts[parts.length - 1] ?? '';
    this.path = this.collectionPath;
  }

  doc(docId?: string): SupabaseDocRef {
    const id = docId || crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    return new SupabaseDocRef(this.collectionPath, id);
  }

  async add(docData: DocData): Promise<SupabaseDocRef> {
    const ref = this.doc();
    await ref.set(docData);
    return ref;
  }
}

class SupabaseWriteBatch {
  private readonly ops: (() => Promise<void>)[] = [];

  set(ref: SupabaseDocRef, data: DocData, options?: { merge?: boolean }): SupabaseWriteBatch {
    this.ops.push(() => ref.set(data, options));
    return this;
  }

  update(ref: SupabaseDocRef, data: DocData): SupabaseWriteBatch {
    this.ops.push(() => ref.update(data));
    return this;
  }

  delete(ref: SupabaseDocRef): SupabaseWriteBatch {
    this.ops.push(() => ref.delete());
    return this;
  }

  async commit(): Promise<void> {
    for (let i = 0; i < this.ops.length; i += 20) {
      await Promise.all(this.ops.slice(i, i + 20).map((op) => op()));
    }
  }
}

class SupabaseTransaction {
  async get(target: SupabaseDocRef | SupabaseQuery): Promise<SupabaseDocSnapshot | SupabaseQuerySnapshot> {
    return target.get();
  }

  set(ref: SupabaseDocRef, data: DocData, options?: { merge?: boolean }): SupabaseTransaction {
    // Queue asynchronously? No — execute directly when called inside runTransaction
    // (Wait: Firestore tx.set/update/delete are synchronous inside callback; we buffer and flush after fn returns!)
    this.pending.push(() => ref.set(data, options));
    return this;
  }

  update(ref: SupabaseDocRef, data: DocData): SupabaseTransaction {
    this.pending.push(() => ref.update(data));
    return this;
  }

  delete(ref: SupabaseDocRef): SupabaseTransaction {
    this.pending.push(() => ref.delete());
    return this;
  }

  private readonly pending: (() => Promise<void>)[] = [];

  async flush(): Promise<void> {
    for (const op of this.pending) {
      await op();
    }
  }
}

class SupabaseFirestoreAdapter {
  collection(name: string): SupabaseCollectionRef {
    return new SupabaseCollectionRef(name);
  }

  doc(path: string): SupabaseDocRef {
    const clean = path.replace(/^\/+|\/+$/g, '');
    const parts = clean.split('/').filter(Boolean);
    const docId = parts.pop() ?? '';
    return new SupabaseDocRef(parts.join('/'), docId);
  }

  collectionGroup(name: string): SupabaseQuery {
    return new SupabaseQuery(name, true);
  }

  batch(): SupabaseWriteBatch {
    return new SupabaseWriteBatch();
  }

  async runTransaction<T>(updateFn: (tx: SupabaseTransaction) => Promise<T>): Promise<T> {
    const tx = new SupabaseTransaction();
    const result = await updateFn(tx);
    await tx.flush();
    return result;
  }
}

let cachedAdapter: SupabaseFirestoreAdapter | null = null;

export function getSupabaseAdminDb(): Firestore {
  if (!cachedAdapter) {
    cachedAdapter = new SupabaseFirestoreAdapter();
  }
  return cachedAdapter as unknown as Firestore;
}
