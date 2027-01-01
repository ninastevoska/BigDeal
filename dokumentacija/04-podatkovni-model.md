# BigDeal – Podatkovni model

## 1. Uvod

Podatkovni model aplikacije BigDeal temelji na relacijski podatkovni bazi PostgreSQL, ki jo zagotavlja platforma Supabase.

Model je zasnovan modularno in omogoča podporo uporabniškim računom, podjetjem, poslovalnicam, ponudbam, rezervacijam, prevzemom, personalizaciji, obvestilom in administraciji platforme.

Podatkovna struktura je pripravljena tudi za postopno vključevanje dodatnih funkcionalnosti, opredeljenih v dolgoročni viziji aplikacije.

## 2. Organizacija podatkovnega modela

Podatkovni model sestavlja 21 lastnih tabel, razdeljenih v osem funkcionalnih sklopov:

1. Uporabniški profili.
2. Podjetja, poslovalnice in odpiralni časi.
3. Poslovna članstva, pooblastila in povabila.
4. Kategorije, ponudbe in zaloga.
5. Rezervacije, termini in prevzemne kode.
6. Shranjene ponudbe, priljubljena podjetja in interesi.
7. Obvestila in nastavitve obveščanja.
8. Administracija in sledljivost.

Poleg lastnih tabel uporabljamo sistemske podatkovne strukture Supabase Auth in Supabase Storage.

## 3. Podatkovne entitete

### 3.1 Uporabniški profili

#### `profiles`

Hrani osebne podatke in osnovne nastavitve uporabnika.

Atributi:

- `id` – identifikator uporabnika, povezan z `auth.users`.
- `first_name`, `last_name` – ime in priimek.
- `phone` – neobvezna telefonska številka.
- `avatar_path` – pot do profilne fotografije.
- `personalization_enabled` – nastavitev personalizacije.
- `created_at`, `updated_at` – čas nastanka in zadnje spremembe.
- `allow_team_search` – uporabnikovo soglasje za iskanje profila
  po imenu in priimku. Privzeta vrednost je `FALSE`.

Avtentikacijske podatke upravlja Supabase Auth, zato e-poštnih naslovov in gesel ne podvajamo v uporabniškem profilu.

Profil se samodejno ustvari ob registraciji uporabnika. Vsak uporabnik ima en osebni račun, ne glede na število poslovnih članstev.

### 3.2 Podjetja in poslovalnice

#### `businesses`

Hrani osnovne, uradne in kontaktne podatke podjetja ter podatke o njegovem preverjanju.

Atributi:

- `id` – identifikator podjetja.
- `name`, `legal_name` – javno ime in uradni naziv.
- `registration_number`, `tax_number` – matična in davčna številka.
- `description` – opis podjetja.
- `email`, `phone`, `website_url` – kontaktni podatki.
- `logo_path` – pot do logotipa.
- `verification_status` – status preverjanja.
- `verified_by`, `verified_at` – podatki o potrditvi podjetja.
- `rejection_reason` – razlog zavrnitve.
- `is_active` – stanje aktivnosti podjetja.
- `created_at`, `updated_at` – časovna podatka.

Statusi preverjanja:

- `PENDING` – čakanje na preverjanje.
- `VERIFIED` – potrjeno podjetje.
- `REJECTED` – zavrnjeno podjetje.

#### `business_locations`

Predstavlja fizične poslovalnice posameznega podjetja.

Atributi:

- `id`, `business_id` – identifikator poslovalnice in povezava s podjetjem.
- `name` – naziv poslovalnice.
- `street_address`, `city`, `postal_code`, `country_code` – naslov.
- `location` – geografske koordinate.
- `phone` – kontaktna telefonska številka.
- `timezone` – časovni pas.
- `is_active` – stanje aktivnosti poslovalnice.
- `created_at`, `updated_at` – časovna podatka.

Za shranjevanje geografskih koordinat uporabljamo razširitev PostGIS in podatkovni tip `GEOGRAPHY(Point, 4326)`.

