import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';

function getPostgresUrl(): string {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = (storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

let authSchemaPromise: Promise<void> | null = null;

async function ensureAuthSchema(databaseUrl: string) {
  const sql = neon(databaseUrl);
  if (!authSchemaPromise) {
    authSchemaPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS mediconnect_accounts (
          id TEXT PRIMARY KEY,
          username TEXT NOT NULL,
          username_lower TEXT NOT NULL UNIQUE,
          email TEXT NOT NULL UNIQUE,
          role TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          profile JSONB NOT NULL DEFAULT '{}'::jsonb,
          user_data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS mediconnect_patient_sync (
          medical_id TEXT PRIMARY KEY,
          bundle JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch(err => {
      authSchemaPromise = null;
      throw err;
    });
  }
  await authSchemaPromise;
  return sql;
}

async function generateUniqueMedicalId(sql: ReturnType<typeof neon<false, false>>): Promise<string> {
  const year = new Date().getFullYear();
  for (let i = 0; i < 15; i++) {
    const num = Math.floor(10000 + Math.random() * 90000);
    const candidate = `MC-${year}-${num}`;
    const existing = (await sql`
      SELECT 1 FROM mediconnect_patient_sync WHERE medical_id = ${candidate} LIMIT 1
    `) as Array<unknown>;
    if (existing.length === 0) return candidate;
  }
  return `MC-${year}-${Date.now().toString().slice(-5)}`;
}

export async function GET(request: Request): Promise<Response> {
  const pgUrl = getPostgresUrl();
  if (!pgUrl) {
    return Response.json({ ok: true, cloudConfigured: false, doctors: [], hospitals: [] });
  }

  const url = new URL(request.url);
  const action = url.searchParams.get('action') || 'status';

  try {
    const sql = await ensureAuthSchema(pgUrl);
    if (action === 'doctors') {
      const rows = (await sql`
        SELECT profile FROM mediconnect_accounts WHERE role = 'doctor' ORDER BY created_at DESC LIMIT 200
      `) as Array<{ profile: unknown }>;
      const doctors = rows.map(r => r.profile).filter(Boolean);
      return Response.json({ ok: true, cloudConfigured: true, doctors });
    }

    const countRows = (await sql`SELECT COUNT(*)::int AS total FROM mediconnect_accounts`) as Array<{
      total: number;
    }>;
    return Response.json({
      ok: true,
      cloudConfigured: true,
      accountsCount: countRows?.[0]?.total ?? 0
    });
  } catch (err: any) {
    return Response.json(
      { ok: false, cloudConfigured: true, error: err?.message || 'Auth status check failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  const pgUrl = getPostgresUrl();
  if (!pgUrl) {
    return Response.json(
      { ok: false, cloudConfigured: false, error: 'Database is not configured on this server.' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const action = String(body?.action || '').trim();
    const sql = await ensureAuthSchema(pgUrl);

    if (action === 'register') {
      const role = String(body?.role || 'patient') as 'patient' | 'doctor' | 'hospital_admin';
      const username = String(body?.username || body?.fullName || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const password = String(body?.password || '');

      if (!username || username.length < 2) {
        return Response.json({ ok: false, error: 'Username must be at least 2 characters.' }, { status: 400 });
      }
      if (!email || !email.includes('@')) {
        return Response.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 });
      }
      if (!password || password.length < 6) {
        return Response.json(
          { ok: false, error: 'Password must be at least 6 characters long.' },
          { status: 400 }
        );
      }

      const usernameLower = username.toLowerCase();
      const dupEmail = (await sql`
        SELECT id FROM mediconnect_accounts WHERE email = ${email} LIMIT 1
      `) as Array<{ id: string }>;
      if (dupEmail.length > 0) {
        return Response.json(
          { ok: false, error: 'An account with this email address already exists.' },
          { status: 409 }
        );
      }

      const dupUser = (await sql`
        SELECT id FROM mediconnect_accounts WHERE username_lower = ${usernameLower} LIMIT 1
      `) as Array<{ id: string }>;
      if (dupUser.length > 0) {
        return Response.json(
          { ok: false, error: 'This username is already taken. Please choose another.' },
          { status: 409 }
        );
      }

      const now = new Date().toISOString();
      const userId = `u-${role === 'patient' ? 'pat' : role === 'doctor' ? 'doc' : 'adm'}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const fullName = String(body?.fullName || username).trim();
      const phone = String(body?.phone || '').trim();

      const userData = {
        id: userId,
        username,
        email,
        fullName,
        phone,
        role,
        createdAt: now
      };

      let profile: Record<string, unknown> = {};
      let generatedId: string | undefined;
      let patientProfile: Record<string, unknown> | undefined;
      let doctorProfile: Record<string, unknown> | undefined;
      let hospitalProfile: Record<string, unknown> | undefined;

      if (role === 'patient') {
        const medicalId = await generateUniqueMedicalId(sql);
        generatedId = medicalId;
        patientProfile = {
          id: `pat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          userId,
          medicalId,
          fullName,
          email,
          phone: phone || 'Not listed',
          dateOfBirth: String(body?.dateOfBirth || '1995-01-01'),
          gender: String(body?.gender || 'Other'),
          bloodGroup: String(body?.bloodGroup || 'O+'),
          address: String(body?.address || '').trim(),
          city: String(body?.city || 'India').trim(),
          emergencyContactName: String(body?.emergencyContactName || username).trim(),
          emergencyContactPhone: String(body?.emergencyContactPhone || phone || 'Not listed').trim(),
          emergencyContactRelation: String(body?.emergencyContactRelation || 'Family').trim(),
          isOrganDonor: body?.isOrganDonor !== undefined ? Boolean(body.isOrganDonor) : true,
          createdAt: now
        };
        profile = patientProfile;
      } else if (role === 'doctor') {
        const licenseNo =
          String(body?.medicalLicenseNumber || '').trim() ||
          `MCI-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
        generatedId = licenseNo;
        doctorProfile = {
          id: `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          userId,
          fullName: fullName.startsWith('Dr.') ? fullName : `Dr. ${fullName}`,
          email,
          phone: phone || 'Not listed',
          medicalLicenseNumber: licenseNo,
          specialization: String(body?.specialization || 'General Medicine').trim(),
          primaryHospitalId: String(body?.primaryHospitalId || 'hosp-1').trim(),
          primaryHospitalName: String(body?.primaryHospitalName || 'Affiliated Hospital').trim(),
          qualification: String(body?.qualification || 'MBBS, MD').trim(),
          yearsOfExperience: Number(body?.yearsOfExperience ?? 5),
          isVerified: true,
          department: String(body?.department || body?.specialization || 'General Medicine').trim(),
          createdAt: now
        };
        userData.fullName = doctorProfile.fullName as string;
        profile = doctorProfile;
      } else {
        const regNo =
          String(body?.registrationNumber || '').trim() ||
          `NABH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        generatedId = regNo;
        hospitalProfile = {
          id: `hosp-custom-${Date.now()}`,
          hospitalCode: `MC-HOSP-${Math.floor(5000 + Math.random() * 4999)}`,
          adminId: userId,
          name: String(body?.hospitalName || `${fullName} Medical Center`).trim(),
          registrationNumber: regNo,
          hospitalType: String(body?.hospitalType || 'Multi-Specialty'),
          contactEmail: email,
          phone: phone || 'Not listed',
          address: String(body?.address || 'Medical Campus').trim(),
          city: String(body?.city || 'India').trim(),
          state: String(body?.state || 'India').trim(),
          isVerified: true,
          createdAt: now
        };
        profile = hospitalProfile;
      }

      const passwordHash = hashPassword(password);
      const userJson = JSON.stringify(userData);
      const profileJson = JSON.stringify(profile);

      await sql`
        INSERT INTO mediconnect_accounts (
          id, username, username_lower, email, role, password_hash, profile, user_data
        ) VALUES (
          ${userId}, ${username}, ${usernameLower}, ${email}, ${role}, ${passwordHash}, ${profileJson}::jsonb, ${userJson}::jsonb
        )
      `;

      if (role === 'patient' && patientProfile?.medicalId) {
        const initialBundle = {
          patient: patientProfile,
          records: [],
          prescriptions: [],
          labs: [],
          allergies: [],
          conditions: [],
          permissions: [],
          appointments: [],
          updatedAt: now
        };
        const bundleJson = JSON.stringify(initialBundle);
        const medicalId = String(patientProfile.medicalId);
        await sql`
          INSERT INTO mediconnect_patient_sync (medical_id, bundle, updated_at)
          VALUES (${medicalId}, ${bundleJson}::jsonb, NOW())
          ON CONFLICT (medical_id)
          DO UPDATE SET bundle = EXCLUDED.bundle, updated_at = NOW()
        `;
      }

      return Response.json({
        ok: true,
        cloudConfigured: true,
        user: userData,
        patient: patientProfile,
        doctor: doctorProfile,
        hospital: hospitalProfile,
        generatedId
      });
    }

    if (action === 'login') {
      const identifier = String(body?.identifier || '').trim();
      const password = String(body?.password || '');
      const role = body?.role ? String(body.role) : undefined;

      if (!identifier || !password) {
        return Response.json(
          { ok: false, error: 'Username/Email and password are required.' },
          { status: 400 }
        );
      }

      const lower = identifier.toLowerCase();
      const upper = identifier.toUpperCase();

      const rows = (await sql`
        SELECT id, username, email, role, password_hash, profile, user_data
        FROM mediconnect_accounts
        WHERE email = ${lower}
           OR username_lower = ${lower}
           OR UPPER(COALESCE(profile->>'medicalId', '')) = ${upper}
           OR UPPER(COALESCE(profile->>'medicalLicenseNumber', '')) = ${upper}
        LIMIT 1
      `) as Array<{
        id: string;
        username: string;
        email: string;
        role: string;
        password_hash: string;
        profile: Record<string, unknown>;
        user_data: Record<string, unknown>;
      }>;

      if (rows.length === 0) {
        return Response.json(
          { ok: false, error: 'No account found with that username, email, or Medical ID.' },
          { status: 401 }
        );
      }

      const acc = rows[0];
      if (!verifyPassword(password, acc.password_hash)) {
        return Response.json({ ok: false, error: 'Incorrect password. Please try again.' }, { status: 401 });
      }

      if (role && acc.role !== role) {
        return Response.json(
          {
            ok: false,
            error: `This account is registered under the ${acc.role.replace('_', ' ')} portal. Switch tabs to sign in.`
          },
          { status: 403 }
        );
      }

      const userOut = {
        ...acc.user_data,
        username: acc.username
      };

      return Response.json({
        ok: true,
        cloudConfigured: true,
        user: userOut,
        patient: acc.role === 'patient' ? acc.profile : undefined,
        doctor: acc.role === 'doctor' ? acc.profile : undefined,
        hospital: acc.role === 'hospital_admin' ? acc.profile : undefined
      });
    }

    return Response.json({ ok: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return Response.json(
      { ok: false, cloudConfigured: true, error: err?.message || 'Auth request failed' },
      { status: 500 }
    );
  }
}
