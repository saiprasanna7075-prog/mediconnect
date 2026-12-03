interface RedisEnv {
  url: string;
  token: string;
}

function getRedisEnv(): RedisEnv | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    '';
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    '';
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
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

export async function GET(request: Request): Promise<Response> {
  const env = getRedisEnv();
  const url = new URL(request.url);
  const medicalId = (url.searchParams.get('medicalId') || '').trim().toUpperCase();

  if (!env) {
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
      bundle: null
    });
  }

  try {
    const key = `mediconnect:patient:${medicalId}`;
    const data = await redisCommand(env, ['GET', key]);
    const raw = data?.result;
    const bundle = typeof raw === 'string' ? JSON.parse(raw) : null;
    return Response.json({
      ok: true,
      cloudConfigured: true,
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
  const env = getRedisEnv();
  if (!env) {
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

    const key = `mediconnect:patient:${medicalId}`;
    const existingRes = await redisCommand(env, ['GET', key]);
    let mergedBundle = body;

    if (typeof existingRes?.result === 'string') {
      try {
        const existing = JSON.parse(existingRes.result);
        mergedBundle = {
          patient: body.patient || existing.patient,
          records: mergeById(existing.records, body.records),
          prescriptions: mergeById(existing.prescriptions, body.prescriptions),
          labs: mergeById(existing.labs, body.labs),
          allergies: mergeById(existing.allergies, body.allergies),
          conditions: mergeById(existing.conditions, body.conditions),
          permissions: mergeById(existing.permissions, body.permissions),
          appointments: mergeById(existing.appointments, body.appointments),
          updatedAt: new Date().toISOString()
        };
      } catch {
        mergedBundle = { ...body, updatedAt: new Date().toISOString() };
      }
    } else {
      mergedBundle = { ...body, updatedAt: new Date().toISOString() };
    }

    await redisCommand(env, ['SET', key, JSON.stringify(mergedBundle)]);
    return Response.json({
      ok: true,
      cloudConfigured: true,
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
