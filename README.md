# 90 dagar tillsammans

En mobilanpassad, installerbar PWA för en privat kompisgrupp. 30 min fysisk aktivitet varje dag i 90 dagar. Mobil och dator, svensk tid och svenska texter.

## 1. Skapa Supabase

1. Skapa ett nytt Supabase-projekt (välj gärna EU-region).
2. Öppna SQL Editor och kör hela `supabase/schema.sql` **en gång**. Den skapar tabeller, kontroller, RLS och två begränsade RPC-funktioner.
3. Öppna `supabase/create-challenge.sql`. Generera en slumpmässig inbjudningskod t.ex. med `openssl rand -hex 16`, sätt den i `v_code`, ändra gruppnamn och startdatum (exempel: 2027-01-01), och kör SQL. Dela koden privat med deltagarna. Lägg inte in den riktiga koden i Git.
4. Under Authentication, aktivera e-post/lösenord och e-postbekräftelse. Under URL Configuration, lägg in den definitiva Pages-adressen (se steg 2) som Site URL och tillåten Redirect URL, inklusive avslutande snedstreck. Lägg till `http://localhost:5173/` om du testar lokalt.
5. Hämta projektets URL och **publika** anon- eller publishable-nyckel från projektets API-inställningar. Använd aldrig service_role eller secret-nyckeln i frontend. Standard-SMTP kan ha begränsningar; konfigurera egen SMTP om deltagarna inte får bekräftelse- eller återställningsmejl.

## 2. Publicera på GitHub Pages

Skapa ett tomt GitHub-repository exempelvis `challenge90`. Packa upp ZIP-filen och öppna dess projektmapp i terminalen:

```bash
git init -b main
git add .
git commit -m "Initial Challenge90 app"
git remote add origin https://github.com/DITT-KONTO/challenge90.git
git push -u origin main
```

I repositoryt: Settings → Pages → Source: **GitHub Actions**. Under Settings → Secrets and variables → Actions → Variables lägger du till:

| Repository variable | Värde |
|---|---|
| VITE_SUPABASE_URL | Projektets URL |
| VITE_SUPABASE_ANON_KEY | Publik anon/publishable key |

Kör workflowet under Actions → Test and deploy GitHub Pages → Run workflow (main), efter att båda variablerna lagts in. GitHub Pages-adressen visas där, vanligtvis `https://DITT-KONTO.github.io/challenge90/`. Sätt den i Supabase enligt steg 1. För privat repository kan Pages kräva en betald GitHub-plan. Den publika appens kod innehåller inte privata användardata.

## 3. Börja använda

Skicka Pages-länken + inbjudningskoden separat till kompisarna. Var och en skapar eget konto, bekräftar e-posten, loggar in och anger namn + kod. På iPhone: öppna länken i Safari → Dela → Lägg till på hemskärmen. På Android: Chrome-menyn → Installera app/Lägg till på startskärmen.

### Lokalt / demo

```bash
npm ci
npm test
npm run dev
```

Öppna adressen som Vite visar. Utan Supabase-inställningar startar en tydligt märkt, fungerande demo med lokal lagring och fiktiva gruppresultat. Kopiera `.env.example` till `.env.local` och ange riktiga värden för att använda backend. Starta om Vite efter ändring.

`npm run build` bygger PWA inklusive service worker, `npm run preview` testar byggd version.

## Regler och funktioner

- 90 dagar, gemensamt startdatum, minst 30 minuter per dag. Flera aktiviteter summeras.
- Registrera aktivitetstyp, antal minuter, datum och valfri privat anteckning; korrigera eller radera egna aktiviteter via kalendern.
- Tidigare dagar inom perioden kan registreras i efterhand. Framtida dagar kan inte registreras, varken i frontend eller databas.
- Streak räknar sammanhängande godkända dagar. Dagens ännu ej uppnådda mål bryter inte streak förrän dagen är över. Efter avslut visas slutresultatet.
- Resultattavlan rankas efter godkända dagar, inte träningsvolym. Lika antal dagar ger delad placering.
- Gruppen ser visningsnamn, dagliga summerade minuter och härledd statistik, inte andra deltagares konton, e-post eller anteckningar. Appen använder inga externa analysverktyg.
- Appskalet fungerar offline efter första lyckade besöket. Den riktiga gruppens data hämtas online; ingen offlinekö eller osynlig synkronisering av aktiviteter. Demo fungerar offline.
- En användare tillhör en grupp. Gruppens inställningar hanteras i SQL, inte i ett separat admin-gränssnitt.

