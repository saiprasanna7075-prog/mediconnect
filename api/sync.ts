import { neon } from '@neondatabase/serverless';

interface RedisEnv {
  url: string;
  token: string;
}

interface PermissionLike {
  id: string;
  permissionStatus?: string;
  grantedAt?: string;
  revokedAt?: string;
  [key: string]: unknown;
}

function getPostgresUrl(): string {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

function getRedisEnv(): RedisEnv | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

let tableInitPromise: Promise<void> | null = null;

async function ensureSyncTable(databaseUrl: string) {
  const sql = neon(databaseUrl);
  if (!tableInitPromise) {
    tableInitPromise = sql`
      CREATE TABLE IF NOT EXISTS mediconnect_patient_sync (
        medical_id TEXT PRIMARY KEY,
        bundle JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `
      .then(() => undefined)
      .catch(err => {
        tableInitPromise = null;
        throw err;
      });
  }
  await tableInitPromise;
  return sql;
}

async function redisCommand(env: RedisEnv, args: unknown[]): Promise<any> {
  const res = await fetch(env.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(args)
  });
  if (!res.ok) {
    throw new Error(`Upstash REST error ${res.status}`);
  }
  return res.json();
}

function mergeById<T extends { id: string }>(existing: T[] = [], incoming: T[] = []): T[] {
  const map = new Map<string, T>();
  for (const item of existing || []) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of incoming || []) {
    if (item?.id) map.set(item.id, item);
  }
  return Array.from(map.values());
}

function mergePermissions(
  existing: PermissionLike[] = [],
  incoming: PermissionLike[] = []
): PermissionLike[] {
  const map = new Map<string, PermissionLike>();
  for (const item of existing || []) {
    if (item?.id) map.set(item.id, item);
  }

  for (const item of incoming || []) {
    if (!item?.id) continue;
    const prev = map.get(item.id);
    if (!prev) {
      map.set(item.id, item);
      continue;
    }

    const prevTime = new Date(prev.revokedAt || prev.grantedAt || 0).getTime();
    const nextTime = new Date(item.revokedAt || item.grantedAt || 0).getTime();
    // Prevent stale 'pending' from overwriting an already resolved decision unless strictly newer
    if (
      item.permissionStatus === 'pending' &&
      prev.permissionStatus &&
      prev.permissionStatus !== 'pending' &&
      nextTime <= prevTime
    ) {
      continue;
    }

    map.set(item.id, nextTime >= prevTime ? { ...prev, ...item } : prev);
  }

  return Array.from(map.values());
}

function mergeBundles(existing: any, body: any): any {
  if (!existing || typeof existing !== 'object') {
    return { ...body, updatedAt: new Date().toISOString() };
  }
  return {
    patient: body.patient || existing.patient,
    records: mergeById(existing.records, body.records),
    prescriptions: mergeById(existing.prescriptions, body.prescriptions),
    labs: mergeById(existing.labs, body.labs),
    allergies: mergeById(existing.allergies, body.allergies),
    conditions: mergeById(existing.conditions, body.conditions),
    permissions: mergePermissions(existing.permissions, body.permissions),
    appointments: mergeById(existing.appointments, body.appointments),
    updatedAt: new Date().toISOString()
  };
}

export async function GET(request: Request): Promise<Response> {
  const pgUrl = getPostgresUrl();
  const redisEnv = pgUrl ? null : getRedisEnv();
  const url = new URL(request.url);
  const medicalId = (url.searchParams.get('medicalId') || '').trim().toUpperCase();

  if (!pgUrl && !redisEnv) {
    return Response.json({
      ok: true,
      cloudConfigured: false,
      bundle: null
    });
  }

  if (!medicalId) {
    return Response.json({
      ok: true,
      cloudConfigured: true,
      provider: pgUrl ? 'neon-postgres' : 'upstash-redis',
      bundle: null
    });
  }

  try {
    if (pgUrl) {
      const sql = await ensureSyncTable(pgUrl);
      const rows = (await sql`
        SELECT bundle FROM mediconnect_patient_sync WHERE medical_id = ${medicalId} LIMIT 1
      `) as Array<{ bundle: unknown }>;
      const bundle = rows?.[0]?.bundle || null;
      return Response.json({
        ok: true,
        cloudConfigured: true,
        provider: 'neon-postgres',
        bundle
      });
    }

    const key = `mediconnect:patient:${medicalId}`;
    const data = await redisCommand(redisEnv!, ['GET', key]);
    const raw = data?.result;
    const bundle = typeof raw === 'string' ? JSON.parse(raw) : null;
    return Response.json({
      ok: true,
      cloudConfigured: true,
      provider: 'upstash-redis',
      bundle
    });
  } catch (err: any) {
    return Response.json(
      { ok: false, cloudConfigured: true, error: err?.message || 'Cloud lookup failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  const pgUrl = getPostgresUrl();
  const redisEnv = pgUrl ? null : getRedisEnv();

  if (!pgUrl && !redisEnv) {
    return Response.json({
      ok: true,
      cloudConfigured: false,
      saved: false
    });
  }

  try {
    const body = await request.json();
    const medicalId = String(body?.patient?.medicalId || '').trim().toUpperCase();
    if (!medicalId || !medicalId.startsWith('MC-')) {
      return Response.json(
        { ok: false, error: 'Valid patient medicalId is required' },
        { status: 400 }
      );
    }

    if (pgUrl) {
      const sql = await ensureSyncTable(pgUrl);
      const rows = (await sql`
        SELECT bundle FROM mediconnect_patient_sync WHERE medical_id = ${medicalId} LIMIT 1
      `) as Array<{ bundle: any }>;
      const mergedBundle = mergeBundles(rows?.[0]?.bundle, body);
      const serialized = JSON.stringify(mergedBundle);

      await sql`
        INSERT INTO mediconnect_patient_sync (medical_id, bundle, updated_at)
        VALUES (${medicalId}, ${serialized}::jsonb, NOW())
        ON CONFLICT (medical_id)
        DO UPDATE SET bundle = EXCLUDED.bundle, updated_at = NOW()
      `;

      return Response.json({
        ok: true,
        cloudConfigured: true,
        provider: 'neon-postgres',
        saved: true,
        medicalId
      });
    }

    const key = `mediconnect:patient:${medicalId}`;
    const existingRes = await redisCommand(redisEnv!, ['GET', key]);
    let existing: any = null;
    if (typeof existingRes?.result === 'string') {
      try {
        existing = JSON.parse(existingRes.result);
      } catch {
        existing = null;
      }
    }
    const mergedBundle = mergeBundles(existing, body);
    await redisCommand(redisEnv!, ['SET', key, JSON.stringify(mergedBundle)]);

    return Response.json({
      ok: true,
      cloudConfigured: true,
      provider: 'upstash-redis',
      saved: true,
      medicalId
    });
  } catch (err: any) {
    return Response.json(
      { ok: false, cloudConfigured: true, error: err?.message || 'Cloud save failed' },
      { status: 500 }
    );
  }
}
