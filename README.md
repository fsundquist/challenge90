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

## Version 1.2 – aktivitetsfeed, intensitet och bonus-XP

**Installationsordning för befintligt projekt:** kör `supabase/migrations/20270101_activity_feed.sql` i Supabase SQL Editor först. Publicera sedan frontendändringen via GitHub. Migreringen är additiv och kan köras igen; tidigare användare, grupper, aktiviteter, anteckningar och behörigheter bevaras. Nya intensitetsfält är NULL för historiska pass.

- Fliken Feed visar delade pass inom den egna gruppen (typ, minuter, datum och eventuell intensitet). Delning är av som standard och inkluderar tidigare och framtida pass när användaren aktivt väljer den. Den kan stängas av. Anteckningar och e-post visas aldrig. Andra gruppmedlemmar kan gilla/avmarkera; själv-gilla är inte tillåtet.
- Intensitet 1–5 är frivillig och kan fyllas i efterhand: mycket lätt, lätt, medel, hård, mycket ansträngande.
- Nivåer: Startklar, På gång, Kämpe, Uthållig, Maskinen, Legenden. Ursprungliga XP-trösklar bibehålls. 90/90-märket kräver fortfarande 90 godkända dagar, även om XP-nivån Legenden uppnås tidigare.
- Grund-XP: 100 per godkänd dag. Bonus 25 XP för dagens träningsledare efter dagens slut (minst två deltagare uppnått dagsmålet; minuter över 60 räknas inte; alla delade förstaplatser får bonus). 50 XP per helt, icke-överlappande sjudagarsblock i en streak. 20 XP en gång per aktivitetstyp med minst 30 minuter totalt. 5 XP per godkänd dag med minst 30 minuter på intensitet 3–5; inget extra för högre intensitet.
- Resultattavlan kan sorteras på godkända dagar eller XP. XP härleds retroaktivt från aktuella registreringar; ändringar kan påverka tidigare bonusar (även andra deltagares ledarbonus). Gruppens XP visar summerad bonus, inte enskilda privata pass. Den exakta intensiteten visas endast i den egna journalen eller om delning aktiverats.
- 25 domäntester, webbläsartester och isolerad SQL-verifiering har passerat. `tests/feed-db.mjs` kan återupprepas i en tom PGlite-databas genom att installera `@electric-sql/pglite` separat (`npm install --no-save --package-lock=false @electric-sql/pglite`) och köra `node tests/feed-db.mjs`. Kör aldrig testfilen mot den riktiga databasen. Testerna för webbläsaren finns i `tests/browser_feed.py` och `tests/browser_rewards.py`.

## Version 1.3 – veckoutmaningar, lagmål och fraktioner

Kör först `supabase/migrations/20270101_xp_factions.sql` i Supabase SQL Editor (förutsätter v1.2). Migreringen är additiv och kan köras igen. Befintliga användare, registreringar och deras tidigare XP-regler bevaras. Publicera sedan frontend.

- Under Märken väljer varje medlem en av tre fraktioner. Från v1.13 reviderad visas de som Iron Frontier, Lumen Concord och Sporeweave; Iron Frontier är standard. Valet sparas i medlemskapet. Alla fraktioner använder samma sex XP-trösklar. Enhetsnamnen är nivåetiketter, utan spelgrafik. Fraktionsbyten påverkar inte XP.
- Veckorna räknas från challengens start, sju dagar i taget; sista veckan kan vara kortare. Fem roterande veckoutmaningar ger 40 XP per avklarad vecka. Tidigare veckor räknas automatiskt.
- Lagmål: minst 80 % godkända deltagardagar per vecka. När hela gruppen når dagsmålet får varje medlem 10 XP efter dagens slut (minst två medlemmar). Bonusar härleds från aktuella registreringar och medlemskap; korrigeringar och nya medlemmar kan ändra tidigare bonusar.
- Veckostatistik, historik, personliga rekord och lokala firanden vid mål, märken, nivåer och veckoutmaningar. Historik firas inte automatiskt vid första besöket. Rekord i träningsminuter ger inte extra XP. Animationerna respekterar reducerad rörelse.
- Inga påminnelser i denna version.