## Säkerhetsmodell

RLS tillåter autenticierade användare att läsa, ändra och radera enbart sina egna aktiviteter. FK kräver medlemskap. Inga direkta tabellrättigheter för challenges och members; inbjudningskodens hash läses endast av en begränsad SECURITY DEFINER-funktion. Gruppdashboarden härleder gruppen från auth.uid() utan klientstyrt grupp-ID. Den publika API-nyckeln är avsedd för webbläsaren.

Använd en lång slumpmässig inbjudningskod. Vid behov kan projektägaren byta invite_hash i SQL Editor med `encode(extensions.digest('NY-KOD','sha256'),'hex')`; det påverkar inte befintliga medlemmar. Radera ett användarkonto via Supabase Auth vid begäran; medlemskap och aktiviteter raderas med CASCADE. Säkerhetskopiering och e-postleverans beror på Supabase-planen.

### Verifiering innan ni delar länken

- Skapa konton A och B med samma kod, och C utan kod. A och B ska kunna se varandras totalsummor; C ska inte kunna läsa dem.
- Testa två 15-minuterspass samma dag, redigera/radera och kontrollera att resultat uppdateras.
- Verifiera med klientens publika nyckel + A:s session att direkt läsning av B:s aktiviteter inte returnerar något och försök till att lägga in en annan user_id nekas. Testa också framtida datum och obehörigt anrop till RPC.
- Prova bekräftelsemejl, lösenordsåterställning och installation på hemskärm med den riktiga Pages-adressen.

## Teststatus

Produktionsbygget (`npm run build`) och sju domäntester (`npm test`) passerade. Ett mobiltest i Chromium vid 390 × 844 px verifierade registrering av två aktiviteter, uppnått dagsmål, redigering, borttagning, resultattavla, lokal lagring efter omladdning, offlineladdning av appskalet och att inga JavaScript-undantag uppstod.

För att upprepa mobiltestet i demoläge: installera Python-paketet `playwright` samt dess Chromium med `python -m playwright install chromium`. Kör `npm run build && npm run preview -- --port 4173` i en terminal och `python tests/browser_smoke.py` i en annan. Om du använder egen Chromium, ange miljövariabeln `CHROMIUM_PATH`.

Supabase-integration, verklig e-postleverans och GitHub Pages-deployment behöver slutverifieras mot ditt faktiska projekt. Inga verkliga konton eller molnresurser skapades här.

## Version 1.1 – XP, nivåer och achievements

100 XP per godkänd dag, med sex nivåer (Rookie till Legend). XP och märken härleds från befintliga registreringar; inget lagras separat och ingen SQL-migration krävs. Äldre aktiviteter räknas automatiskt. Vid redigering eller borttagning räknas XP och märken om. Resultattavlan är fortsatt rankad efter godkända dagar, med nivå och XP som extra information. Aktivitetsbaserade märken visas endast för den inloggade användaren. Early bird har inte införts eftersom nuvarande registreringar saknar klockslag för själva träningen.

Märken: Första steget, On fire (7 dagar i rad), Unstoppable (14 dagar i rad), Brons (30 dagar), Silver (60 dagar), Legend (90 dagar), Allrounder (5 aktivitetstyper) och Comeback (7 dagar i rad efter minst en missad dag som föregåtts av en godkänd dag). Streak-märken baseras på längsta historiska streak. Nivå och XP räknas bara från godkända dagar inom aktuell challenge.