Podjetje ima lahko več poslovalnic, čeprav začetna različica aplikacije predvideva poenostavljeno upravljanje ene poslovalnice.

#### `business_opening_hours`

Hrani tedenske odpiralne čase poslovalnic.

Atributi:

- `id`, `business_location_id` – identifikator in povezava s poslovalnico.
- `day_of_week` – dan v tednu, od 1 do 7.
- `opens_at`, `closes_at` – začetek in konec odpiralnega intervala.
- `created_at`, `updated_at` – časovna podatka.

Poslovalnica lahko vsebuje več odpiralnih intervalov v istem dnevu. Odsotnost intervala pomeni, da je poslovalnica tisti dan zaprta.

### 3.3 Poslovna članstva in povabila

#### `business_members`

Povezuje uporabnike s podjetji ter določa njihove poslovne vloge in pooblastila.

Atributi:

- `id`, `business_id`, `user_id` – identifikator in povezavi s podjetjem ter uporabnikom.
- `role` – poslovna vloga.
- `can_manage_offers` – upravljanje ponudb.
- `can_manage_reservations` – upravljanje rezervacij.
- `can_confirm_pickups` – preverjanje in potrjevanje prevzemov.
- `can_view_statistics` – pregled poslovne statistike.
- `can_manage_team` – upravljanje zaposlenih.
- `can_view_audit_logs` – pregled zgodovine dejavnosti.
- `is_active` – stanje članstva.
- `joined_at`, `revoked_at`, `updated_at` – časovni podatki članstva.

Podprti poslovni vlogi sta:

- `OWNER` – lastnik oziroma upravljavec podjetja.
- `EMPLOYEE` – zaposleni z dodeljenimi pooblastili.

Kombinacija podjetja in uporabnika je enolična.

#### `business_invitations`

Hrani povabila uporabnikom za pridružitev podjetju.

Atributi:

- `id`, `business_id` – identifikator in povezava s podjetjem.
- `invited_by` – uporabnik, ki je ustvaril povabilo.
- `email` – e-poštni naslov povabljene osebe.
- `token_hash` – zgoščena vrednost žetona povabila.
- Šest logičnih atributov poslovnih pooblastil, skladnih s tabelo `business_members`.
- `status` – stanje povabila.
- `created_at`, `expires_at`, `updated_at` – časovni podatki.
- `accepted_at`, `accepted_by` – podatki o sprejetju.
- `revoked_at` – čas preklica.
- `recipient_user_id` – povezava z uporabniškim profilom prejemnika
  poslovnega povabila.

Statusi povabila so `PENDING`, `ACCEPTED`, `DECLINED`,
`REVOKED` in `EXPIRED`.

Privzeta veljavnost povabila je sedem dni. Povabilo in aktivno poslovno članstvo predstavljata ločena podatkovna koncepta.

### 3.4 Kategorije, ponudbe in zaloga

#### `categories`

Hrani kategorije izdelkov, ki omogočajo organizacijo in odkrivanje ponudb.

Atributi:

- `id`, `name`, `slug` – identifikator, naziv in enolična besedilna oznaka.
- `description`, `icon` – opis in ikona.
- `parent_id` – povezava z nadrejeno kategorijo.
- `sort_order` – vrstni red prikaza.
- `is_active` – stanje aktivnosti.
- `created_at`, `updated_at` – časovna podatka.

Podatkovna baza vsebuje naslednje začetne kategorije:

- Hrana in pijača.
- Živila.
- Moda in obutev.
- Elektronika.
- Lepota in nega.
- Šport in prosti čas.
- Dom in vrt.
- Drugo.

#### `offers`

Predstavlja osrednjo entiteto za upravljanje ponudb.

Atributi:

- `id` – identifikator ponudbe.
- `business_location_id` – poslovalnica ponudnika.
- `category_id` – kategorija izdelka.
- `created_by` – ustvarjalec ponudbe.
- `type` – vrsta ponudbe.
- `title`, `description` – naziv in opis.
- `image_path` – pot do fotografije.
- `original_price`, `discounted_price` – redna in znižana cena.
- `discount_percentage` – odstotek popusta.
- `currency` – valuta.
- `terms` – pogoji koriščenja.
- `status` – stanje ponudbe.
- `valid_from`, `valid_until` – obdobje veljavnosti.
- `published_at` – čas objave.
- `created_at`, `updated_at` – časovna podatka.

