/**
 * Rich demo content for the PawMatch app (caregivers on map, bookings, chat, notifications).
 *
 * Prerequisites:
 *   1. Apply supabase/migrations/00001_initial_schema.sql in the Supabase SQL editor.
 *   2. Run: npm run seed:test-users
 *   3. Add SUPABASE_SERVICE_ROLE_KEY to .env (same as seed-test-users).
 *
 * Run: npm run seed:demo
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
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SEED_PASSWORD = 'PawMatchTest2026!';

const OWNER_EMAIL = 'pawmatch-seed-owner@example.com';
const CAREGIVER_EMAIL = 'pawmatch-seed-caregiver@example.com';

const DEMO_TAG = '[PawMatch demo]';

const EXTRA_CAREGIVERS = [
  {
    email: 'pawmatch-demo-jordan@example.com',
    full_name: 'Jordan Lee',
    headline: 'Early riser — walks before work',
    bio: 'I cover the Marina & Cow Hollow. GPS updates every walk.',
    experience_years: 4,
    rating_avg: 4.92,
    rating_count: 34,
    lat: 37.8055,
    lng: -122.4311,
    city: 'San Francisco',
  },
  {
    email: 'pawmatch-demo-rio@example.com',
    full_name: 'Rio Santos',
    headline: 'Cats + small dogs · meds OK',
    bio: 'Former vet tech assistant. Gentle with anxious pets.',
    experience_years: 7,
    rating_avg: 4.78,
    rating_count: 56,
    lat: 37.7599,
    lng: -122.4148,
    city: 'San Francisco',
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

async function ensureProfileRow(db, userId) {
  const { data: existing, error: selErr } = await db.from('profiles').select('id').eq('id', userId).maybeSingle();
  if (selErr) throw selErr;
  if (existing) return;
  const { error: insErr } = await db.from('profiles').insert({ id: userId });
  if (insErr) throw insErr;
}

/** Drop columns PostgREST says are missing until update succeeds. */
async function safeProfileUpdate(db, userId, fields) {
  let f = { ...fields };
  for (let attempt = 0; attempt < 12; attempt++) {
    if (Object.keys(f).length === 0) return;
    const { error } = await db.from('profiles').update(f).eq('id', userId);
    if (!error) return;
    const m = String(error.message ?? '').match(/Could not find the '(\w+)' column/);
    if (error.code !== 'PGRST204' || !m) throw error;
    delete f[m[1]];
  }
}

async function upsertCaregiverStack(db, userId, row) {
  await db.from('profiles').update({ role: 'caregiver' }).eq('id', userId);
  await safeProfileUpdate(db, userId, {
    display_name: row.full_name,
    city: row.city,
    latitude: row.lat,
    longitude: row.lng,
  });

  const { error: cge } = await db.from('caregiver_profiles').upsert(
    {
      user_id: userId,
      headline: row.headline,
      bio: row.bio,
      experience_years: row.experience_years,
      rating_avg: row.rating_avg,
      rating_count: row.rating_count,
      is_featured: false,
      response_time_minutes: 25,
    },
    { onConflict: 'user_id' },
  );
  if (cge) throw cge;

  await db.from('caregiver_services').delete().eq('caregiver_id', userId);
  const { error: se } = await db.from('caregiver_services').insert([
    {
      caregiver_id: userId,
      service_type: 'dog_walking',
      title: 'Standard walk',
      description: 'Leashed walk in your neighborhood.',
      base_price_cents: 2200,
      duration_minutes: 25,
      active: true,
    },
    {
      caregiver_id: userId,
      service_type: 'pet_sitting',
      title: 'Home visit',
      description: 'Check-in, feed, and play.',
      base_price_cents: 4000,
      duration_minutes: 45,
      active: true,
    },
  ]);
  if (se) throw se;

  await db.from('caregiver_availability').delete().eq('caregiver_id', userId);
  const { error: ae } = await db.from('caregiver_availability').insert([
    { caregiver_id: userId, day_of_week: 2, start_time: '08:00', end_time: '12:00' },
    { caregiver_id: userId, day_of_week: 4, start_time: '13:00', end_time: '18:00' },
  ]);
  if (ae) throw ae;
}

const REQUIRED_DEMO_TABLES = [
  'profiles',
  'caregiver_profiles',
  'caregiver_services',
  'caregiver_availability',
  'pets',
  'bookings',
  'conversations',
  'messages',
  'reviews',
  'favorites',
  'notifications',
  'caregiver_gallery',
];

