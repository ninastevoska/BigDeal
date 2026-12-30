# BigDeal – Vzpostavitev lokalnega okolja Supabase

Navodila so namenjena članom ekipe, ki že imajo projekt BigDeal na računalniku. Ukaze izvajamo v PowerShellu na Windows.

## 1. Predpogoji

Namestimo Git, Node.js 22 (z npm) in Docker Desktop, če jih še nimamo:

- Git: https://git-scm.com/downloads
- Node.js: https://nodejs.org/
- Docker Desktop: https://www.docker.com/products/docker-desktop/

Zaženemo Docker Desktop in preverimo orodja:

```powershell
git --version
node --version
npm --version
docker --version
docker info
```

## 2. Posodobitev projekta in namestitev Supabase CLI

V korenski mapi BigDeal izvedemo:

```powershell
git switch main
git pull --ff-only origin main
npm ci
npx supabase --version
```

`npm ci` namesti tudi projektno različico Supabase CLI (3.6.0). Dodatna globalna namestitev ni potrebna.

## 3. Zagon lokalnega Supabase

```powershell
npx supabase start
```

Ob prvem zagonu se samodejno prenesejo potrebne Docker slike. Docker Desktop mora biti zagnan.

## 4. Izvedba in preverjanje migracij

```powershell
npx supabase migration up
npx supabase migration list
npx supabase status
```

Stolpca `Local` in `Local DB` morata vsebovati enake časovne oznake. Trenutnih dvanajst migracij vzpostavi 21 aplikacijskih tabel, osem kategorij, relacije, indekse, podatkovne omejitve, RLS politike, PostGIS, tri Storage buckete in zaledne funkcije, opisane v dokumentu [Zaledni API](10-api.md).

| Storitev | Lokalni naslov |
|---|---|
| Supabase Studio | http://127.0.0.1:54323 |
| Supabase API | http://127.0.0.1:54321 |
| PostgreSQL | 127.0.0.1:54322 |
| Mailpit | http://127.0.0.1:54324 |

Odpremo Supabase Studio. Naslovi veljajo za trenutno konfiguracijo; dejanske vrednosti preverimo z ukazom `npx supabase status`.

## 5. Povezava mobilne aplikacije z lokalno bazo

Iz izpisa `npx supabase status` pridobimo lokalni **Publishable key** (začne se s `sb_publishable_`). Ne uporabljamo secret ali service_role ključa.

```powershell
cd mobile
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
code .env.local
```

V `.env.local` vpišemo naslednje vrednosti in nadomestimo označbo s svojim lokalnim javnim ključem:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=VAS_LOKALNI_JAVNI_KLJUC
```

Datoteke `.env.local` ne dodajamo v Git. Če že vsebuje oblačno konfiguracijo, jo pred spremembo po potrebi lokalno shranimo. Za fizični telefon ali emulator je lahko potreben drugačen API naslov; `127.0.0.1` velja za test na razvojnem računalniku.

## 6. Avtomatizirano preverjanje

Za preverjanje kakovosti kode in pravilnosti delovanja
mobilne aplikacije v mapi `mobile/` izvedemo:

```powershell
npx tsc --noEmit
npm run lint
npx jest --ci --runInBand
npm run test:connection
```

Posamezni ukazi omogočajo:

- `npx tsc --noEmit` – preverjanje pravilnosti TypeScript kode.
- `npm run lint` – statično analizo kode.
- `npx jest --ci --runInBand` – izvajanje avtomatiziranih testov.
- `npm run test:connection` – preverjanje povezave s Supabase.

Za preverjanje podatkovne baze iz korenske mape
projekta izvedemo:

```powershell
npx supabase test db
```

Za celovito preverjanje zalednega API-ja v lokalnem
demonstracijskem okolju v mapi `mobile/` izvedemo:

```powershell
npm run test:api
```

Spletno gradnjo aplikacije preverimo z ukazom:

```powershell
npx expo export --platform web
```

Zgrajena spletna različica se shrani v mapo `mobile/dist/`.

Avtomatizirano preverjanje kode, podatkovne baze,
API-ja in spletne gradnje je vključeno tudi v GitHub Actions.

### 6.1 Odpravljanje težav razvojnega strežnika

Če se med razvojem pojavijo težave s predpomnilnikom
Metro Bundlerja, ustavimo razvojni strežnik in ga
ponovno zaženemo z očiščenim predpomnilnikom:

```powershell
npx expo start --web --clear
```

Če Node.js med gradnjo doseže omejitev pomnilnika,
lahko na računalniku z dovolj razpoložljivega RAM-a
začasno povečamo dovoljeno velikost pomnilnika:

```powershell
$env:NODE_OPTIONS="--max-old-space-size=8192"
npx expo start --web --clear
```

Ponovni zagon razvojnega strežnika ne zahteva
ponastavitve lokalne podatkovne baze.

## 7. Vsakodnevno delo

V korenski mapi BigDeal:

```powershell
# Zagon
npx supabase start

