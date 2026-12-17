# BigDeal – Arhitektura sistema

## 1. Pregled arhitekture

BigDeal temelji na arhitekturi odjemalec–strežnik, pri čemer mobilna aplikacija uporablja platformo Supabase kot zaledni sistem (Backend as a Service – BaaS).

Mobilna aplikacija omogoča uporabniško interakcijo, odkrivanje ponudb, ustvarjanje rezervacij in dostop do poslovnih funkcionalnosti.

Supabase zagotavlja podatkovno bazo, avtentikacijo, nadzor dostopa do podatkov, shranjevanje datotek in izvajanje zaledne poslovne logike.

Arhitektura je zasnovana modularno, tako da omogoča neodvisen razvoj posameznih funkcionalnosti in postopno nadgrajevanje sistema.

## 2. Arhitekturni diagram

```mermaid
flowchart TB
    subgraph CLIENT["Odjemalci"]
        USER["Kupci in ponudniki"]
        MOBILE["Mobilna aplikacija<br/>React Native + Expo + TypeScript"]
        PROTOTYPE["Interaktivni UX prototip<br/>HTML + CSS + JavaScript"]

        USER --> MOBILE
    end

    subgraph BACKEND["Supabase - zaledni sistem"]
        AUTH["Supabase Auth<br/>Avtentikacija"]
        API["Data API<br/>Dostop do podatkov"]
        STORAGE["Supabase Storage<br/>Fotografije"]
        RPC["PostgreSQL Functions<br/>Poslovna logika"]
        DB["PostgreSQL + PostGIS<br/>Podatkovna baza in RLS"]
        EDGE["Edge Functions<br/>Zunanje integracije"]
        CRON["Supabase Cron<br/>Casovna avtomatizacija"]

        API --> RPC
        API --> DB
        RPC --> DB
        CRON --> EDGE
        CRON --> RPC
        EDGE --> DB
    end

    MOBILE -->|"HTTPS"| AUTH
    MOBILE -->|"HTTPS / Supabase SDK"| API
    MOBILE --> STORAGE

    subgraph EXTERNAL["Zunanje storitve"]
        MAPS["Zemljevidi in navigacija"]
        PUSH["Expo Push Service"]
        EMAIL["E-postna obvestila"]
    end

    MOBILE --> MAPS
    EDGE --> PUSH
    EDGE --> EMAIL

    PROTOTYPE -.->|"Demonstracijski podatki"| MOCK["Lokalni testni podatki"]

    classDef client fill:#DBEAFE,stroke:#6489BD,color:#1E3A5F
    classDef backend fill:#DDF2E3,stroke:#57956C,color:#244D32
    classDef external fill:#FEF0D5,stroke:#C49A50,color:#624619
    classDef demo fill:#F1F1F1,stroke:#999999,color:#333333

    class USER,MOBILE client
    class AUTH,API,STORAGE,RPC,DB,EDGE,CRON backend
    class MAPS,PUSH,EMAIL external
    class PROTOTYPE,MOCK demo
```

Diagram prikazuje načrtovano arhitekturo aplikacije BigDeal.

Mobilna aplikacija bo s storitvami Supabase komunicirala prek protokola HTTPS in knjižnice Supabase SDK.

Dostop do podatkov bo nadzorovan s politikami Row Level Security (RLS). Kritične poslovne operacije bodo izvedene prek nadzorovanih zalednih funkcij.

Interaktivni prototip je ločen od dejanskega sistema in uporablja demonstracijske podatke.

Edge Functions, časovna avtomatizacija in zunanje integracije se bodo vključevale postopoma glede na potrebe posameznih funkcionalnosti.

## 3. Tehnološki sklad

### 3.1 Mobilna aplikacija

Mobilna aplikacija uporablja naslednje tehnologije:

- **React Native:** razvoj uporabniškega vmesnika za mobilne in spletne platforme.
- **Expo:** razvojno okolje in dostop do funkcionalnosti naprav.
- **TypeScript:** statična tipizacija podatkov in programske logike.
- **Expo Router:** navigacija med zasloni.
- **Supabase SDK:** komunikacija z zalednim sistemom.
- **React Native Maps:** prikaz zemljevida na mobilnih platformah.
- **Leaflet in OpenStreetMap:** prikaz interaktivnega zemljevida v spletni različici.
- **Expo Location:** pridobivanje lokacije uporabnika ob njegovem dovoljenju.
- **Lucide React Native in React Native SVG:** enotne ikone in vektorski grafični prikazi.
- **react-native-qrcode-svg:** prikaz QR-kode potrjene rezervacije.