async function reportPublicTableStatus(db) {
  const rows = [];
  for (const name of REQUIRED_DEMO_TABLES) {
    const { error } = await db.from(name).select('*').limit(1);
    let status = 'ok (reachable)';
    if (error?.code === 'PGRST205' || /Could not find the table/i.test(String(error?.message ?? ''))) {
      status = 'MISSING — not in PostgREST schema (migration not applied?)';
    } else if (error) {
      status = `error ${error.code}: ${error.message}`;
    }
    rows.push(`  ${name.padEnd(22)} ${status}`);
  }
  return rows.join('\n');
}

function supabaseHostHint(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '(invalid URL)';
  }
}

async function clearDemoArtifacts(db, ownerId, primaryCgId) {
  const { data: rows, error: qe } = await db.from('bookings').select('id').eq('owner_id', ownerId).like('notes', `%${DEMO_TAG}%`);
  if (qe) throw qe;
  const ids = (rows ?? []).map((r) => r.id);
  if (ids.length > 0) {
    await db.from('reviews').delete().in('booking_id', ids);
    await db.from('payments').delete().in('booking_id', ids);
    await db.from('conversations').delete().in('booking_id', ids);
    await db.from('bookings').delete().in('id', ids);
  }
  await db.from('conversations').delete().eq('owner_id', ownerId).eq('caregiver_id', primaryCgId);
}