Test: `npm test` (37 tester), `npm run build`, samt `node tests/factions-db.mjs` i isolerad PGlite enligt instruktionerna ovan. Produktionsdatabasen och deployen verifieras separat efter installation.

## Version 1.4 – fraktionstema i hela appen

De tre fraktionerna använder blått (Iron Frontier), guld (Lumen Concord) respektive violett (Sporeweave; fraktionsnamn från v1.13 reviderad). Färgtemat är kopplat till samma fraktionsval som nivåerna och gäller bakgrund, header, navigation, paneler, knappar, kalender, statistik, feed, dialoger och firanden. Webbläsarens theme-color uppdateras också. Inloggningssidan och PWA-startikonen behåller originalutseendet. Fel, varningar, missade dagar och gilla-markeringar behåller sina särskilda statusfärger. Medlemmarnas avatarer på resultattavlan visar respektive fraktion. Ingen SQL-migration behövs efter v1.3; XP och träningsdata ändras inte.

## Version 1.5 – tre valbara gränssnitt

Kör `supabase/migrations/20270101_ui_theme.sql` först, efter v1.3-migreringen. Den är additiv och kan köras igen. Befintliga medlemmar får Modern som standard; deras fraktion, XP, aktiviteter och andra inställningar bevaras. Designpreferensen läses och skrivs enbart för den autentiserade medlemmen via två avgränsade funktioner. Den sparas i kontot och hämtas på nästa inloggning eller omladdning på andra enheter. I demoläge används lokal lagring.

Öppna kugghjulet i appens topp:
- **Modern:** samma layout och fraktionsfärger som v1.4.
- **Retro PC:** originell datorretro med kantiga fönster, fasade knappar, taskbar och skrivbordstextur.
- **RTS:** mörka, originella kontrollcentraler med XP, streak och dagar som resurser. Iron Frontier har metallramar och cyan, Lumen Concord gyllene asymmetriska paneler och Sporeweave rundade organiska former och lila/rosa nyanser. Fraktionen ändras fortfarande under Märken.

Samtliga lägen omfattar navigering, kalender, aktivitetsskrivning, resultattavla, feed, veckostatistik, märken och dialoger. Inloggningssidan och PWA-startikonen behåller originalutseendet. Inga speltillgångar, musik eller externa visuella resurser används. Om migreringen saknas kan befintlig funktionalitet fortfarande användas i Modern; designvalet rapporterar att preferensen inte kunde läsas.

Testa med `npm test`, `npm run build`, `python tests/browser_appearance.py` i demoläge och `node tests/factions-db.mjs` i isolerad PGlite. Kontrollera efter deployment med ett testkonto; byt gränssnitt, ladda om och öppna från en annan enhet.

## Version 1.6 – träningsbalans och Boss Battles

**Installation:** kör `supabase/migrations/20270101_balanced_rewards.sql` i Supabase SQL Editor först (förutsätter migreringarna v1.2–v1.5). Migreringen är additiv och idempotent: endast en ny datumkolumn på challenges och en gruppavgränsad, skrivskyddad RPC skapas; inga aktiviteter, användare, anteckningar, intensiteter, fraktioner, designval eller delningar ändras.

### XP och bakåtkompatibilitet

100 XP per godkänd dag, tidigare variation/streak/veckoutmaningar/lagbonus och nivåtrösklar behålls. Träningsledar- och direkt intensitetsbonus gäller bara aktivitetsdagar före ett gemensamt brytdatum (dagen efter att migreringen kördes, svensk tid). Tidigare intjänade poäng härleds som tidigare från registreringarna. Redigeringar och medlemskapsändringar kan därför ändra historisk XP som i v1.5. Den nya balansen och bossarna räknas retroaktivt från challengens start. Befintliga märken påverkas inte av de nya reglerna. Vid saknad RPC visas ett tydligt meddelande och XP-rankingen pausas tills den nya gruppstatistiken är tillgänglig.

### Träningsbalans (max 200 XP per challengevecka)