Mobilna aplikacija se razvija v mapi `mobile/` in je
organizirana modularno glede na posamezne funkcionalnosti.

Podatkovni sloj je ločen od uporabniškega vmesnika.
Repozitoriji skrbijo za komunikacijo z zalednim sistemom,
pridobivanje podatkov in pretvorbo podatkov v obliko,
primerno za prikaz.

Rezervacijski repozitorij povezuje kupčev rezervacijski
postopek z zalednimi funkcijami za ustvarjanje rezervacij
in pridobivanje prevzemnih kod.

Repozitorij zemljevida uporablja lokacijske poizvedbe
in zaledne funkcije za pridobivanje poslovalnic ter
njihovih aktivnih ponudb.

Zemljevid ima ločeni implementaciji za spletno in
mobilno platformo, medtem ko so podatkovni sloj,
filtri in preostala logika skupni.

Vizualna identiteta aplikacije je centralizirana v
mapi `src/theme/`, skupne komponente pa so shranjene
v mapi `src/shared/`.

Za nadaljnje funkcionalnosti sta predvidena Expo Camera
za skeniranje QR-kod in Expo Notifications za obveščanje
uporabnikov.

### 3.2 Zaledni sistem

Za zaledni sistem uporabljamo platformo Supabase.

Predvidene komponente vključujejo:

- **Supabase Auth:** registracija, prijava in upravljanje uporabniških sej.
- **Supabase Data API:** nadzorovan dostop do podatkov.
- **Row Level Security (RLS):** omejevanje dostopa do podatkov na ravni posameznih zapisov.
- **PostgreSQL Functions (RPC):** izvajanje poslovnih operacij.
- **Supabase Storage:** shranjevanje fotografij in drugih datotek.
- **Supabase Edge Functions:** dodatna poslovna logika in zunanje integracije.
- **Supabase Cron:** izvajanje časovno načrtovanih operacij.

Zaledni sistem bo odgovoren za preverjanje poslovnih pravil, ustvarjanje rezervacij, upravljanje zaloge, preverjanje pooblastil in varno potrjevanje prevzemov.

Konfiguracija zalednega sistema in SQL migracije se hranijo v mapi `supabase/`.

### 3.3 Podatkovna baza

Za trajno shranjevanje podatkov uporabljamo relacijsko podatkovno bazo PostgreSQL.

Osnovni podatkovni model sestavlja 21 lastnih tabel, ki pokrivajo:

- Uporabniške profile.
- Podjetja, poslovalnice in zaposlene.
- Kategorije, ponudbe in zalogo.
- Rezervacije, termine in prevzemne kode.
- Shranjene ponudbe in personalizacijo.
- Obvestila in nastavitve obveščanja.
- Administracijo in sledljivost.

Za geografske podatke in lokacijsko iskanje uporabljamo razširitev PostGIS.

Podatkovno shemo upravljamo prek verzioniranih SQL migracij.

Podrobnosti so opisane v dokumentu [Podatkovni model](04-podatkovni-model.md).

### 3.4 Zunanje storitve

Aplikacija uporablja zemljevid OpenStreetMap prek
knjižnice Leaflet v spletni različici in React Native
Maps na mobilnih platformah.

Lokacijske podatke pridobivamo s knjižnico Expo Location
ob predhodnem dovoljenju uporabnika. Uporabnik lahko
območje iskanja določi tudi ročno.

Za prikaz poti do izbrane poslovalnice aplikacija odpre
zunanjo kartografsko storitev.

Za nadaljnji razvoj so predvidene:

- **Expo Notifications in Expo Push Service:** potisna obvestila.
- **E-poštna storitev:** pošiljanje uporabniških in poslovnih obvestil.
- **Dodatne lokacijske storitve:** geokodiranje in napredne navigacijske funkcionalnosti.

Dodatne zunanje storitve se bodo vključevale postopoma
glede na potrebe posameznih funkcionalnosti.

### 3.5 Razvojno okolje

Za razvoj zalednega sistema uporabljamo:

- Supabase CLI.
- Docker Desktop.
- Lokalno razvojno okolje Supabase.
- Skupni oblačni projekt Supabase.
- Git in GitHub.

Lokalno okolje je namenjeno razvoju in testiranju, oblačno okolje pa skupni integraciji aplikacije.

Spremembe podatkovne baze izvajamo prek SQL migracij, ki omogočajo ponovljivo vzpostavitev podatkovne strukture med člani razvojne ekipe.