async function main() {
  if (!SUPABASE_URL || !SERVICE_ROLE) {
    console.error('Missing EXPO_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env\n');
    process.exit(1);
  }

  const db = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error: probe } = await db.from('caregiver_profiles').select('user_id').limit(1);
  const missingCaregiverProfiles =
    probe?.code === 'PGRST205' || /Could not find the table.*caregiver_profiles/i.test(String(probe?.message ?? ''));
  if (missingCaregiverProfiles) {
    console.error(
      'This Supabase project does not expose the PawMatch tables yet (at least `caregiver_profiles` is missing).\n',
    );
    console.error(`API host from your .env: ${supabaseHostHint(SUPABASE_URL)}`);
    console.error('(Confirm this is the same project you open in the Supabase Dashboard.)\n');
    console.error('Table probe:\n' + (await reportPublicTableStatus(db)) + '\n');
    console.error('Fix — apply the full schema once:\n');
    console.error('  1. Supabase Dashboard → SQL Editor → New query');
    console.error('  2. Open this file in your editor:  supabase/migrations/00001_initial_schema.sql');
    console.error('  3. Paste the entire file → Run');
    console.error('  4. Table Editor → confirm you see `caregiver_profiles`, `bookings`, etc.');
    console.error('  5. In this folder:  npm run seed:test-users && npm run seed:demo\n');
    process.exit(1);
  }
  if (probe) throw probe;

  const ownerId = await findUserIdByEmail(db.auth.admin, OWNER_EMAIL);
  const primaryCgId = await findUserIdByEmail(db.auth.admin, CAREGIVER_EMAIL);
  if (!ownerId || !primaryCgId) {
    console.error(`Missing seed users. Run first: npm run seed:test-users\n  (need ${OWNER_EMAIL} and ${CAREGIVER_EMAIL})\n`);
    process.exit(1);
  }

  await ensureProfileRow(db, ownerId);
  await ensureProfileRow(db, primaryCgId);

  console.log('Seeding demo data…\n');

  await safeProfileUpdate(db, ownerId, {
    display_name: 'Alex Rivera',
    role: 'owner',
    city: 'San Francisco',
    latitude: 37.769,
    longitude: -122.431,
  });

  await upsertCaregiverStack(db, primaryCgId, {
    full_name: 'Seed Caregiver',
    headline: 'Reliable dog walking & drop-in visits',
    bio: 'Full-time caregiver near Dolores Park. Same-day walks when I have openings.',
    experience_years: 5,
    rating_avg: 4.85,
    rating_count: 12,
    lat: 37.7594,
    lng: -122.4267,
    city: 'San Francisco',
  });

  for (const row of EXTRA_CAREGIVERS) {
    const id = await ensureAuthUser(db.auth.admin, {
      email: row.email,
      password: SEED_PASSWORD,
      full_name: row.full_name,
    });
    await ensureProfileRow(db, id);
    await upsertCaregiverStack(db, id, row);
    console.log(`Caregiver  ${row.email}`);
  }

  const { data: pet } = await db.from('pets').select('id').eq('owner_id', ownerId).limit(1).maybeSingle();
  if (!pet?.id) {
    console.error('No pet for seed owner — run npm run seed:test-users first.\n');
    process.exit(1);
  }

  const { data: svc } = await db
    .from('caregiver_services')
    .select('id, caregiver_id')
    .eq('caregiver_id', primaryCgId)
    .eq('active', true)
    .limit(1)
    .maybeSingle();
  if (!svc?.id) {
    console.error('No services on primary caregiver — check caregiver_services rows.\n');
    process.exit(1);
  }

  await clearDemoArtifacts(db, ownerId, primaryCgId);

  const starts1 = new Date('2026-06-20T15:00:00.000Z');
  const ends1 = new Date('2026-06-20T15:30:00.000Z');
  const starts2 = new Date('2026-06-22T17:00:00.000Z');
  const ends2 = new Date('2026-06-22T18:00:00.000Z');
  const starts3 = new Date('2026-06-10T14:00:00.000Z');
  const ends3 = new Date('2026-06-10T15:00:00.000Z');

  const { data: b1, error: b1e } = await db
    .from('bookings')
    .insert({
      owner_id: ownerId,
      caregiver_id: primaryCgId,
      pet_id: pet.id,
      service_id: svc.id,
      status: 'pending',
      starts_at: starts1.toISOString(),
      ends_at: ends1.toISOString(),
      timezone: 'America/Los_Angeles',
      notes: `${DEMO_TAG} pending sample`,
      price_subtotal_cents: 2500,
      platform_fee_cents: 375,
      total_cents: 2875,
    })
    .select('id')
    .single();
  if (b1e) throw b1e;

  const { data: b2, error: b2e } = await db
    .from('bookings')
    .insert({
      owner_id: ownerId,
      caregiver_id: primaryCgId,
      pet_id: pet.id,
      service_id: svc.id,
      status: 'accepted',
      starts_at: starts2.toISOString(),
      ends_at: ends2.toISOString(),
      timezone: 'America/Los_Angeles',
      notes: `${DEMO_TAG} upcoming accepted`,
      price_subtotal_cents: 2500,
      platform_fee_cents: 375,
      total_cents: 2875,
    })
    .select('id')
    .single();
  if (b2e) throw b2e;

  const { data: b3, error: b3e } = await db
    .from('bookings')
    .insert({
      owner_id: ownerId,
      caregiver_id: primaryCgId,
      pet_id: pet.id,
      service_id: svc.id,
      status: 'completed',
      starts_at: starts3.toISOString(),
      ends_at: ends3.toISOString(),
      timezone: 'America/Los_Angeles',
      notes: `${DEMO_TAG} completed sample`,
      price_subtotal_cents: 2500,
      platform_fee_cents: 375,
      total_cents: 2875,
    })
    .select('id')
    .single();
  if (b3e) throw b3e;

  const { data: conv, error: cve } = await db
    .from('conversations')
    .insert({
      owner_id: ownerId,
      caregiver_id: primaryCgId,
      booking_id: b2.id,
      last_message_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (cve) throw cve;

  const { error: m1e } = await db.from('messages').insert({
    conversation_id: conv.id,
    sender_id: primaryCgId,
    body: `Hi Alex! I can confirm ${starts2.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} — does 5pm still work?`,
  });
  if (m1e) throw m1e;

  const { error: m2e } = await db.from('messages').insert({
    conversation_id: conv.id,
    sender_id: ownerId,
    body: 'Yes, 5pm works perfectly. See you then!',
  });
  if (m2e) throw m2e;

  await db.from('reviews').delete().eq('booking_id', b3.id).eq('reviewer_id', ownerId);
  const { error: revErr } = await db.from('reviews').insert({
    booking_id: b3.id,
    reviewer_id: ownerId,
    rating: 5,
    comment: 'Great walk — Buddy came home tired and happy. ' + DEMO_TAG,
  });
  if (revErr) throw revErr;

  await db.from('favorites').delete().match({ owner_id: ownerId, caregiver_id: primaryCgId });
  await db.from('favorites').insert({ owner_id: ownerId, caregiver_id: primaryCgId });

  await db.from('notifications').insert({
    user_id: ownerId,
    type: 'booking',
    title: 'Booking accepted',
    body: 'Your June 22 visit is confirmed.',
    data: { booking_id: b2.id },
  });

  await db.from('caregiver_gallery').delete().eq('caregiver_id', primaryCgId);
  await db.from('caregiver_gallery').insert([
    {
      caregiver_id: primaryCgId,
      image_url: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=800&q=80',
      sort_order: 0,
    },
    {
      caregiver_id: primaryCgId,
      image_url: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=800&q=80',
      sort_order: 1,
    },
  ]);

  console.log('\nDone. Demo includes:');
  console.log('  • Primary caregiver + 2 extra caregivers (SF pins) + services + gallery');
  console.log('  • 3 bookings (pending / accepted / completed) + review on completed');
  console.log('  • Conversation + messages, 1 favorite, 1 notification');
  console.log('\nSign in as owner: ' + OWNER_EMAIL + ' / ' + SEED_PASSWORD);
  console.log('Re-run is safe: demo bookings tagged ' + DEMO_TAG + ' are replaced each time.\n');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
