# PawMatch

Cross-platform pet services marketplace (Expo + React Native + TypeScript). Backend targets **Supabase** (PostgreSQL, Auth, Realtime, Storage, Edge Functions) with **Stripe** for payments and **Expo** push notifications.

The React Native client lives in **`PawMatch/`**. A native SwiftUI shell for the same product lives in **`PawMatchNative/`** with **`PawMatch.xcodeproj`**.

## Prerequisites

- **Node.js 20+** (Expo SDK 54 / RN 0.81 expect Node ≥ 20.19)
- Xcode (iOS) and/or Android Studio (Android)
- Supabase project, Stripe account, Google Maps API keys for production maps

## Quick start

```bash
cd PawMatch
cp .env.example .env
# Fill EXPO_PUBLIC_* variables, then:
npm install --legacy-peer-deps
npm run start
```

Apply the SQL schema in Supabase (SQL editor or CLI):

- `supabase/migrations/00001_initial_schema.sql`

If the editor reports **`relation "profiles" already exists`**, you have a partial old schema. On a **dev** project only, run **`supabase/sql/dev_reset_pawmatch_public.sql`** first, then run `00001_initial_schema.sql` again.

If the app shows **“Could not load caregivers”** (often with an **infinite recursion** error in logs), run **`supabase/migrations/00002_fix_is_admin_rls_recursion.sql`** once in the SQL editor (fixes `is_admin()` under RLS).

Enable **Auth** providers (Email, Google, Apple) in the Supabase dashboard and add redirect URLs for your Expo scheme (`pawmatch://auth/callback`).

### Demo data (optional)

After the schema is applied, add `SUPABASE_SERVICE_ROLE_KEY` to `.env`, then:

```bash
npm run seed:test-users   # auth users + minimal rows
npm run seed:demo         # caregivers, bookings, chat, favorites, gallery (re-runnable)
```

Sign in as **`pawmatch-seed-owner@example.com`** with password **`PawMatchTest2026!`** to browse populated screens.

## Architecture

| Layer | Location |
| --- | --- |
| Screens (Expo Router) | `app/` |
| Feature logic & validation | `src/features/` |
| API / Supabase | `src/services/api/`, `src/services/supabase/` |
| Global providers | `src/providers/` |
| UI primitives | `src/components/ui/` |
| Types | `src/types/` |

Generate typed Supabase clients when the database is live:

```bash
npx supabase gen types typescript --project-id <ref> > src/types/database.generated.ts
```

Then replace `SupabaseClient<any>` in `src/services/supabase/client.ts` with `SupabaseClient<Database>`.

## Payments (Stripe)

1. Deploy the Edge Function in `supabase/functions/create-payment-intent/` with secrets `STRIPE_SECRET_KEY` and (optionally) Supabase service role for server-side writes.
2. From the app, call `createPaymentIntentViaEdge` (`src/services/api/payments.ts`) after a booking is confirmed, then pass the returned `clientSecret` to `@stripe/stripe-react-native` `initPaymentSheet`.
3. Use **manual capture** for escrow-style holds; capture on completion and use **Connect** transfers for caregiver payouts (implement in a trusted worker, not on the client).

## Push notifications

Configure **EAS** (`EXPO_PUBLIC_EAS_PROJECT_ID` in `app.config.ts` / EAS secrets), then build a dev or production client. Expo Go has limited push support; use a development build for full behavior.

## Deployment

1. **Expo Application Services**: `npm install -g eas-cli`, `eas login`, `eas build:configure`, then `eas build --platform ios|android`.
2. **Store listing**: follow Apple App Store Connect and Google Play Console requirements (privacy policy, data safety, Sign in with Apple if other third-party logins exist on iOS).
3. **Secrets**: never commit `.env`; use EAS secrets for production keys.

## Maps

Set `EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY` and `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY` in `.env` (referenced from `app.config.ts`). Populate `profiles.latitude` / `profiles.longitude` for caregiver markers on the map screen.

## Security notes

- All data access goes through **Supabase RLS** (see migration).
- Rate limiting for sensitive endpoints belongs on **Edge Functions** or an API gateway (e.g. Cloudflare, Upstash).
- Stripe **secret** keys must only exist in Edge Functions / server, never in the app binary.