Podprti vrsti ponudb sta:

- `PROMOTION` – promocijska ponudba brez rezerviranja izdelkov.
- `RESERVABLE` – ponudba, ki omogoča rezerviranje izdelkov.

Statusi ponudbe so `DRAFT`, `ACTIVE`, `PAUSED` in `ARCHIVED`.

Časovna veljavnost in razprodanost se določata na podlagi obdobja veljavnosti in razpoložljive zaloge.

#### `offer_inventory`

Hrani stanje zaloge rezervacijskih ponudb.

Atributi:

- `offer_id` – primarni ključ in povezava s ponudbo.
- `total_quantity` – skupna količina.
- `reserved_quantity` – rezervirana količina.
- `collected_quantity` – prevzeta količina.
- `available_quantity` – samodejno izračunana razpoložljiva količina.
- `max_quantity_per_user` – neobvezna omejitev količine na kupca.
- `low_stock_threshold` – neobvezen prag nizke zaloge.
- `created_at`, `updated_at` – časovna podatka.

Razpoložljiva količina se izračuna po formuli:

    available_quantity = total_quantity
                       - reserved_quantity
                       - collected_quantity

Podatkovne omejitve preprečujejo negativne količine in negativno razpoložljivo zalogo.

### 3.5 Rezervacije in prevzemi

#### `pickup_slots`

Predstavlja termine za osebni prevzem rezerviranih izdelkov.

Atributi:

- `id`, `offer_id` – identifikator in povezava s ponudbo.
- `starts_at`, `ends_at` – začetek in konec termina.
- `max_reservations` – neobvezna omejitev števila rezervacij.
- `is_active` – razpoložljivost termina.
- `created_at`, `updated_at` – časovna podatka.

Posamezna ponudba lahko vsebuje več terminov prevzema.

#### `reservations`

Hrani rezervacije kupcev in njihovo zgodovino.

Atributi:

- `id`, `reservation_code` – identifikator in enolična številka rezervacije.
- `user_id` – kupec.
- `offer_id`, `pickup_slot_id` – ponudba in termin prevzema.
- `quantity` – rezervirana količina.
- `unit_price`, `original_unit_price` – dogovorjena in redna cena na kos.
- `total_price` – samodejno izračunana skupna cena.
- `currency` – valuta.
- `offer_title_snapshot` – naziv ponudbe ob rezervaciji.
- `status` – stanje rezervacije.
- `idempotency_key` – ključ za preprečevanje podvojenih zahtev.
- `expires_at` – čas poteka rezervacije.
- `created_at`, `updated_at` – časovna podatka.
- `cancelled_at`, `cancelled_by`, `cancellation_reason` – podatki o preklicu.
- `completed_at`, `completed_by` – podatki o prevzemu.

Statusi rezervacije:

- `CONFIRMED` – potrjena rezervacija.
- `COMPLETED` – uspešno prevzeta rezervacija.
- `CANCELLED` – preklic s strani kupca.
- `CANCELLED_BY_PROVIDER` – preklic s strani ponudnika.
- `EXPIRED` – potekla oziroma neprevzeta rezervacija.

Dogovorjena cena in naziv ponudbe se hranita neodvisno od poznejših sprememb ponudbe.

Sestavljeni tuji ključ zagotavlja, da izbrani termin pripada ustrezni ponudbi.

#### `reservation_tokens`

Hrani varnostne podatke prevzemnih žetonov, namenjenih preverjanju QR-kod.

Atributi:

- `reservation_id` – primarni ključ in povezava z rezervacijo.
- `token_hash` – enolična zgoščena vrednost prevzemnega žetona.
- `created_at`, `expires_at` – čas nastanka in poteka.
- `used_at` – čas uspešne uporabe.
- `revoked_at` – čas razveljavitve.