- Kondition +50 XP: 150 minuter i de pulshöjande aktivitetskategorierna Promenad, Rodd, Löpning, Cykling, Simning, Skidor, vid upplevd intensitet 3–5. Högst 60 minuter räknas per dag; ingen multiplikator för högre intensitet.
- Styrka +50 XP: minst 15 min styrketräning på två olika dagar (intensitet är frivillig).
- Variation +25 XP: minst 15 minuter totalt per aktivitetstyp för tre olika kategorier samma vecka.
- Lugna dagar +25 XP: två dagar med minst dagsmålet i minuter, där alla registrerade pass har intensitet 1–2. Saknad intensitet eller ett pass på nivå 3–5 innebär att dagen inte kvalificerar för just detta mål, men påverkar inte grund-XP.
- Samtliga fyra mål +50 XP. Veckorna är samma som tidigare, sju dagar från challenge-start; den sista veckan har sex dagar. Målen är spelregler för en varierad träning, inte en individuell behandlings- eller träningsrekommendation. Vila vid sjukdom eller återhämtningsbehov.

Fem nya märken: Balanced Warrior (4 balanserade veckor), Iron Body (20 styrkedagar), Heart Upgrade (8 konditionsveckor), Recovery Master (8 veckor med två lugna dagar), Complete Athlete (10 balanserade veckor).

### Boss Battles

13 ursprungliga veckobossar i samma veckoblock. När minst två deltar är bossens HP 100 × avrundat uppåt 80 % av antalet möjliga deltagardagar. Varje godkänd dag ger 100 damage per deltagare, aldrig mer oavsett längd eller intensitet. Lägg till 50 gemensam damage när alla når målet på en avslutad dag. En besegrad boss ger +100 XP till **alla** medlemmar, en gång per vecka, även den som behövde vila. Bossens progress, XP och deltagarnas bidrag härleds från samma dagssummor som resultattavlan; inga passdetaljer eller anteckningar exponeras. Ändringar av aktiviteter eller gruppmedlemskap räknar om bossarnas status, inklusive tidigare veckor. Bossar har nya märken och firanden, ska inte uppfattas som ett krav att träna trots behov av vila.

Den nya RPC:n returnerar endast totalsummor per gruppmedlem av privat aktivitetsbaserad bonus (tidigare variation, tidigare intensitet och balans), samt gemensamt brytdatum; inte enskilda kriterier, intensiteter, typer, datum eller anteckningar. Egna detaljer räknas i klienten av samma regler. Den gamla funktionen finns kvar för kompatibilitet med äldre klienter, men används inte av v1.6.

**Verifiering:** 52 automatiserade tester, produktionsbuild, isolerat SQL-regressionstest (kör migreringen två gånger och kontrollerar aktiviteter/medlemskap, separata grupper, rollbehörigheter, exakta poäng, korrigering) samt mobiltest av bonusar, bossdamage, registrering/radering, feed och omladdning. Verifiera den riktiga deploymenten efter installation och ladda om appen på mobilen.

## Version 1.7 – illustrerade Boss Battles

Alla 13 bossar får egna originalillustrationer från en lokal, komprimerad 4×4 WebP-atlas (1536×1024, första 13 cellerna används i befintlig bossordning). Bilden är en del av Vite-bygget och PWA-cachen, ingen extern bildtjänst behövs. HP-panelen visar återstående hälsa, damage, besegrad procent och status; subtil skadeanimation respekterar reducerad rörelse. Bossvyn öppnas från toppen så porträttet syns direkt. Modern, Retro PC och RTS behåller respektive ramar.

Ingen SQL-migration. Inga ändringar i aktiviteter, XP-regler, bossberäkning eller lagring. Test: 52 domäntester, produktionsbygge och `tests/browser_boss_art.py` (13 olika atlaspositioner, lokal bilddekodning, mobilvyn och HP-mätaren) samt befintligt bossregressionstest.

## Version 1.8 – levande bossporträtt

13 ljudlösa, sex sekunder långa lokala MP4-loopar (384×256, H.264). Samma originalillustrationer som v1.7 får mjuk 2,5D-rörelse, individuella ljus- och partikeleffekter, en kort reaktion vid damage samt långsammare och dämpad rörelse vid högst 25 % HP. Besegrade bossar visas som stillbilder. Porträtten är proceduralt animerade, inte nya fullständigt animerade 3D-karaktärer.