# Preverjanje stanja
npx supabase status

# Zaustavitev
npx supabase stop
```

Po pridobitvi novih migracij (na veji main):

```powershell
git pull --ff-only origin main
npx supabase migration up
npx supabase migration list
```

Popolna ponastavitev lokalne baze, samo kadar je potrebna:

```powershell
npx supabase db reset
```

**Pozor:** ponastavitev izbriše lokalne podatke, ponovno izvede migracije in naloži demonstracijske podatke iz `supabase/seed.sql`, vključno z demo računi (glej [Zaledni API](10-api.md#13-demo-računi-samo-lokalno)).

### 7.1 Prijava, registracija in e-pošta

Nastavitve prijave so v `supabase/config.jsonc` (razdelek `auth`). Po spremembi te datoteke Supabase znova zaženemo, sicer nastavitve ne veljajo:

```powershell
npx supabase stop
npx supabase start
```

- **E-pošta:** lokalni Supabase sporočil ne pošilja zares. Kode za potrditev računa, ponastavitev gesla in spremembo e-pošte najdemo v Mailpitu na `http://127.0.0.1:54324`.
- **Demo računi** (`kupec@bigdeal.test` itd.) so že potrjeni in delujejo z geslom `BigDeal123!`.
- **Nov račun** je treba potrditi s kodo iz e-pošte. Geslo mora imeti vsaj 8 znakov s črkami in številkami.

### 7.2 Prijava z Google računom (neobvezno)

Gumb »Nadaljuj z Google računom« se pokaže samo, ko je Google vklopljen. Za vklop:

1. V [Google Cloud Console](https://console.cloud.google.com/apis/credentials) ustvarimo **OAuth client ID** vrste *Web application*.
2. Pod **Authorized redirect URIs** dodamo `http://127.0.0.1:54321/auth/v1/callback`.
3. V datoteko `supabase/.env` (ni v Gitu) vpišemo skrivnost:

   ```dotenv
   SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=VAS_GOOGLE_CLIENT_SECRET
   ```

4. V `supabase/config.jsonc` pod `auth.external.google` nastavimo `"enabled": true` in v `"client_id"` vpišemo Client ID. Te spremembe ne pošiljamo v Git, ker ima vsak član svoj Google projekt.
5. Supabase znova zaženemo (`npx supabase stop`, `npx supabase start`).

Na telefonu se po prijavi z Googlom aplikacija vrne prek sheme `mobiletemp://` (v Expo Go prek `exp://`). Dovoljeni povratni naslovi so v `auth.additional_redirect_urls`.

## 8. Pravila ekipnega razvoja

- Vsak član uporablja svojo lokalno bazo; dostop do oblaka ni potreben za lokalni razvoj.
- Ne izvajamo `supabase init`, `supabase login` ali `supabase link` za lokalno okolje.
- Spremembe sheme izvajamo prek novih verzioniranih SQL migracij. Že izvedenih migracij ne spreminjamo.
- Ob spremembah sheme ponovno generiramo TypeScript tipe in jih vključimo v ustrezen PR.
- Ukazov s parametrom `--remote` ne izvajamo brez dogovora ekipe.
- Zasebnih ključev, gesel in `.env.local` ne objavljamo. Lokalno okolje uporabljamo v zaupanja vrednem omrežju in samo z demonstracijskimi podatki.
- Politike dostopa do slik in dodatne poslovne funkcije bomo dodajali med razvojem backenda.