Neposreden dostop običajnih uporabnikov do te tabele ni dovoljen.

### 3.6 Shranjene ponudbe in personalizacija

#### `saved_offers`

Povezuje uporabnike z njihovimi shranjenimi ponudbami.

Atributi: `user_id`, `offer_id`, `created_at`.

#### `favorite_businesses`

Povezuje uporabnike z njihovimi priljubljenimi podjetji.

Atributi: `user_id`, `business_id`, `created_at`.

#### `user_interests`

Povezuje uporabnike z izbranimi interesnimi kategorijami.

Atributi: `user_id`, `category_id`, `created_at`.

Vse tri tabele uporabljajo sestavljene primarne ključe, ki preprečujejo podvajanje povezav.

Podatki so vezani na osebni uporabniški račun. Ponudnikom bo omogočen samo dostop do ustrezne agregirane statistike, ne do osebnih podatkov uporabnikov.

### 3.7 Obvestila

#### `notifications`

Hrani obvestila, namenjena posameznim uporabnikom.

Atributi:

- `id`, `user_id` – identifikator in prejemnik.
- `type` – vrsta obvestila.
- `title`, `body` – naslov in vsebina.
- `offer_id`, `reservation_id`, `business_id` – povezani poslovni objekti.
- `metadata` – dodatni strukturirani podatki.
- `deduplication_key` – ključ za preprečevanje podvajanja dogodkov.
- `read_at` – čas branja.
- `created_at` – čas nastanka.

Podprte vrste obvestil vključujejo dogodke rezervacij, opomnike, spremembe zaloge, poslovna povabila, spremembe pooblastil, preverjanje podjetij in promocijska obvestila.

#### `notification_preferences`

Hrani individualne nastavitve uporabnika za posamezno vrsto in kanal obvestila.

Atributi:

- `user_id` – uporabnik.
- `notification_type` – vrsta obvestila.
- `channel` – kanal obveščanja.
- `is_enabled` – stanje nastavitve.
- `updated_at` – čas spremembe.

Podprti kanali so `IN_APP`, `PUSH` in `EMAIL`.

Sestavljeni primarni ključ vključuje uporabnika, vrsto obvestila in kanal.

#### `user_devices`

Hrani podatke o napravah za prejemanje push obvestil.

Atributi:

- `id`, `user_id` – identifikator in uporabnik.
- `push_token` – enolični žeton naprave.
- `platform` – Android ali iOS.
- `is_active` – stanje aktivnosti.
- `last_seen_at` – čas zadnje aktivnosti.
- `created_at`, `updated_at` – časovna podatka.

Uporabnik ima lahko več registriranih naprav.

#### `notification_deliveries`

Hrani podatke o dostavi e-poštnih in push obvestil.

Atributi:

- `id`, `notification_id`, `device_id` – identifikator in povezave.
- `channel`, `status` – kanal in stanje dostave.
- `attempt_count` – število poskusov.
- `scheduled_at`, `next_attempt_at` – čas načrtovane dostave in ponovnega poskusa.
- `processing_started_at`, `sent_at` – čas obdelave in pošiljanja.
- `provider_message_id` – identifikator zunanjega ponudnika obveščanja.
- `error_message` – opis morebitne napake.
- `created_at`, `updated_at` – časovna podatka.

Statusi dostave so `PENDING`, `PROCESSING`, `SENT`, `FAILED` in `CANCELLED`.

Podatkovna struktura omogoča evidentiranje neuspelih dostav, ponovne poskuse pošiljanja in preprečevanje podvajanja zapisov dostave.

### 3.8 Administracija in sledljivost

#### `platform_admins`

Določa administratorje platforme BigDeal.

Atributi: `user_id`, `is_active`, `created_at`, `updated_at`.

Administratorske pravice so ločene od poslovnih vlog in pooblastil uporabnika.

#### `audit_logs`

Hrani zgodovino pomembnih poslovnih in administratorskih dejanj.

Atributi:

- `id` – identifikator dogodka.
- `actor_id` – izvajalec dejanja.
- `business_id`, `business_location_id` – podjetje in poslovalnica.
- `action` – vrsta dejanja.
- `entity_type`, `entity_id` – povezani podatkovni objekt.
- `old_values`, `new_values` – relevantne prejšnje in nove vrednosti.
- `created_at` – čas dogodka.

Zgodovina dejavnosti ni neposredno dostopna za ustvarjanje, spreminjanje ali brisanje običajnim uporabnikom.

## 4. Entitetno-relacijski diagrami

Entitetno-relacijski diagrami prikazujejo glavne podatkovne entitete aplikacije BigDeal, njihove medsebojne povezave in kardinalnosti.

Zaradi preglednosti je podatkovni model razdeljen na tri funkcionalne sklope.

Barvna legenda:

- Modra – uporabniški računi, avtentikacija in pooblastila.
- Zelena – podjetja, ponudbe in rezervacije.
- Oranžna – personalizacija, obvestila in sledljivost.

### 4.1 Uporabniki, podjetja in zaposleni

Diagram prikazuje povezave med uporabniškimi računi, podjetji, poslovalnicami, poslovnimi članstvi in povabili zaposlenim.

```mermaid
erDiagram
    direction TB

    auth_users ||--|| profiles : "ima profil"
    profiles ||--o{ business_members : "sodeluje"
    businesses ||--o{ business_members : "ima člane"
    businesses ||--o{ business_invitations : "ima povabila"
    businesses ||--o{ business_locations : "ima poslovalnice"
    business_locations ||--o{ business_opening_hours : "ima odpiralne čase"
    profiles ||--o| platform_admins : "lahko administrira"

    classDef identity fill:#DBEAFE,stroke:#6489BD,color:#1E3A5F,stroke-width:2px
    classDef business fill:#E7EFD8,stroke:#80955B,color:#344525,stroke-width:2px

    class auth_users,profiles,business_members,business_invitations,platform_admins identity
    class businesses,business_locations,business_opening_hours business
```

Uporabnik ima en osebni profil in lahko prek poslovnih članstev sodeluje v več podjetjih.

Podjetje lahko vsebuje več poslovalnic, vsaka poslovalnica pa ima svoje odpiralne intervale.

Administratorska pooblastila so ločena od poslovnih članstev.

### 4.2 Ponudbe, rezervacije in prevzemi

Diagram predstavlja osrednji poslovni proces aplikacije, ki povezuje ponudbe, zalogo, termine prevzema in rezervacije kupcev.

```mermaid
erDiagram
    direction TB

    business_locations ||--o{ offers : "objavlja"
    categories ||--o{ offers : "razvršča"
    categories |o--o{ categories : "ima podkategorije"
    offers ||--o| offer_inventory : "ima zalogo"
    offers ||--o{ pickup_slots : "ima termine"
    offers ||--o{ reservations : "prejema rezervacije"
    profiles |o--o{ reservations : "rezervira"
    pickup_slots ||--o{ reservations : "določa prevzem"
    reservations ||--o| reservation_tokens : "ima prevzemni žeton"

    classDef identity fill:#DBEAFE,stroke:#6489BD,color:#1E3A5F,stroke-width:2px
    classDef business fill:#E7EFD8,stroke:#80955B,color:#344525,stroke-width:2px

    class profiles,reservation_tokens identity
    class business_locations,categories,offers,offer_inventory,pickup_slots,reservations business
```

Vsaka ponudba pripada eni poslovalnici in eni kategoriji.

Rezervacijske ponudbe imajo predvideno zalogo in termine prevzema. Rezervacija povezuje kupca, ponudbo in izbrani termin ter omogoča preverjanje prevzema prek prevzemnega žetona.

Promocijske ponudbe ne vključujejo rezerviranja izdelkov.

### 4.3 Personalizacija, obvestila in sledljivost

Diagram prikazuje podporne funkcionalnosti aplikacije, namenjene izboljšanju uporabniške izkušnje, obveščanju in spremljanju poslovnih dejanj.

