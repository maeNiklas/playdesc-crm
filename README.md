# playdesc CRM

Mindwiles interna CRM: bolag, kontakter, affärer (pipeline), aktiviteter och uppgifter.
Next.js 15 + Supabase (Postgres + inloggning), byggt för att hostas på Vercel.

## Funktioner

- **Bolag** – register med sök, filter (ägare, status), domän/org.nr, dubblettskydd på domän.
- **Kontakter** – kopplade till bolag, dubblettskydd på e-post.
- **Affärer** – pipeline som kanban (dra och släpp eller välj steg), listvy, belopp, valuta, förväntat avslut,
  viktad pipeline. Vunna/förlorade får `closed_at` automatiskt.
- **Aktiviteter** – logga anteckningar, samtal, mejl och möten på bolag, kontakt eller affär. Aktiviteter på en
  kontakt eller affär syns även i bolagets historik.
- **Uppgifter** – att-göra med förfallodatum och ansvarig, på en post eller fristående.
- **Översikt** – pipeline-värde, vunnet denna månad, affärer som stänger inom 30 dagar, mina uppgifter.
- **Import** – CSV för bolag och kontakter (svenska/engelska rubriker, komma eller semikolon).
- **Inställningar** (admin) – användare och pipeline-steg.
- **Språk** – engelska som standard, svenska valbart per användare (längst ner i sidomenyn och på inloggningssidan).
  Texterna finns i `lib/i18n.ts`.

## Kom igång

1. **Supabase** – skapa ett projekt på supabase.com. Aktivera gärna Google och/eller Microsoft (Azure) under
   Authentication → Providers, och lägg till `https://<din-domän>/auth/callback` som redirect URL.
2. **Vercel** – importera repot. Koppla Supabase via Vercels integration (sätter nycklarna, med eller utan prefixet `PLAYDESCCRM_`) eller sätt dem själv,
   se `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `POSTGRES_URL_NON_POOLING` – tabellerna skapas av `scripts/migrate.mjs` vid varje build
   - `BOOTSTRAP_ADMIN_EMAIL` (+ ev. `BOOTSTRAP_ADMIN_PASSWORD`) – första administratören
3. Deploya och logga in. Lägg till kollegor under **Inställningar**.

Lokalt: kopiera `.env.example` till `.env.local`, fyll i och kör `npm install && npm run dev`.

## Säkerhet

Bara e-postadresser i tabellen `members` kan logga in (kontrolleras vid inloggning och på varje sida).
All dataåtkomst sker på servern med service role-nyckeln efter den kontrollen. RLS är påslaget utan policyer,
så den publika anon-nyckeln kan inte läsa något direkt.

## Utveckling

- `npm test` – enhetstester (CSV-tolk, normalisering)
- `npm run typecheck`
- Nya databasändringar: lägg till `supabase/migrations/000N_namn.sql`; de körs i ordning vid build.

## Senare

Koppling till playdesc via dess API (`docs/playdesc-api.md` i playdesc-repot): skicka bolag, kontakter och
aktiviteter med en `pdk_`-nyckel.
