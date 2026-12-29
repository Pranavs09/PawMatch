/**
 * Creates confirmed Supabase Auth users + profile data for local QA.
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY in .env (Dashboard → Settings → API → service_role).
 * Never commit the service role or ship it in the mobile app.
 *
 * Run: npm run seed:test-users
 */
import { createClient } from '@supabase/supabase-js';
import { existsSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function loadDotEnv() {
  const p = join(root, '.env');
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i === -1) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[k] === undefined) process.env[k] = v;
  }
}

loadDotEnv();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
/** Never use EXPO_PUBLIC_* for this key — it must not ship in the app. */
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** Shared password for all seed accounts (change after first login if you want). */
const SEED_PASSWORD = 'PawMatchTest2026!';

const SEED_ACCOUNTS = [
  {
    email: 'pawmatch-seed-owner@example.com',
    full_name: 'Seed Pet Owner',
    kind: 'owner',
  },
  {
    email: 'pawmatch-seed-owner2@example.com',
    full_name: 'Seed Pet Owner Two',
    kind: 'owner',
  },
  {
    email: 'pawmatch-seed-caregiver@example.com',
    full_name: 'Seed Caregiver',
    kind: 'caregiver',
  },
];

async function findUserIdByEmail(admin, email) {
  let page = 1;
  const perPage = 200;
  for (let n = 0; n < 25; n++) {
    const { data, error } = await admin.listUsers({ page, perPage });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return hit.id;
    if (data.users.length < perPage) return null;
    page++;
  }
  return null;
}

async function ensureProfileRow(db, userId) {
  const { data: existing, error: selErr } = await db.from('profiles').select('id').eq('id', userId).maybeSingle();
  if (selErr) throw selErr;
  if (existing) return;
  const { error: insErr } = await db.from('profiles').insert({ id: userId });
  if (insErr) throw insErr;
}

async function ensureAuthUser(admin, { email, password, full_name }) {
  const existingId = await findUserIdByEmail(admin, email);
  if (existingId) {
    const { error } = await admin.updateUserById(existingId, {
      password,
      email_confirm: true,
      user_metadata: { full_name },
    });
    if (error) throw error;
    return existingId;
  }
  const { data, error } = await admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });
  if (error) throw error;
  return data.user.id;
}

function isMissingTable(error, tableName) {
  return (
    error &&
    (error.code === 'PGRST205' || String(error.message ?? '').includes('schema cache')) &&
    String(error.message ?? '').includes(tableName)
  );
}

async function seedCaregiverData(db, userId) {
  const { error: pe } = await db.from('profiles').update({ role: 'caregiver' }).eq('id', userId);
  if (pe) throw pe;

  const { error: cge } = await db.from('caregiver_profiles').upsert(
    {
      user_id: userId,
      headline: 'Reliable dog walking & drop-in visits',
      bio: 'Seed account for PawMatch QA. SF-based, flexible schedule.',
      experience_years: 5,
      rating_avg: 4.85,
      rating_count: 12,
      is_featured: true,
      response_time_minutes: 30,
    },
    { onConflict: 'user_id' },
  );
  if (cge) {
    if (isMissingTable(cge, 'caregiver_profiles')) {
      console.warn(
        '  (skip) No caregiver_profiles table — paste supabase/migrations/00001_initial_schema.sql into the Supabase SQL editor to create it.',
      );
      return;
    }
    throw cge;
  }

  await db.from('caregiver_services').delete().eq('caregiver_id', userId);

  const { error: se } = await db.from('caregiver_services').insert([
    {
      caregiver_id: userId,
      service_type: 'dog_walking',
      title: 'Neighborhood dog walk',
      description: '30-minute walk in your area.',
      base_price_cents: 2500,
      duration_minutes: 30,
      active: true,
    },
    {
      caregiver_id: userId,
      service_type: 'drop_in',
      title: 'Drop-in visit',
      description: 'Feed, water, and quick play session.',
      base_price_cents: 3500,
      duration_minutes: 45,
      active: true,
    },
  ]);
  if (se) throw se;

  await db.from('caregiver_availability').delete().eq('caregiver_id', userId);
  const { error: ae } = await db.from('caregiver_availability').insert([
    { caregiver_id: userId, day_of_week: 1, start_time: '09:00', end_time: '17:00' },
    { caregiver_id: userId, day_of_week: 3, start_time: '09:00', end_time: '17:00' },
    { caregiver_id: userId, day_of_week: 5, start_time: '10:00', end_time: '14:00' },
  ]);
  if (ae) throw ae;
}

async function seedOwnerPet(db, userId, petName) {
  await db.from('pets').delete().eq('owner_id', userId).eq('name', petName);
  const { error } = await db.from('pets').insert({
    owner_id: userId,
    name: petName,
  });
  if (error) throw error;
}

async function main() {
  if (!SUPABASE_URL || !SERVICE_ROLE) {
    console.error(
      '\nMissing configuration. Add to PawMatch/.env:\n' +
        '  EXPO_PUBLIC_SUPABASE_URL=...   (you likely already have this)\n' +
        '  SUPABASE_SERVICE_ROLE_KEY=...  (Supabase Dashboard → Project Settings → API → service_role)\n',
    );
    process.exit(1);
  }

  const db = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log('Seeding test users…\n');

  for (const row of SEED_ACCOUNTS) {
    const id = await ensureAuthUser(db.auth.admin, {
      email: row.email,
      password: SEED_PASSWORD,
      full_name: row.full_name,
    });
    console.log(`${row.kind.padEnd(10)} ${row.email}  →  ${id}`);

    await ensureProfileRow(db, id);

    if (row.kind === 'caregiver') {
      await seedCaregiverData(db, id);
    } else {
      const { error } = await db.from('profiles').update({ role: 'owner' }).eq('id', id);
      if (error) throw error;
    }

    if (row.email === 'pawmatch-seed-owner@example.com') {
      await seedOwnerPet(db, id, 'Seed Dog');
    }
    if (row.email === 'pawmatch-seed-owner2@example.com') {
      await seedOwnerPet(db, id, 'Seed Cat');
    }
  }

  console.log(
    '\nDone. Sign in with email + password:\n' +
      `  Password (all): ${SEED_PASSWORD}\n` +
      '  Owner:   pawmatch-seed-owner@example.com   (has pet "Seed Dog")\n' +
      '  Owner 2: pawmatch-seed-owner2@example.com  (has pet "Seed Cat")\n' +
      '  Caregiver: pawmatch-seed-caregiver@example.com  (role only until you run the full SQL migration)\n',
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