```mermaid
erDiagram
    direction TB

    profiles ||--o{ saved_offers : "shranjuje"
    offers ||--o{ saved_offers : "je shranjena"
    profiles ||--o{ favorite_businesses : "spremlja"
    businesses ||--o{ favorite_businesses : "je priljubljeno"
    profiles ||--o{ user_interests : "izbere"
    categories ||--o{ user_interests : "predstavlja interes"

    profiles ||--o{ notifications : "prejema"
    profiles ||--o{ notification_preferences : "nastavlja"
    profiles ||--o{ user_devices : "registrira"
    notifications ||--o{ notification_deliveries : "ima dostave"
    user_devices |o--o{ notification_deliveries : "prejema push"

    profiles |o--o{ audit_logs : "izvaja dejanja"
    businesses |o--o{ audit_logs : "ima zgodovino"
    business_locations |o--o{ audit_logs : "beleži dejavnosti"

    classDef identity fill:#DBEAFE,stroke:#6489BD,color:#1E3A5F,stroke-width:2px
    classDef business fill:#E7EFD8,stroke:#80955B,color:#344525,stroke-width:2px
    classDef support fill:#FEF0D5,stroke:#C49A50,color:#624619,stroke-width:2px

    class profiles identity
    class offers,businesses,categories,business_locations business
    class saved_offers,favorite_businesses,user_interests,notifications,notification_preferences,user_devices,notification_deliveries,audit_logs support
```

Shranjene ponudbe, priljubljena podjetja in uporabniški interesi so vezani na osebni uporabniški račun.

Sistem obveščanja ločuje vsebino obvestil, uporabniške nastavitve, registrirane naprave in evidenco dostave.

Zgodovina poslovnih dejanj omogoča sledljivost pomembnih sprememb v sistemu.

### 4.4 Obseg diagramov

Diagrami predstavljajo konceptualni pregled glavnih relacij med entitetami. Zaradi preglednosti ne prikazujejo vseh pomožnih tujih ključev in atributov.

Natančne definicije podatkovnih struktur, relacij in omejitev so določene v SQL migracijah v mapi `supabase/migrations/`.


## 5. Integriteta podatkov

Za zagotavljanje konsistentnosti podatkov uporabljamo:

- Primarne in tuje ključe.
- Enolične in sestavljene ključe.
- Omejitve `NOT NULL`, `UNIQUE` in `CHECK`.
- Enumeracije za vrste in statuse entitet.
- Samodejno izračunane atribute.
- Samodejno posodabljanje časovnih atributov.
- Indekse za učinkovito izvajanje poizvedb.

Podatkovne omejitve med drugim zagotavljajo:

- Enoličnost poslovnih članstev.
- Veljavnost cen in odstotkov popusta.
- Pravilnost časovnih intervalov.
- Nenegativno stanje zaloge.
- Pripadnost termina ustrezni ponudbi.
- Pripadnost poslovalnice ustreznemu podjetju pri beleženju dejanj.
- Skladnost statusov rezervacij s podatki o preklicu in prevzemu.
- Enoličnost prevzemnih žetonov.

Zahtevnejša poslovna pravila, ki vključujejo več povezanih tabel, bodo izvedena prek zalednih funkcij in transakcij.

## 6. Varnost in dostop do podatkov

Na vseh lastnih tabelah je omogočen Row Level Security (RLS).

Trenutno so implementirane osnovne politike za:

- Pregled in urejanje lastnega uporabniškega profila.
- Pregled lastnih poslovnih članstev.
- Javni pregled aktivnih kategorij.
- Pregled lastnih rezervacij.
- Pregled in odstranjevanje lastnih shranjenih ponudb.
- Pregled in odstranjevanje lastnih priljubljenih podjetij.
- Upravljanje lastnih uporabniških interesov.
- Pregled lastnih obvestil in spreminjanje stanja prebranosti.
- Upravljanje lastnih nastavitev obveščanja.

Preostali dostopi so privzeto omejeni.

Dodatne politike in zaledne funkcije bodo implementirane skupaj s pripadajočimi funkcionalnostmi.

