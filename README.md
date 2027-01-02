
# BigDeal

**Mobilna aplikacija za odkrivanje ugodnih lokalnih ponudb**

BigDeal povezuje lokalne ponudnike s kupci, ki želijo na enem mestu odkrivati aktualne akcije, popuste in ugodne izdelke v svoji bližini. Ponudnikom omogoča večjo prepoznavnost in zmanjševanje količine neprodanih izdelkov, kupcem pa enostavno iskanje ponudb ter rezervacijo izdelkov za osebni prevzem.

## Interaktivni prototip

Aktualni interaktivni prototip BigDeal UX 2.0 prikazuje načrtovano uporabniško izkušnjo, navigacijo ter ključne uporabniške in poslovne funkcionalnosti aplikacije.

**[Odpri interaktivni prototip BigDeal](https://ninastevoska.github.io/BigDeal/)**

Prototip uporablja demonstracijske podatke in predstavlja osnovo za nadaljnji razvoj mobilne aplikacije.

## Trenutno stanje aplikacije

### Funkcionalnosti za kupce

- Pregled in iskanje kategorij.
- Pregled javno dostopnih promocijskih in rezervacijskih ponudb.
- Iskanje in filtriranje ponudb.
- Pregled podrobnosti ponudb.
- Shranjevanje ponudb in sledenje ponudnikom.
- Rezervacija izdelkov z izbiro količine in termina osebnega prevzema.
- Potrditev rezervacije s prikazom QR-kode.
- Pregled aktivnih in preteklih rezervacij s pripadajočimi statusi.
- Ponovni prikaz QR-kode in prevzemne kode aktivne rezervacije.
- Preklic rezervacije pred začetkom termina prevzema.
- Dostop do lokacije prevzema in ponovni ogled ponudbe iz zgodovine rezervacij.
- Interaktivni zemljevid poslovalnic z geolokacijo, iskanjem po območju, filtriranjem in pregledom ponudb.
- Predogled poti do poslovalnice za pešce in voznike, prikaz razdalje in predvidenega časa potovanja ter zagon navigacije v Google Maps.
- Pregled, sprejemanje in zavračanje poslovnih povabil.
- Prikaz števila čakajočih poslovnih povabil v profilu.
- Upravljanje zasebnosti pri iskanju uporabniškega profila.

### Funkcionalnosti za ponudnike

- Prijava v ponudnikov način.
- Izbira in zamenjava aktivnega podjetja.
- Poslovni začetni zaslon s prikazom dejanj glede na uporabniška pooblastila.
- Pregled števila današnjih prevzemov.
- Skeniranje QR-kod kupcev s kamero in možnost ročnega vnosa prevzemne kode.
- Preverjanje veljavnosti rezervacije in prikaz podatkov o prevzemu.
- Potrditev osebnega prevzema s preprečevanjem večkratne potrditve iste rezervacije.
- Pregled aktivnih in nekdanjih članov poslovne ekipe.
- Iskanje in povabljanje registriranih uporabnikov neposredno v aplikaciji.
- Dodeljevanje in spreminjanje individualnih poslovnih pooblastil.
- Pregled zgodovine poslovnih povabil in preklic čakajočih povabil.
- Odvzem poslovnega dostopa zaposlenim.
- Nadzor delegiranja pooblastil na uporabniškem vmesniku in zalednem sistemu.

### Sistem obvestil

- Skupni center obvestil za prijavljene uporabnike.
- Pregled prebranih in neprebranih obvestil.
- Označevanje posameznih ali vseh obvestil kot prebranih.
- Števec neprebranih obvestil v profilu in spodnji navigaciji.
- Samodejno osveževanje obvestil prek Supabase Realtime.
- Neposredno odpiranje poslovnih povabil in kupčevih rezervacij.
- Postopno nalaganje starejših obvestil.
- Nadzor dostopa do obvestil na zalednem sistemu.

### Uporabniški vmesnik

Aplikacija uporablja enoten sistem barv, tipografije,
razmikov in ikon. Kategorije imajo svojo barvno identiteto,
ki skupaj z ikonami in besedilnimi oznakami omogoča
enostavnejše prepoznavanje.

Spletna in mobilna različica uporabljata skupne komponente
in poslovno logiko.

### Nadaljnji razvoj

V nadaljnjih fazah so predvideni objavljanje in urejanje
ponudb, upravljanje rezervacij na strani ponudnika,
potisna in e-poštna obvestila ter namenski zasloni
za upravljanje podjetja in poslovne statistike.

## Tehnologije

- **Mobilna aplikacija:** React Native, Expo, TypeScript, Expo Router.
- **Zaledni sistem:** Supabase (Backend as a Service).
- **Podatkovna baza:** PostgreSQL, PostGIS.
- **Avtentikacija:** Supabase Auth.
- **Nadzor dostopa:** Row Level Security (RLS).
- **Zaledna poslovna logika:** PostgreSQL Functions (RPC).
- **Shranjevanje datotek:** Supabase Storage.
- **Izbira in zajem fotografij:** Expo Image Picker, Expo File System.
- **Zemljevidi:** React Native Maps, Leaflet, OpenStreetMap.
- **Geolokacija:** Expo Location.
- **Ikone in grafični prikazi:** Lucide React Native, React Native SVG.
- **QR-kode:** react-native-qrcode-svg, Expo Camera.
- **Avtomatizirano testiranje:** Jest, React Native Testing Library, pgTAP.
- **CI:** GitHub Actions.
- **Razvojno okolje:** Node.js, npm, Docker, Supabase CLI.
- **Izračun poti:** OpenRouteService, Supabase Edge Functions.
- **Sprotno obveščanje:** Supabase Realtime.

## Struktura projekta

```text
BigDeal/
├── mobile/           
├── supabase/         # Konfiguracija, SQL migracije in demo podatki
├── docs/             # Interaktivni prototip (GitHub Pages)
├── dokumentacija/   
├── scripts/          
├── package.json      
└── README.md
```

## Namestitev in zagon

### 1. Predpogoji

- [Git](https://git-scm.com/downloads)
- [Node.js 22](https://nodejs.org/) in npm
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) za lokalni Supabase
- Expo Go ali ustrezno razvojno okolje za testiranje na mobilni napravi

### 2. Pridobitev projekta

```powershell
git clone https://github.com/ninastevoska/BigDeal.git
cd BigDeal
```

Če je projekt že prenesen, na veji `main` pridobimo najnovejše spremembe:

```powershell
git pull --ff-only origin main
```

### 3. Namestitev razvojnih odvisnosti

V korenski mapi projekta izvedemo:

```powershell
npm ci
```

S tem se namesti tudi projektna različica Supabase CLI.

### 4. Zagon lokalnega zalednega sistema

Zaženemo Docker Desktop in v korenski mapi projekta izvedemo:

```powershell
npm run supabase:start
npx supabase migration up
npm run supabase:status
```

Ob prvem zagonu se prenesejo potrebne Docker slike in vzpostavi lokalno okolje Supabase.

| Storitev | Lokalni naslov |
|---|---|
| Supabase Studio | http://127.0.0.1:54323 |
| Supabase API | http://127.0.0.1:54321 |
| PostgreSQL | 127.0.0.1:54322 |
| Mailpit | http://127.0.0.1:54324 |

### 5. Konfiguracija mobilne aplikacije

```powershell
cd mobile
npm ci
```

Ustvarimo lokalno konfiguracijsko datoteko, če še ne obstaja:

```powershell
if (-not (Test-Path .env.local)) {
    Copy-Item .env.example .env.local
}
```

V datoteko `mobile/.env.local` vpišemo:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=VAS_LOKALNI_JAVNI_KLJUC
```

Javni ključ pridobimo iz izpisa ukaza `npm run supabase:status`, izvedenega v korenski mapi projekta.

Datoteke `.env.local` ne vključujemo v Git. Mobilna aplikacija ne sme uporabljati zasebnega oziroma service_role ključa.

### 6. Zagon aplikacije

V mapi `mobile/` zaženemo:

```powershell
npm start
```

Za neposreden zagon posamezne različice uporabimo:

```powershell
# Spletna različica
npm run web

# Android
npm run android

# iOS (macOS)
npm run ios
```

Pri uporabi fizičnega telefona ali emulatorja moramo naslov Supabase API prilagoditi napravi. Naslov `127.0.0.1` na telefonu ne kaže na razvojni računalnik.

### Izračun poti do poslovalnice

Za lokalno uporabo funkcionalnosti izračuna poti pridobimo API-ključ na [OpenRouteService](https://openrouteservice.org/).

V datoteki `supabase/functions/.env` nastavimo:

```dotenv
ORS_API_KEY=VAS_API_KLJUC
```

Datoteke ne vključujemo v Git.

Po zagonu lokalnega Supabase v ločenem terminalu iz korenske mape projekta izvedemo:

```powershell
npx supabase functions serve get-route --env-file supabase/functions/.env
```

Dodatna namestitev Deno za izvajanje funkcije ni potrebna. Brez API-ključa izračun poti ni na voljo, ostale funkcionalnosti aplikacije pa delujejo neodvisno.

© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors

### Uporaba oblačnega okolja Supabase

Namesto lokalnega okolja lahko aplikacijo povežemo tudi z oblačno razvojno bazo Supabase.

V datoteki `mobile/.env.local` nastavimo URL razvojnega projekta in pripadajoči javni ključ:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=VAS_JAVNI_KLJUC
```

Za uporabo oblačnega okolja Docker Desktop in lokalni Supabase nista potrebna. Oblačna baza mora imeti izvedene ustrezne migracije.

Spremembe skupne oblačne baze izvajamo po predhodnem dogovoru ekipe.

## Demonstracijski podatki

Demonstracijski podatki so shranjeni v datoteki `supabase/seed.sql`,
fotografije ponudb pa v mapi `supabase/seed-assets/`.

Po zagonu lokalnega Supabase, izvedbi migracij in namestitvi
odvisnosti mobilne aplikacije iz korenske mape izvedemo:

```powershell
npm run supabase:seed-images
```

Skripta naloži fotografije v Supabase Storage in jih poveže
s ponudbami. Že uvožene in ročno spremenjene ponudbe preskoči.

Za ponovno vzpostavitev demonstracijskih podatkov izvedemo:

```powershell
npm run supabase:reset
npm run supabase:seed-images
```

**Pozor:** ponastavitev izbriše obstoječe lokalne podatke.

Viri in licence fotografij so navedeni v
[VIRI.md](supabase/seed-assets/VIRI.md).
Informacije o demonstracijskih računih so opisane v dokumentaciji zalednega API-ja.

## Preverjanje delovanja

V mapi `mobile/` izvedemo:

```powershell
npx tsc --noEmit
npm run test:connection
```

Prvi ukaz preveri pravilnost TypeScript kode, drugi pa povezavo s Supabase in dostop do kategorij.

## Zaustavitev lokalnega okolja

Razvojni strežnik Expo zaustavimo s kombinacijo `Ctrl + C`.

V korenski mapi projekta nato izvedemo:

```powershell
npm run supabase:stop
```

## Dokumentacija

- [Opis projekta in diagram primerov uporabe](dokumentacija/01-opis-projekta.md)
- [Ključni uporabniški scenariji](dokumentacija/02-uporabniski-scenariji.md)
- [Arhitektura sistema](dokumentacija/03-arhitektura.md)
- [Podatkovni model](dokumentacija/04-podatkovni-model.md)
- [Pravila razvoja](dokumentacija/05-pravila-razvoja.md)
- [Uporabniška izkušnja in navigacija](dokumentacija/06-ux-navigacija.md)
- [Načrt razvoja](dokumentacija/07-nacrt-razvoja.md)
- [Vizija in funkcionalne zahteve](dokumentacija/08-vizija-in-funkcionalne-zahteve.md)
- [Vzpostavitev razvojnega okolja](dokumentacija/09-vzpostavitev-razvojnega-okolja.md)
- [Zaledni API](dokumentacija/10-api.md)