Video laddas bara när en aktiv boss syns på skärmen; uppspelningen upphör utanför skärmen eller när appen ligger i bakgrunden. Pausknappen sparar valet på samma enhet. Systemets inställning för reducerad rörelse respekteras. Stillbilden används också när video inte kan spelas. PWA:n cachar endast hämtade filmer och stöder byte-range för offlineuppspelning. Ingen extern media- eller videotjänst krävs.

Förutsätter v1.7. Ingen SQL-migration eller ändring av befintliga aktivitetsregistreringar, XP eller bossregler. Testa med `npm test`, `npm run build` och `python tests/browser_boss_motion.py` mot produktionspreview. Originalfilmerna kan genereras om vid behov med `node scripts/render-boss-motion.mjs` på en utvecklingsmaskin med Playwright, Chromium och ffmpeg; vanlig build behöver inte dessa verktyg.

## Version 1.9 – integritet och säkerhet

Förutsätter v1.8. Lägg först till repository-variabeln `VITE_PRIVACY_CONTACT` med en offentlig e-postadress som du bevakar (Settings → Secrets and variables → Actions → Variables). Kör sedan `supabase/migrations/20270101_privacy.sql` i Supabase SQL Editor och publicera patchen. Migreringen är additiv och idempotent: ingen befintlig användare, träningsregistrering eller delningsinställning tas bort eller ändras. Den maskerar dock eventuella e-postliknande visningsnamn i gruppens API-svar och hindrar nya sådana visningsnamn.

### Administratörens raderingsrutin
Kontointegritet finns i sidfoten för alla inloggade, även innan de anslutit till en grupp. Begäran sparas serverbaserat för just det autentiserade kontot, kan återkallas och visas inte för andra. Ingen automatisk radering eller e-postavisering sker. **Kontrollera kön regelbundet** i Supabase SQL Editor:
```sql
select user_id, requested_at
from public.account_deletion_requests
order by requested_at;
```
Kontrollera identiteten i Authentication → Users med exakt samma UUID och kontakta användaren vid behov. När du har beslutat att genomföra just den begäran:
```sql
select challenge90_admin.process_account_deletion('ERSÄTT-MED-ANVÄNDARENS-UUID'::uuid);
```
Funktionen körs som SQL Editor-användaren (security invoker), ligger i ett separat icke-exponerat schema, låser begäran och avbryter om den har återkallats. Den gör en permanent radering av Auth-användaren och tillhörande medlem, aktiviteter, gilla-markeringar och begäran genom befintliga främmande nycklar. **Kör aldrig med ett UUID om du inte har kontrollerat att rätt användare begärt radering.** Gruppens härledda statistik kan räknas om. En tidigare JWT kan vara giltig tills den löper ut, men raderade medlems-/Auth-rader gör att den inte kan komma åt gruppen, skapa aktiviteter eller ansluta igen. Supabase-backuper och tekniska loggar hanteras efter sina egna gallringsregler; appen kan inte radera dem direkt. Informera användaren om utfallet och hantera övriga rättighetsbegäranden via kontaktadressen.

### Säkerhetskontroll (kod, lokal databas och drift)
- Lösenord skickas från webbläsaren direkt via HTTPS till Supabase Auth, som lagrar saltade bcrypt-hashar. Inget lösenord eller service-role-nyckel lagras av appen. Supabase SDK hanterar sessioner lokalt. Inloggning blockerar inte gamla lösenord under åtta tecken; registrering och återställning kräver minst åtta i klienten. **Kontrollera serverns faktiska lösenordsregler i Authentication:** välj minst 12 tecken och läckta lösenordsskydd om tillgängligt. Verifiera e-post när SMTP är ordnat; utan verifiering vet du inte att någon äger registrerad adress. Skydda även dina GitHub-/Supabase-administratörskonton med MFA.
- Frontendbygget avvisar secret-/service_role-nyckel, kräver HTTPS till backend och giltig policykontakt. GitHub Actions stoppar en produktionsdeployment som saknar konfiguration. Publik anon-/publishable-nyckel är avsedd för frontend, inte ett lösenord. GitHub Pages är statisk, publik hosting; inga användaruppgifter läggs i repo eller byggartefakter. Kontrollera Settings → Pages → Enforce HTTPS. Service workern hanterar bara appens egna statiska resurser; Supabase-auth/data cachas inte av den. GitHub rekommenderar inte Pages för känsliga transaktioner, så lösningen är inte en plattform för journaldata eller en fullständig säkerhetscertifiering.
- Kör `supabase/security-check.sql` i SQL Editor (skrivskyddad kontroll av RLS, tabellgrants, RPC-grants, antal maskerade namn och pågående raderingsbegäranden). Kontrollera förväntade värden i kommentarerna; om de avviker, utred innan drift. Testa också med två testkonton i olika grupper och ett utloggat fönster, inte med riktiga uppgifter. Lösenord och inloggningsadresser exponeras inte i gruppfunktionerna; egna uppgifter är tillgängliga i den egna Auth-sessionen. Privata anteckningar delas inte. Frivilligt inskrivna känsliga uppgifter bör undvikas.
- Policytexten är ett konkret utkast för denna privata app, inte ett juridiskt godkännande. Före publicering: kontrollera att kontakt, ansvarig, behandlingsgrunder, lagring och leverantörernas villkor stämmer, bestäm en operativ gallringsfrist och följ den. Ingen automatisk gallring av befintlig data införs. Verifiera eventuell personuppgiftsbiträdesöverenskommelse, internationella överföringar och backup-/loggretention med leverantörerna. Behandla rättighetsbegäranden utan onödigt dröjsmål och normalt inom en månad om GDPR är tillämplig.