Kritične operacije, kot so ustvarjanje rezervacij, spreminjanje zaloge, potrjevanje prevzemov, dodeljevanje pooblastil in administratorska dejanja, bodo potekale prek nadzorovanih zalednih funkcij.

## 7. Tehnične konvencije

Pri podatkovnem modelu uporabljamo naslednje konvencije:

- Angleška poimenovanja v obliki `snake_case`.
- Poimenovanja tabel v množini.
- UUID kot osnovni tip identifikatorjev.
- TIMESTAMPTZ za časovne podatke.
- TIME za dnevne odpiralne intervale.
- NUMERIC za denarne vrednosti.
- INTEGER za količine.
- BOOLEAN za logične vrednosti.
- ENUM za vnaprej določene vrste in statuse.
- JSONB za dodatne strukturirane podatke.
- PostGIS GEOGRAPHY za geografske koordinate.

Fotografije in druge datoteke so predvidene za shranjevanje v Supabase Storage, v podatkovni bazi pa hranimo poti do teh datotek.

Privzeta valuta je EUR, privzeti časovni pas poslovalnic pa Europe/Ljubljana.

## 8. SQL migracije

Podatkovno shemo upravljamo prek verzioniranih SQL migracij v mapi `supabase/migrations/`.

Osnovna podatkovna struktura je razdeljena na naslednje migracije:

| Migracija | Vsebina |
|---|---|
| `20261210202415_create_profiles.sql` | Uporabniški profili |
| `20261210202940_create_businesses_and_locations.sql` | Podjetja, poslovalnice in odpiralni časi |
| `20261210203130_create_business_members_and_invitations.sql` | Poslovna članstva in povabila |
| `20261210203407_create_categories_offers_and_inventory.sql` | Kategorije, ponudbe in zaloga |
| `20261210203615_create_reservations_and_pickups.sql` | Rezervacije, termini in prevzemni žetoni |
| `20261210203929_create_saved_offers_favorites_and_interests.sql` | Shranjene ponudbe, priljubljena podjetja in interesi |
| `20261210204030_create_notifications.sql` | Obvestila in nastavitve obveščanja |
| `20261210204125_create_platform_admins_and_audit_logs.sql` | Administracija in sledljivost |

Migracije omogočajo ponovljivo vzpostavitev podatkovne baze ter usklajevanje podatkovne strukture med člani razvojne ekipe.

## 9. Trenutno stanje in nadaljnji razvoj

Osnovna podatkovna struktura vključuje vseh 21 predvidenih tabel. Vseh osem osnovnih migracij je bilo uspešno izvedenih v lokalnem razvojnem okolju.

Ustvarjena podatkovna struktura še ne pomeni, da so vse pripadajoče funkcionalnosti aplikacije implementirane.

V nadaljevanju je predvidena implementacija:

- Preostalih RLS politik in poslovnih pooblastil.
- Zalednih funkcij za upravljanje podjetij in zaposlenih.
- Upravljanja ponudb in fotografij.
- Transakcijske logike rezervacij in zaloge.
- Generiranja, preverjanja in razveljavljanja prevzemnih kod.
- Samodejnega poteka rezervacij.
- Geografskega iskanja ponudb.
- Pošiljanja in načrtovanja obvestil.
- Poslovne statistike in administratorskih operacij.
- Postopkov brisanja oziroma anonimizacije osebnih podatkov.
- Avtomatiziranih funkcionalnih in varnostnih testov.

Podatkovni model se bo postopoma dopolnjeval glede na potrebe implementacije. Dodatne podatkovne strukture za prihodnje funkcionalnosti bomo uvajali z novimi migracijami.

## 10. Povezana dokumentacija

- [Opis projekta](01-opis-projekta.md)
- [Ključni uporabniški scenariji](02-uporabniski-scenariji.md)
- [Arhitektura sistema](03-arhitektura.md)
- [Pravila razvoja](05-pravila-razvoja.md)
- [Uporabniška izkušnja in navigacija](06-ux-navigacija.md)
- [Načrt razvoja](07-nacrt-razvoja.md)
- [Vizija in funkcionalne zahteve](08-vizija-in-funkcionalne-zahteve.md)