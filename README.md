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
- **Import** – CSV för bolag och kontakter (svenska/engelska rubriker, komma eller semikolon), utan radgräns:
  filen läses i webbläsaren och importeras i omgångar om 500 rader med förlopp.
- **Egna attribut** – under Settings → Attributes ser man alla attribut på bolag och kontakter och kan lägga till egna
  (text, lång text, tal, datum, ja/nej, lista, länk, e-post). De syns i formulär, på posterna och i importen.
- **Settings** (knappen längst ner till vänster) – Account: My mailboxes, Language · Workspace (admin): Users, Pipeline stages, Attributes ·
  Tools: Import, LinkupAPI.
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

## LinkupAPI (LinkedIn, WhatsApp, mejl, berikning)

En administratör lägger in LinkupAPI-nyckeln under **Settings → Tools → LinkupAPI**. Nyckeln sparas krypterad
(AES-256-GCM, nyckel från `ENCRYPTION_KEY` eller service role-nyckeln). LinkedIn-, WhatsApp- och mejlkonton
kopplas hos LinkupAPI och väljs som standardkonto i inställningarna.

- **LinkupAPI-sidan** (`/settings/linkup`) kör alla funktioner: profiler och bolag, Sales Navigator, nätverk, meddelanden
  (LinkedIn, WhatsApp, mejl), inlägg, jobb, Recruiter-licens och berikning. Funktioner som skickar eller ändrar
  något markeras med ✎ och kräver bekräftelse. Sökresultat med personer eller bolag kan läggas in i CRM:et.
- **Bolag:** Berika (fyller tomma fält från domän/LinkedIn) och Hitta personer (lägg till som kontakter).
- **Kontakter:** Berika, Hitta e-post, Verifiera e-post, LinkedIn-profil, Kontaktförfrågan, Meddelande och
  Konversation. Skickade förfrågningar och meddelanden loggas som LinkedIn-aktiviteter.

Alla funktioner finns i `lib/linkup/catalog.ts`. Om LinkupAPI använder en annan sökväg för ett område går den att
skriva över utan kodändring med miljövariabeln `LINKUPAPI_PATHS`, t.ex. `{"content":"/posts","credits":"/credits"}`.

## Mejlkorgar (Gmail / Microsoft 365)

Varje användare kopplar valfritt antal mejlkorgar under **Settings → My mailboxes**. Mejl till eller
från befintliga kontakter loggas som mejlaktiviteter på kontakten och bolaget. Varje mejl loggas en gång
(Message-ID), även om det finns i flera korgar. Mejl mellan kollegor och mejl utan kontakt ignoreras.

Synken körs i bakgrunden när man öppnar översikten (högst var 10:e minut), med knappen **Sync** och varje natt
(Vercel Cron, kräver `CRON_SECRET`). Första synken hämtar 30 dagar bakåt (`MAIL_SYNC_BACKFILL_DAYS`).

Uppsättning – samma OAuth-appar som Signal-appen går att återanvända:

- **Google** (Google Cloud Console → APIs & Services): aktivera Gmail API, lägg till scopet
  `https://www.googleapis.com/auth/gmail.readonly` och redirect-URI:n
  `https://<CRM-domänen>/mailboxes/callback/google`. Sätt `GOOGLE_OAUTH_CLIENT_ID` och `GOOGLE_OAUTH_CLIENT_SECRET`.
- **Microsoft** (Azure → App registrations): lägg till delegerad behörighet `Mail.Read` och redirect-URI:n
  `https://<CRM-domänen>/mailboxes/callback/microsoft`. Sätt `MICROSOFT_OAUTH_CLIENT_ID`,
  `MICROSOFT_OAUTH_CLIENT_SECRET` och vid behov `MICROSOFT_OAUTH_TENANT`.