Referenser: [Supabase password security](https://supabase.com/docs/guides/auth/password-security), [API keys](https://supabase.com/docs/guides/getting-started/api-keys), [User management](https://supabase.com/docs/guides/auth/managing-user-data), [GitHub Pages HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https), [IMY – rättigheter](https://www.imy.se/verksamhet/dataskydd/det-har-galler-enligt-gdpr/de-registrerades-rattigheter/).

Tester: `npm test`, `node tests/privacy-db.mjs`, `npm run build` och `python tests/browser_privacy.py` mot produktionspreview med testkonfiguration. Lokal databassimulering är inte verifiering av den verkliga Supabase-instansen.

## Version 1.10 – två vägar till dagsmålet

Kör `supabase/migrations/20270102_running_distance.sql` före publicering. Förutsätter v1.9. Befintliga aktiviteter bevaras med null som löpsträcka. På översikten visas två separata indikatorer och en genväg till löpning. Registrera verklig tid och, för löpning, valfri sträcka i km (decimalpunkt eller decimalkomma). Avståndet lagras i hela meter. Dagsmålet är uppnått när dagens totala aktivitet är minst 30 minuter **eller** den sammanlagda löpsträckan är minst 5 000 meter. Ingen kombination av två ofullständiga mål, och högst ett godkänt dagsmål per dag. Sträcka för andra aktivitetstyper godtas inte. Redigering/radering räknar om målet; inga gamla registreringar ges påhittad sträcka eller tid.

Kalender, streak, grund-XP, märken, veckoutmaningar, lagmål, leaderboard och bossdamage använder samma dagsmålsregel. Faktiska minuter visas oförändrade i totalsummor. Träningsbalansen och tidigare minutbaserade specialbonusar är oförändrade. Gruppens API visar endast datum för dagar som godkänts via löpning när minuter inte räcker; exakt löpsträcka förblir privat, även i delade feedposter. Integritetspolicyn är uppdaterad. Uppdatera installerade PWA-klienter efter publicering eftersom äldre klienter endast räknar minuter.

Verifiering: `npm test`, `node tests/distance-db.mjs`, `npm run build`, `python tests/browser_distance.py` mot demoläge i produktionspreview. Inga ändringar av verklig Supabase-instans utförs i testen.

## Version 1.11 – rösta om nästa funktion

Kör `supabase/migrations/20270102_feature_poll.sql` före publicering. Förutsätter v1.10. Omröstningen öppnas från översikten eller gruppsidan och innehåller de 14 föreslagna funktionerna. Välj 1–3 likvärdiga alternativ. Efter sparad röst visas gruppens sammanräknade resultat, sorterat efter antal röster, med andel av deltagare som har röstat (summan kan överstiga 100 %). Rösten kan ändras eller återkallas; uppdateringsknappen hämtar aktuellt resultat. Omröstningen är öppen tills en senare version tar bort/stänger den. Håll ID 1–14 stabila för denna omröstning.

En röst per medlemskap, servervaliderad och atomiskt ersatt. Inga direkta klientbehörigheter till tabellen; RPC hämtar medlemskap från inloggad användare och lämnar endast egna val samt gruppaggregat efter egen röst. Individuella val är inte synliga för andra i appen, men kan ibland härledas i små grupper. Raderade medlemskap/konton raderar även rösten. Appens demoläge har märkta exempelröster, utan koppling till livegruppen. Befintliga aktiviteter, XP och gruppinställningar ändras inte. Ingen automatisk publicering av vinnande förslag.

Verifiering: `npm test`, `node tests/poll-db.mjs`, `npm run build`, `python tests/browser_poll.py` mot demoläge i produktionspreview.

## Version 1.12 – valfri distans för fler aktiviteter

Förutsätter v1.11. Kör `supabase/migrations/20270102_v112_activity_distance.sql` före publicering. Promenad, löpning, cykling, skidor och övrigt (t.ex. vandring) får valfri distans i kilometer; rodd och simning i hela meter. Distans lagras fortfarande i hela meter (1–300 000 m), visas i egen historik och kan ändras/raderas. Styrketräning saknar distansfält. Byte mellan enheter konverterar giltigt värde och byte till styrketräning rensar distansen. Vid tomt fält lagras null. Exakt distans förblir privat, även i aktivitetsfeed.

Dagsmålet är oförändrat: 30 min fysisk aktivitet eller sammanlagt 5 km **löpning**. Andra distanser ger ingen extra XP eller godkänd dag. Migreringen ersätter endast befintlig distansconstraint och förändrar inga befintliga aktivitetsrader, konton eller röster. Verifiering: `npm test`, `node tests/distance-db.mjs`, `npm run build` samt `python tests/browser_all_distances.py` mot demoläge i produktionspreview.

## Version 1.13 – välj din spelvärld

Förutsätter v1.12. Kör `supabase/migrations/20270102_v113_worlds.sql` före publicering. Inställningar → Utseende: välj Sci-fi/RTS (befintliga fraktioner), Garden (trädgårdsutveckling), Fantasy (upptäcktsresa) eller Nordic (avskalad design). Modern och Retro PC finns kvar. Garden och Fantasy har sex visuella etapper baserade på godkända dagar, inte mängd eller intensitet. Garden/Nordic visar samma veckobossdata som gemensamma veckomål utan strider eller HP; befintliga belöningar och alla nivågränser är identiska mellan världar. Nivånamn, märken och gränssnitt kan skilja sig kosmetiskt. Spelvärld sparas privat i befintligt ui_theme-fält; fraktionsval bevaras även vid byte. Inga nya valutaflöden, kartmotorer, loot-system eller basbyggnadssimuleringar införs.

Yoga, Pilates, Dans och Rörlighet går att registrera, redigera och dela enligt befintliga delningsinställningar. Alla räknas mot dagsmål och variation på samma sätt som äldre kategorier; dans på rapporterad intensitet 3–5 räknas även som kondition enligt oförändrat dagligt tak. Yoga, Pilates och Rörlighet räknas inte automatiskt som styrketräning eller kondition. Inget distansfält för dessa fyra aktiviteter. Målet är fortfarande 30 min aktivitet eller sammanlagt 5 km löpning. Ingen befintlig aktivitetsrad, kontoinställning, omröstning, träningsregel eller bonus för gamla aktivitetstyper ändras. Klient/server för nya typer är synkroniserade; ladda om äldre installerade klienter efter publicering.

Tester: `npm test`, `node tests/worlds-db.mjs`, `npm run build`, `python tests/browser_worlds.py` mot demoläge i produktionspreview.

### v1.13 reviderad – originalnamn i Sci-fi

De tre science fiction-fraktionerna har egna visningsnamn och sex originalskrivna enhetsnivåer vardera. Iron Frontier (blått), Lumen Concord (guld) och Sporeweave (violett) behåller de befintliga färgprofilerna och samma nivåtrösklar. Namnen används i inställningar, nivåkort, märken, resultattavla och firanden. Interna fraktionsnycklar i databas, API och lokal lagring behålls av kompatibilitetsskäl, så redan sparade val fungerar och inga poäng eller nivåer återställs. Den ordinarie v1.13-migreringen är oförändrad. Om ursprunglig v1.13 redan installerats kan en separat namnfix appliceras utan ny SQL-migration.

## Version 1.14 – originalnycklar för fraktioner

Kör `supabase/migrations/20270102_v114_faction_keys.sql` före publicering. Förutsätter v1.13 reviderad. Fraktionsnycklar i klient, CSS, ny API-version och medlemskap är nu `iron_frontier`, `lumen_concord` och `sporeweave`. Transaktionen byter bara fraktionsnyckeln, inklusive standardvärde och check constraint. Alla tidigare medlemskap, fraktionsval, färger, XP, nivåer, historik, designval och omröstningar bevaras. Nyregistrerade medlemmar får Iron Frontier som standard.

Äldre redan installerade PWA-klienter använder oförändrade äldre RPC-namn, som via en låst uppslagstabell i `challenge90_admin` översätter sina tidigare nycklar vid läsning och skrivning. Nya klienter använder bara `get_group_faction_keys` och `set_faction_key`; ingen direkt klientåtkomst till uppslagstabell eller andra medlemmars inställningar. Det gör att SQL kan köras före GitHub Pages-deployment utan att nollställa fraktioner för gamla klienter. De äldre värdena förekommer bara i migrationshistoriken, testfixtures och kompatibilitetsuppgifterna, inte i den nya frontendkoden eller den nya API-ytan. Avveckla de gamla RPC-funktionerna och uppslagstabellen först efter att gamla installerade klienter säkert inte längre används. Ändra inte gamla, redan körda migrationsfiler.

I demoläget kan en gammal lagrad fraktionsnyckel falla tillbaka till Iron Frontier; registrerade demopass bevaras. Riktiga kontons val migreras i Supabase. Ladda om installerade PWA:er efter publicering. Testa med `npm test`, `node tests/faction-keys-db.mjs`, `npm run build` och mobiltesterna; `supabase/security-check.sql` har utökats med en skrivskyddad kontroll av de nya nycklarna.

## v1.15 – hållbara träningsvanor
1. Säkerhetskopiera databasen före migrering. Kör `supabase/migrations/20270102_v115_sustainable_xp.sql` i Supabase SQL Editor **efter v1.14, före publicering av v1.15**. Migreringen är transaktionell och kan köras igen utan att ge ny öppnings-XP.
2. Kontrollera `supabase/security-check-v115.sql`. Kör tester och publicera frontend.
3. Be deltagarna öppna/uppdatera appen så att senaste PWA-versionen används.

Öppningssaldot beräknas exakt enligt v1.14 vid migrering i svensk tid. Nya bonusar gäller från nästa kalenderdag. Historiska dagar som redan krediterats ger inte dubbla 100 XP; ett tidigare ej krediterat dagsmål kan fortfarande ge grund-XP. Tidigare intjänad XP finns kvar även om gamla regler upphör. Träningshistorik, medlemskap och val ändras inte. Endast medlemmen ser sin bonusuppdelning; gruppen ser totala XP. Saldot raderas via medlemskapets kaskad vid kontoradering. Nya XP beräknas från aktuella registreringar och kan ändras vid korrigering.

- 100 XP per godkänd dag (30 min eller 5 km löpning).
- Per challengevecka: 75 XP vid fem godkända dagar, ytterligare 100 vid sju. Övergångsveckan räknar bara nya bonusdagar.
- 100 XP per vecka om kondition, styrka och rörlighet vardera når 15 min. Dans räknas som kondition; yoga/pilates/rörlighet räknas som rörlighet. Övrigt räknas till dagsmålet men inte till kategoribonusen.
- 30 XP per lugn dag (minst 30 min, samtliga pass nivå 1–2), högst två per vecka. Vila när det behövs; bonusen är ingen medicinsk rekommendation.
- 50 XP en gång per challenge för återkomst efter minst tre missade dagar sedan tidigare framgång.
- Befintlig lagbonus 10 XP per avslutad dag då gruppen når dagsmålet (minst två deltagare) fortsätter enligt nya datumgränsen.
- Gamla bonusar (inklusive intensitet, träningslängd, gamla veckomissioner, balans och boss-XP) ingår i det sparade saldot. Bossar, märken och veckomål finns kvar som gemensam/statistisk progression utan nya gamla XP-bonusar.
- Kontinuitet visas som andel godkända dagar sedan start; dagens ej uppnådda mål räknas först vid dagens slut. Sjukdomspaus ingår inte i denna version.

Originalfraktionerna från v1.14 är oförändrade. Inga gamla spelidentifierare förekommer i den aktuella frontendkoden. Historiska migrationsfiler och regressionsprov bevaras av revisions- och bakåtkompatibilitetsskäl. Det privata övergångsregistret och äldre RPC-adaptrar ska inte tas bort förrän äldre installerade klienter har uppdaterats.

## v1.16 – personlig utveckling och frivillig paus
1. Säkerhetskopiera databasen. Kör `supabase/migrations/20270102_v116_private_pauses.sql` efter v1.15. Kontrollera `supabase/security-check-v116.sql`: RLS true, inga direkta klientprivilegier, endast authenticated får köra pause-RPC:erna.
2. Publicera frontend efter SQL. Ingen ändring av befintlig aktivitetsdata, XP-funktion, tidigare XP-saldo, gruppmedlemskap eller gruppresultat.
3. Öppna **Min utveckling** på översikten för egen veckostatistik, jämförelse med samma antal förflutna dagar i föregående vecka, aktivitetsmix och distans per sport. Träningsvolym och distans är information och ger ingen ny belöning.

**Paus:** välj idag eller ett datumintervall inom challengen (även tidigare/förplanerade dagar). En pausad dag utan uppnått dagsmål hoppar över den dagen i personlig streak och kontinuitet, men ökar inte antalet godkända dagar, XP eller gemensamma bidrag. Ett faktiskt uppnått mål räknas alltid normalt, även om paus sparats. Personlig kontinuitet blir inte 100 % om alla dagar är pausade: den visas som ej tillgänglig. Dagens ej avslutade mål räknas inte som missat. Pausdagar förlänger inte perioden och ändrar inte tidigare eller kommande XP-regler, veckobonuströsklar, bossar eller lagmål; endast personlig statistik skyddas. Avsluta paus från idag och framåt, eller ändra valfritt intervall. Pausdatum är privata; ingen medicinsk anledning lagras. Gruppresultat visar inte andra deltagares privata streak eller pausdatum. Pausdatum raderas vid medlems-/kontoradering.

## v1.17 – lika bidrag och lagets säsongsresa

Bossar och lugna spelvärldars gemensamma mål har samma regel: ett uppnått dagsmål (30 minuter eller 5 km löpning) = ett bidrag, högst ett per deltagare och datum. Veckomålet är avrundat uppåt till 80 % av gruppens möjliga dagsmål, även den kortare sista veckan. Ingen extra skada från intensitet, längd eller när alla är klara. Veckosegrar, lagmärken och säsongsresan räknas på befintliga gruppsammanställningar; kan ändras vid ändrade loggar eller gruppmedlemmar. Tidigare bossresultat räknas om enligt nya reglerna. Ingen ny XP eller ändring av befintlig XP-beräkning, historik, konton, privacy eller pausregler. Ingen databasändring krävs från v1.16.

## v1.18 – levande bossporträtt utan video

Alla 13 originalporträtt animeras lokalt från den befintliga bildatlasen med Canvas 2D: tydligare huvud-/kroppsrörelse i 2,5D, andning, ljus och individuella snö-, gnist-, våg- och omloppseffekter. Även besegrade bossar har en lugnare rörelse. Ingen MP4, WebGL, autoplay eller mediecodec krävs i appen. En separat CSS-animation tar över om Canvas saknas. De gamla filmerna ligger kvar i källhistoriken men ingår inte längre i bygget. Animationen stannar utanför bilden och i bakgrunden; den respekterar minskad rörelse, med möjlighet att aktivt starta den via knappen. Pausvalet sparas lokalt. PWA:n använder den redan cachade atlasen även offline. Inga ändringar av XP, bossregler, användardata eller Supabase. Testet `tests/browser_boss_motion.py` jämför faktiskt renderade bildpixlar för alla 13 bossar och testar nekad videoautoplay, offline, minskad rörelse och Canvas-fallback.
