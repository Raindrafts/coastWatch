// Supabase persistence for the API's in-memory collections.
//
// Request handlers keep working on plain arrays. Around each request this module
//   1. hydrates the arrays from Supabase (so every serverless instance sees the same data),
//   2. snapshots them, and
//   3. before the response is sent, upserts every record the handler added or changed.
// Requests are serialized per process so hydration never races a handler.
// When SUPABASE_URL is unset (or NODE_ENV=test) the API stays purely in-memory.
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Request, Response, NextFunction } from 'express';

type Row = Record<string, unknown>;
type DocRecord = { id: string };

export interface Collection<T extends DocRecord = any> {
  table: string;
  get: () => T[];
  set: (records: T[]) => void;
  toRow: (record: T) => Row;
  fromRow: (row: Row) => T;
  orderBy: { column: string; ascending: boolean };
  /** Records inserted when the table is empty (first run against a fresh database). */
  seed?: T[];
}

/** Helper for collections stored as `{ id, sort_key, data jsonb }`. */
export function documentCollection<T extends DocRecord>(
  table: string,
  get: () => T[],
  set: (records: T[]) => void,
  sortKey: (record: T) => string,
  ascending: boolean,
  seed?: T[]
): Collection<T> {
  return {
    table,
    get,
    set,
    toRow: r => ({ id: r.id, sort_key: sortKey(r), data: r }),
    fromRow: row => row.data as T,
    orderBy: { column: 'sort_key', ascending },
    seed
  };
}

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  '';

export const persistenceEnabled = !!(SUPABASE_URL && SUPABASE_KEY && process.env.NODE_ENV !== 'test');

export const supabase: SupabaseClient | null = persistenceEnabled
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

export const EVIDENCE_BUCKET = 'evidence';
export const evidencePublicPrefix = SUPABASE_URL
  ? `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/${EVIDENCE_BUCKET}/`
  : '';

export function createPersistence(collections: Collection[]) {
  let queue: Promise<void> = Promise.resolve();

  function acquire(): Promise<() => void> {
    let release!: () => void;
    const held = new Promise<void>(resolve => (release = resolve));
    const ready = queue.then(() => release);
    queue = queue.then(() => held);
    return ready;
  }

  async function hydrate() {
    await Promise.all(
      collections.map(async c => {
        const { data, error } = await supabase!
          .from(c.table)
          .select('*')
          .order(c.orderBy.column, { ascending: c.orderBy.ascending })
          .limit(5000);
        if (error) throw new Error(`Supabase read failed for ${c.table}: ${error.message}`);

        if (data.length === 0 && c.seed && c.seed.length > 0) {
          const seeded = c.seed.map(r => JSON.parse(JSON.stringify(r)));
          const { error: seedError } = await supabase!.from(c.table).upsert(seeded.map(c.toRow));
          if (seedError) throw new Error(`Supabase seed failed for ${c.table}: ${seedError.message}`);
          c.set(seeded);
          return;
        }
        c.set(data.map(row => c.fromRow(row as Row)));
      })
    );
  }

  type Snapshot = Map<string, Map<string, string>>;

  function snapshot(): Snapshot {
    const snap: Snapshot = new Map();
    for (const c of collections) {
      snap.set(c.table, new Map(c.get().map(r => [r.id, JSON.stringify(r)])));
    }
    return snap;
  }

  async function persist(before: Snapshot) {
    await Promise.all(
      collections.map(async c => {
        const prev = before.get(c.table)!;
        const changed = c.get().filter(r => prev.get(r.id) !== JSON.stringify(r));
        if (changed.length === 0) return;
        const { error } = await supabase!.from(c.table).upsert(changed.map(c.toRow));
        if (error) throw new Error(`Supabase write failed for ${c.table}: ${error.message}`);
      })
    );
  }

  /** Express middleware: hydrate → run handler → persist changes before responding. */
  function middleware() {
    return async (req: Request, res: Response, next: NextFunction) => {
      if (!persistenceEnabled || (req.method === 'GET' && /^\/(api\/)?uploads\//.test(req.path))) {
        return next();
      }

      const release = await acquire();
      let released = false;
      const done = () => {
        if (!released) {
          released = true;
          release();
        }
      };
      res.on('finish', done);
      res.on('close', done);

      try {
        await hydrate();
      } catch (err) {
        console.error(err);
        res.status(503).json({
          error: { code: 'DATABASE_UNAVAILABLE', message: err instanceof Error ? err.message : 'Database unavailable.' }
        });
        return;
      }

      if (req.method !== 'GET') {
        const before = snapshot();
        const originalJson = res.json.bind(res);
        res.json = ((body: unknown) => {
          persist(before).then(
            () => originalJson(body),
            err => {
              console.error(err);
              res.status(500);
              originalJson({
                error: { code: 'DATABASE_WRITE_FAILED', message: err instanceof Error ? err.message : 'Database write failed.' }
              });
            }
          );
          return res;
        }) as Response['json'];
      }

      next();
    };
  }

  return { middleware };
}
