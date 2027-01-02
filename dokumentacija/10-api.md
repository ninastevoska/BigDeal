# BigDeal – Zaledni API (Supabase)

Dokument opisuje, kako mobilna aplikacija dostopa do zalednega sistema. Namenjen je razvijalcem uporabniškega vmesnika.

Zaledni sistem je **Supabase** (glej [Arhitektura](03-arhitektura.md)). Ločenega REST strežnika ni: aplikacija uporablja knjižnico `@supabase/supabase-js` in že pripravljen odjemalec `mobile/src/data/supabase/client.ts`.

## 1. Kako klicati API

Obstajata dva načina:

| Način | Kdaj | Primer |
|---|---|---|
| `supabase.from('tabela').select(...)` | Branje podatkov, ki jih zaščitijo RLS politike | kategorije, podrobnosti ponudbe, obvestila |
| `supabase.rpc('funkcija', { p_... })` | Iskanje in vsa poslovna dejanja | iskanje ponudb, rezervacija, potrditev prevzema |

Vsa dejanja, ki spreminjajo zalogo, rezervacije, ponudbe ali pooblastila, potekajo **samo prek RPC funkcij**. Neposredno pisanje v te tabele ni dovoljeno.

Imena parametrov RPC funkcij imajo predpono `p_`. Neobvezne parametre lahko izpustimo.

```typescript
const { data, error } = await supabase.rpc('search_offers', {
  p_category_slug: 'food-and-drinks',
  p_latitude: 46.0569,
  p_longitude: 14.5058,
  p_radius_meters: 5000,
});
```

### 1.1 Napake

Poslovne napake vrnejo stabilno angleško kodo v `error.message`, morebitne podrobnosti pa v `error.details`. Aplikacija kodo preslika v slovensko besedilo (seznam v [poglavju 8](#8-kode-napak)).

```typescript
const { data, error } = await supabase.rpc('create_reservation', { ... });

if (error?.message === 'INSUFFICIENT_STOCK') {
  // error.details vsebuje trenutno razpoložljivo količino, npr. "3"
}
```

Napaka `permission denied` pomeni, da funkcija ali tabela za trenutnega uporabnika ni dostopna (npr. gost kliče funkcijo, ki zahteva prijavo).

### 1.2 TypeScript tipi

Po vsaki spremembi migracij ponovno generiramo tipe:

```powershell
npx supabase gen types typescript | Out-File -Encoding utf8 mobile/src/data/supabase/database.types.ts
```

Tipi vključujejo tudi parametre in rezultate vseh RPC funkcij.

### 1.3 Demo računi (samo lokalno)

`supabase/seed.sql` ustvari štiri račune z geslom **`BigDeal123!`**:

| E-pošta | Vloga |
|---|---|
| `kupec@bigdeal.test` | kupec |
| `ponudnik@bigdeal.test` | lastnik podjetij *Pekarna Zlato Zrno* in *Kavarna Aroma* |
| `zaposleni@bigdeal.test` | zaposleni v *Pekarni Zlato Zrno* (rezervacije in prevzemi) |
| `admin@bigdeal.test` | administrator platforme |

Seed vsebuje še 12 podjetij, 15 poslovalnic, 48 ponudb in 48 terminov prevzema. Datumi so relativni, zato so ponudbe po vsakem `npx supabase db reset` znova aktualne.

### 1.4 Fotografije

Bucketi so zasebni, zato slike prikazujemo s podpisanimi URL-ji. Poti v bazi so relativne glede na bucket.

| Bucket | Pot | Nalaganje | Branje |
|---|---|---|---|
| `offer-images` | `{business_id}/{ime}.jpg` | člani s `can_manage_offers` | vsi |
| `business-logos` | `{business_id}/{ime}.png` | lastnik oz. `can_manage_team` | vsi |
| `profile-avatars` | `{user_id}/{ime}.jpg` | uporabnik sam | uporabnik sam |

```typescript
// Nalaganje fotografije ponudbe
const path = `${businessId}/${crypto.randomUUID()}.jpg`;
await supabase.storage.from('offer-images').upload(path, file, { contentType: 'image/jpeg' });
// path nato pošljemo kot p_image_path v create_offer / update_offer

// Prikaz več slik naenkrat (npr. seznam ponudb)
const { data } = await supabase.storage
  .from('offer-images')
  .createSignedUrls(offers.map((o) => o.image_path), 60 * 60);
```

Seed ponudbe imajo poti `demo/offers/...`, ki ne obstajajo v Storage. Aplikacija naj v tem primeru prikaže nadomestno sliko.

---

## 2. Javni dostop (gost in prijavljen uporabnik)

### 2.1 Kategorije

```typescript
const { data } = await supabase
  .from('categories')
  .select('id, name, slug, icon')
  .order('sort_order');
```

### 2.2 Iskanje ponudb – `search_offers`

Seznam aktualnih ponudb potrjenih podjetij. Vsi parametri so neobvezni.

| Parameter | Tip | Opis |
|---|---|---|
| `p_category_slug` | text | npr. `food-and-drinks` |
| `p_type` | `PROMOTION` \| `RESERVABLE` | vrsta ponudbe |
| `p_search` | text | iskanje po nazivu, opisu in imenu podjetja |
| `p_latitude`, `p_longitude` | number | lokacija uporabnika; rezultati so razvrščeni po oddaljenosti |
| `p_radius_meters` | integer | iskalni radij (privzeto v aplikaciji 5000) |
| `p_business_id` | uuid | ponudbe enega podjetja |
| `p_limit`, `p_offset` | integer | stranjenje (privzeto 50, največ 200) |

Vrne: `offer_id, type, title, description, image_path, original_price, discounted_price, discount_percentage, valid_from, valid_until, category_id, category_slug, category_name, business_id, business_name, business_logo_path, location_id, location_name, street_address, city, latitude, longitude, distance_meters, available_quantity`.

`available_quantity` je `null` pri promocijskih ponudbah in `0` pri razprodanih rezervacijskih ponudbah (te ostanejo vidne z oznako *Razprodano*).

### 2.3 Zemljevid – `get_map_locations`

En označevalnik na poslovalnico z vsaj eno ustrezno ponudbo.

| Parameter | Opis |
|---|---|
| `p_latitude`, `p_longitude` | obvezno – središče zemljevida |
| `p_radius_meters` | privzeto 10000 (100 m – 200 km) |
| `p_category_slug`, `p_type` | enaka filtra kot pri seznamu |

Vrne: `location_id, location_name, business_id, business_name, business_logo_path, street_address, city, latitude, longitude, distance_meters, active_offer_count`.

Ponudbe izbrane poslovalnice pridobimo s `search_offers` in filtriranjem po `location_id` oziroma `p_business_id`.

### 2.4 Podrobnosti ponudbe

Podrobnosti beremo neposredno iz tabel. RLS samodejno vrne samo javno dostopne ponudbe in prihodnje aktivne termine.

```typescript
const { data: offer } = await supabase
  .from('offers')
  .select(`
    *,
    category:categories(name, slug),
    inventory:offer_inventory(available_quantity, max_quantity_per_user),
    pickup_slots(id, starts_at, ends_at),
    location:business_locations(
      id, name, street_address, city, postal_code, phone,
      opening_hours:business_opening_hours(day_of_week, opens_at, closes_at),
      business:businesses(id, name, description, logo_path, phone, website_url)
    )
  `)
  .eq('id', offerId)
  .maybeSingle();

// offer === null → ponudba ne obstaja, je potekla ali ni več aktivna
```

Koordinate poslovalnice so na voljo v rezultatu `search_offers` (`latitude`, `longitude`).

### 2.5 Podjetje

```typescript
const { data } = await supabase
  .from('businesses')
  .select('id, name, description, logo_path, email, phone, website_url, business_locations(*)')
  .eq('id', businessId)
  .maybeSingle();
```

---

### 2.6 Izračun poti do poslovalnice

RPC `get_offer_route_destination` na podlagi identifikatorja javno dostopne ponudbe vrne geografske koordinate pripadajoče poslovalnice.

Supabase Edge Function `get-route` posreduje zahtevo za izračun poti storitvi OpenRouteService.

| Vhodni parameter | Opis |
|---|---|
| `start` | Začetne koordinate uporabnika |
| `destination` | Koordinate ciljne poslovalnice |
| `mode` | Način potovanja (`walking` ali `driving`) |

| Izhodni podatek | Opis |
|---|---|
| `coordinates` | Zaporedje koordinat poti |
| `distanceMeters` | Dolžina poti v metrih |
| `durationSeconds` | Predvideni čas potovanja v sekundah |

Edge Function preverja veljavnost vhodnih podatkov in obravnava napake zunanjega API-ja. API-ključ `ORS_API_KEY` je dostopen izključno zalednemu sistemu.

Za izračun poti se začetne in ciljne koordinate posredujejo zunanji storitvi OpenRouteService.

Pred produkcijsko uporabo je treba urediti omejevanje števila zahtev in preveriti konfiguracijo dostopa do Edge Function.



## 3. Kupec (zahteva prijavo)

Registracija, prijava in upravljanje računa potekajo prek `supabase.auth`. V aplikaciji so klici zbrani v `mobile/src/data/repositories/authRepository.ts`, zasloni pa v zavihku **Profil** (`features/auth`, `features/profile`).

Potrditev računa, ponastavitev gesla in sprememba e-pošte delujejo s **6-mestno kodo iz e-pošte** (`verifyOtp`). Zato ne potrebujemo povezav nazaj v aplikacijo in postopek deluje enako na telefonu in na spletu. Slovenske predloge sporočil so v `supabase/templates/`. Lokalno sporočila vidimo v Mailpitu na `http://127.0.0.1:54324`.

| Dejanje | Klic | Opomba |
|---|---|---|
| Registracija | `signUp({ email, password, options: { data: { first_name, last_name } } })` | Profil se ustvari samodejno. Obstoječ naslov vrne uporabnika brez `identities` → »račun že obstaja«. |
| Potrditev računa | `verifyOtp({ email, token, type: 'email' })` | Nova koda: `resend({ type: 'signup', email })` |
| Prijava | `signInWithPassword({ email, password })` | Nepotrjen račun vrne `email_not_confirmed`. |
| Prijava z Googlom | `signInWithOAuth({ provider: 'google' })` | Na telefonu z `expo-web-browser` in `exchangeCodeForSession` (PKCE). Gumb se pokaže samo, če je Google vklopljen (`GET /auth/v1/settings`). |
| Pozabljeno geslo | `resetPasswordForEmail(email)` → `verifyOtp({ type: 'recovery' })` → `updateUser({ password })` | Koda uporabnika prijavi, nato nastavi novo geslo. |
| Sprememba gesla | `signInWithPassword` s trenutnim geslom → `updateUser({ password })` | Samo za račune z geslom (ne za prijavo samo z Googlom). |
| Sprememba e-pošte | (trenutno geslo) → `updateUser({ email })` → `verifyOtp({ email: nov, type: 'email_change' })` | Koda gre samo na nov naslov (`double_confirm_changes = false`). Dokler ni potrjena, je naslov v `user.new_email`. |
| Odjava | `signOut()` | |

Pravila gesla (tudi v `supabase/config.jsonc`): vsaj 8 znakov, vsaj ena črka in ena številka.

Ob prijavi z Googlom baza ime in priimek vzame iz `given_name` in `family_name` (ali razdeli `full_name`).

### 3.1 Profil

```typescript
const { data: { user } } = await supabase.auth.getUser();
const { data: profile } = await supabase
  .from('profiles')
  .select('id, first_name, last_name, birth_date, avatar_path')
  .eq('id', user.id)
  .maybeSingle();

await supabase.from('profiles')
  .update({ first_name, last_name, birth_date: '1998-03-04' }) // ali null
  .eq('id', user.id);
```

- Uporabnik bere in ureja samo svoj profil (RLS). Urejati sme `first_name`, `last_name`, `birth_date`, `phone`, `avatar_path` in `personalization_enabled`.
- Baza odstrani odvečne presledke v imenu in priimku (največ 100 znakov).
- `birth_date` je neobvezen. Datum v prihodnosti vrne `INVALID_BIRTH_DATE`, datum pred 1900 pa kršitev omejitve (`23514`).
- Profilna fotografija: `profileImageService.saveAvatar(image)` naloži sliko v `profile-avatars/{user_id}/...` in posodobi `avatar_path`. `saveAvatar(null)` jo odstrani.

### 3.2 Rezervacija – `create_reservation`

| Parameter | Opis |
|---|---|
| `p_offer_id` | rezervacijska ponudba |
| `p_pickup_slot_id` | izbrani termin te ponudbe |
| `p_quantity` | količina (≥ 1) |
| `p_idempotency_key` | UUID, ki ga aplikacija ustvari **enkrat ob odprtju zaslona za potrditev** |

Če se zahteva zaradi slabe povezave ponovi z istim `p_idempotency_key`, funkcija vrne že ustvarjeno rezervacijo namesto nove.

Vrne eno vrstico: `reservation_id, reservation_code, qr_token, status, quantity, unit_price, total_price, pickup_starts_at, pickup_ends_at, expires_at`.

```typescript
const idempotencyKey = useMemo(() => Crypto.randomUUID(), []); // expo-crypto

const { data, error } = await supabase.rpc('create_reservation', {
  p_offer_id: offerId,
  p_pickup_slot_id: slotId,
  p_quantity: quantity,
  p_idempotency_key: idempotencyKey,
});
const reservation = data?.[0];
// <QRCode value={reservation.qr_token} />
```

Možne napake: `OFFER_NOT_AVAILABLE`, `OFFER_NOT_RESERVABLE`, `PICKUP_SLOT_NOT_AVAILABLE`, `PICKUP_SLOT_FULL`, `INSUFFICIENT_STOCK`, `QUANTITY_LIMIT_EXCEEDED`, `INVALID_QUANTITY`.

### 3.3 QR-koda – `get_reservation_qr`

`p_reservation_id` → `reservation_code, qr_token, expires_at`

QR-koda vsebuje `qr_token` (oblika `BDQR-…`). Vsak klic ustvari **nov** žeton in razveljavi prejšnjega, zato stari posnetki zaslona ne delujejo. Funkcijo kličemo ob vsakem odprtju zaslona s QR-kodo. Pod kodo prikažemo še `reservation_code` (npr. `BD-7KQ4M2`) za ročni vnos.

### 3.4 Moje rezervacije – `get_my_reservations`

`p_status` (neobvezno): `CONFIRMED`, `COMPLETED`, `CANCELLED`, `CANCELLED_BY_PROVIDER`, `EXPIRED`.

Vrne: `reservation_id, reservation_code, status, quantity, unit_price, original_unit_price, total_price, savings, currency, offer_id, offer_title, offer_image_path, business_id, business_name, location_id, location_name, street_address, city, latitude, longitude, pickup_starts_at, pickup_ends_at, can_cancel, created_at, expires_at, cancelled_at, cancellation_reason, completed_at`.

Aktivne rezervacije so na vrhu. `savings` je ocenjen prihranek; vsota `savings` prevzetih rezervacij je kupčev skupni prihranek.

### 3.5 Preklic – `cancel_reservation`

`p_reservation_id`. Dovoljeno do začetka termina (`can_cancel = true`). Napake: `CANCELLATION_WINDOW_CLOSED`, `RESERVATION_NOT_ACTIVE`.

### 3.6 Shranjene ponudbe in priljubljena podjetja

```typescript
// Shrani / odstrani ponudbo
await supabase.from('saved_offers').insert({ user_id: user.id, offer_id });
await supabase.from('saved_offers').delete().eq('offer_id', offerId);

// Seznam shranjenih (tudi poteklih: is_available = false)
const { data } = await supabase.rpc('get_saved_offers');

// Priljubljena podjetja
await supabase.from('favorite_businesses').insert({ user_id: user.id, business_id });
await supabase.from('favorite_businesses').delete().eq('business_id', businessId);
const { data: favorites } = await supabase
  .from('favorite_businesses')
  .select('business_id, created_at, businesses(id, name, logo_path)');
```

V aplikaciji: `savedOffersRepository.getSavedOffers()` vrne seznam s podpisanimi povezavami do slik. V zavihku **Profil** so v razdelku »Shranjene ponudbe« najprej aktualne ponudbe (odpremo jih s klikom, odstranimo s srčkom), nato potekle pod »Ni več na voljo«, dokler jih uporabnik ne odstrani.

### 3.7 Interesi

```typescript
await supabase.from('user_interests').insert({ user_id: user.id, category_id });
await supabase.from('user_interests').delete().eq('category_id', categoryId);
```

### 3.8 Obvestila

Skupni sistem obvestil uporablja tabelo `notifications`
in je dostopen vsem prijavljenim uporabnikom,
ne glede na njihovo poslovno vlogo.

Mobilna aplikacija dostopa do obvestil prek repositoryja
`mobile/src/data/repositories/notificationRepository.ts`.

#### Branje obvestil

| Metoda repositoryja | Namen |
|---|---|
| `getNotifications(userId, cursor)` | Pridobivanje obvestil s paginacijo. |
| `getUnreadCount(userId)` | Pridobivanje števila neprebranih obvestil. |
| `markAsRead(notificationId)` | Označevanje posameznega obvestila. |
| `markAllAsRead()` | Označevanje vseh lastnih obvestil. |
| `subscribe(userId, onChange)` | Spremljanje sprememb prek Realtime. |

Obvestila se razvrščajo padajoče po `created_at` in `id`.
Posamezna stran vsebuje največ 25 obvestil, naslednja stran
pa se pridobi s kazalcem zadnjega prikazanega obvestila.

Neprebrana obvestila imajo vrednost `read_at = NULL`.

#### RPC funkcije

| Funkcija | Namen | Rezultat |
|---|---|---|
| `mark_notification_read(p_notification_id)` | Označi lastno obvestilo kot prebrano. | `boolean` |
| `mark_all_notifications_read()` | Označi vsa lastna neprebrana obvestila. | `integer` |

Primer uporabe:

```typescript
await supabase.rpc('mark_notification_read', {
  p_notification_id: notificationId,
});

await supabase.rpc('mark_all_notifications_read');
```

#### Sprotno obveščanje

Tabela `notifications` je vključena v publikacijo
`supabase_realtime`.

Aplikacija spremlja dogodke `INSERT` in `UPDATE`,
filtrirane po identifikatorju prijavljenega uporabnika.

Za upravljanje števca in naročnine skrbi skupni
`NotificationProvider`. Zaporedni dogodki se združujejo,
da se zmanjša število zahtev do podatkovne baze.

Ob menjavi uporabnika ali odstranitvi komponente se
obstoječa naročnina odstrani.

#### Navigacija

Obvestilo lahko vsebuje povezane identifikatorje:

- `reservation_id`: povezana rezervacija.
- `offer_id`: povezana ponudba.
- `business_id`: povezano podjetje.
- `metadata.invitation_id`: povezano poslovno povabilo.

Uporabniški vmesnik trenutno podpira neposredno odpiranje
kupčevih rezervacij in prejetih poslovnih povabil.

#### Varnost

- Dostop do obvestil zahteva prijavo.
- RLS politike omejujejo dostop na lastna obvestila.
- Obe RPC funkciji preverjata pripadnost obvestil uporabniku.
- Obvestila nastajajo v okviru zaledne poslovne logike.

## 4. Ponudnik

### 4.1 Moja podjetja – `get_my_businesses`

Brez parametrov. Vrne podjetja, v katerih je uporabnik aktiven član, z vlogo in pooblastili:

`business_id, business_name, logo_path, verification_status, rejection_reason, is_active, role, can_manage_offers, can_manage_reservations, can_confirm_pickups, can_view_statistics, can_manage_team, can_view_audit_logs, location_id, location_name`

Prazen rezultat → v profilu prikažemo »Postani ponudnik«. Pooblastila uporabimo za prikaz ustreznih zavihkov. Zaledni sistem jih vedno preveri tudi sam.

### 4.2 Registracija podjetja – `register_business`

| Parameter | Obvezno |
|---|---|
| `p_name`, `p_legal_name`, `p_registration_number`, `p_tax_number`, `p_email` | da |
| `p_location_name`, `p_street_address`, `p_city`, `p_postal_code`, `p_latitude`, `p_longitude` | da |
| `p_description`, `p_phone`, `p_website_url`, `p_location_phone` | ne |

Vrne `business_id`. Podjetje ima status `PENDING`, uporabnik postane `OWNER`. Do potrditve administratorja lahko pripravlja ponudbe, objaviti pa jih ne more. Napake: `BUSINESS_ALREADY_REGISTERED`, `INVALID_COORDINATES`, `VALIDATION_ERROR`.

V aplikaciji: zavihek **Profil** → »Moja podjetja« → »+ Dodaj podjetje« (`RegisterBusinessScreen`, `businessRegistrationRepository`). Koordinate poslovalnice izpolni gumb »Uporabi mojo trenutno lokacijo« ali pa jih uporabnik vnese ročno.

Zaslon **Prevzemi** v ponudnikovem delu uporablja `get_business_reservations(p_business_id, p_from = začetek današnjega dne)` in rezervacije razdeli na današnje in prihodnje (`providerReservationsRepository`, `groupPickups`).

### 4.2a Administracija – potrjevanje podjetij

Administrator (uporabnik v `platform_admins`, lokalno `admin@bigdeal.test`) ima v profilu vrstico **Administracija**.

| Funkcija | Namen |
|---|---|
| `is_platform_admin()` | ali je prijavljeni uporabnik admin (za prikaz vrstice) |
| `admin_get_businesses(p_status?)` | podjetja po stanju (`PENDING`, `VERIFIED`, `REJECTED`) z uradnimi podatki, prvo poslovalnico in lastnikom; čakajoča najprej |
| `admin_verify_business(p_business_id)` | potrdi podjetje; lastnik dobi obvestilo |
| `admin_reject_business(p_business_id, p_reason)` | zavrne z obveznim razlogom; lastnik dobi obvestilo |

Napake: `FORBIDDEN` (ni admin), `REASON_REQUIRED`, `BUSINESS_NOT_FOUND`.

### 4.3 Urejanje podjetja in poslovalnice (samo lastnik)

- `update_business(p_business_id, p_name, p_email, p_description?, p_phone?, p_website_url?, p_logo_path?)` – uradnih podatkov ni mogoče spreminjati. Urejanje zavrnjenega podjetja ga ponovno pošlje v preverjanje.
- `update_business_location(p_location_id, p_name, p_street_address, p_city, p_postal_code, p_latitude, p_longitude, p_phone?)`
- `set_opening_hours(p_location_id, p_hours)` – zamenja vse odpiralne čase:

```typescript
await supabase.rpc('set_opening_hours', {
  p_location_id: locationId,
  p_hours: [
    { day_of_week: 1, opens_at: '08:00', closes_at: '19:00' }, // 1 = ponedeljek
    { day_of_week: 6, opens_at: '08:00', closes_at: '13:00' },
  ],
});
```

### 4.4 Ponudbe

**Seznam lastnih ponudb** (vključno z osnutki in arhiviranimi):

```typescript
const { data } = await supabase
  .from('offers')
  .select('*, offer_inventory(*), pickup_slots(*)')
  .eq('business_location_id', locationId)
  .order('created_at', { ascending: false });
```

**`create_offer`** – ustvari osnutek (`DRAFT`) in vrne `offer_id`.

| Parameter | Opis |
|---|---|
| `p_business_location_id`, `p_category_id`, `p_type`, `p_title` | obvezno |
| `p_description`, `p_image_path`, `p_terms` | neobvezno |
| `p_original_price`, `p_discounted_price` | obvezno za objavo rezervacijske ponudbe |
| `p_discount_percentage` | izračuna se samodejno, če sta podani obe ceni |
| `p_valid_from`, `p_valid_until` | obvezno za objavo |
| `p_total_quantity`, `p_max_quantity_per_user` | samo za `RESERVABLE` |

**`update_offer`** – enaki parametri brez vrste, poslovalnice in zaloge (`p_offer_id, p_category_id, p_title, …`). Pošljemo celoten obrazec: izpuščeno polje se nastavi na prazno vrednost.

**`set_offer_status(p_offer_id, p_status)`**

| Prehod | Pogoji |
|---|---|
| `DRAFT → ACTIVE` (objava) | podjetje potrjeno, izpolnjeni opis, slika in obdobje veljavnosti; rezervacijska ponudba potrebuje cene in vsaj en prihodnji termin |
| `ACTIVE ↔ PAUSED` | začasna ustavitev ne razveljavi obstoječih rezervacij |
| `* → ARCHIVED` | dokončno |

Napake: `BUSINESS_NOT_VERIFIED`, `OFFER_INCOMPLETE` (manjkajoči podatki so v `details`), `NO_PICKUP_SLOTS`, `OFFER_EXPIRED`, `INVALID_STATUS_TRANSITION`, `OFFER_ARCHIVED`.

**Zaloga in termini**

- `set_offer_inventory(p_offer_id, p_total_quantity, p_max_quantity_per_user?, p_low_stock_threshold?)` – napaka `QUANTITY_BELOW_RESERVED`, če bi nova količina ogrozila obstoječe rezervacije.
- `add_pickup_slot(p_offer_id, p_starts_at, p_ends_at, p_max_reservations?)` → `slot_id`.
- `deactivate_pickup_slot(p_slot_id)` – obstoječe rezervacije ostanejo veljavne.

### 4.5 Rezervacije podjetja – `get_business_reservations`

`p_business_id`, neobvezno `p_status`, `p_from`, `p_to` (časovno okno termina; za »Današnji prevzemi« podamo začetek in konec dneva).

Vrne: `reservation_id, reservation_code, status, quantity, unit_price, total_price, offer_id, offer_title, location_id, customer_first_name, customer_last_name, pickup_starts_at, pickup_ends_at, created_at, cancelled_at, cancellation_reason, completed_at`.

Preklic s strani ponudnika: `provider_cancel_reservation(p_reservation_id, p_reason)` – razlog je obvezen, kupec prejme obvestilo.

### 4.6 Prevzem s QR-kodo

1. **`verify_pickup(p_code)`** – `p_code` je vsebina skenirane QR-kode (`BDQR-…`) ali ročno vnesena koda (`BD-7KQ4M2`, velikost črk ni pomembna). Vrne podrobnosti rezervacije in `can_confirm`. Skeniranje **ne** potrdi prevzema.
2. Zaposleni preveri izdelke, kupec plača pri ponudniku.
3. **`confirm_pickup(p_reservation_id)`** – status postane `COMPLETED`, zaloga se posodobi, QR-koda postane neveljavna.

```typescript
const { data, error } = await supabase.rpc('verify_pickup', { p_code: scannedValue });
const reservation = data?.[0];

if (reservation?.can_confirm) {
  // prikaži povzetek, nato:
  await supabase.rpc('confirm_pickup', { p_reservation_id: reservation.reservation_id });
} else if (reservation) {
  // reservation.status: COMPLETED / CANCELLED / EXPIRED …
}
```

Napake: `INVALID_CODE` (neveljavna koda ali rezervacija drugega podjetja), `RESERVATION_NOT_ACTIVE`, `RESERVATION_EXPIRED`.

### 4.7 Statistika – `get_business_statistics`

`p_business_id`, neobvezno `p_from`, `p_to`. Zahteva `can_view_statistics`.

Vrne: `active_offers, total_reservations, completed_reservations, cancelled_reservations, expired_reservations, reserved_items, collected_items, completed_value, customer_savings, saved_offers, followers`.

### 4.8 Ekipa

Upravljanje ekipe zahteva aktivno poslovno članstvo in
pooblastilo `can_manage_team`.

| Funkcija | Opis |
|---|---|
| `search_invitable_users(p_business_id, p_query)` | Iskanje registriranih uporabnikov, ki jih je mogoče povabiti. |
| `invite_team_member(p_business_id, p_user_id, …6 pooblastil)` | Ustvari poslovno povabilo in obvestilo za prejemnika. |
| `get_my_team_invitations()` | Vrne prejeta povabila prijavljenega uporabnika. |
| `respond_to_team_invitation(p_invitation_id, p_accept)` | Sprejem ali zavrnitev povabila. |
| `revoke_invitation(p_invitation_id)` | Preklic veljavnega čakajočega povabila. |
| `list_business_members(p_business_id)` | Pregled članov podjetja in njihovih pooblastil. |
| `update_member_permissions(p_business_id, p_user_id, …6 pooblastil)` | Spreminjanje pooblastil zaposlenega. |
| `revoke_member(p_business_id, p_user_id)` | Odvzem poslovnega dostopa ob ohranitvi zgodovine članstva. |
| `get_team_user_profiles(p_business_id, p_user_ids)` | Pridobivanje dovoljenih profilnih podatkov in poti do fotografij. |

#### Varnost

- Iskanje po imenu in priimku zahteva uporabnikovo soglasje.
- Iskanje po celotnem e-poštnem naslovu je omogočeno tudi brez tega soglasja.
- Povabila so vezana na prejemnikov uporabniški račun in potrjen e-poštni naslov.
- Povabilo velja sedem dni.
- Uporabnik lahko dodeli samo podmnožico lastnih pooblastil.
- Upravljanje člana zahteva vsa njegova trenutna pooblastila.
- Spreminjanje lastnih pooblastil in pooblastil lastnika ni dovoljeno.
- Ob sprejemu povabila se ponovno preverijo pooblastila pošiljatelja.
- Profilne fotografije se hranijo v zasebni shrambi in prikazujejo prek časovno omejenih podpisanih URL-jev.

Funkciji `invite_employee` in `accept_invitation` ostajata zaradi
združljivosti s starejšim načinom povabil. Novi uporabniški vmesnik
uporablja `invite_team_member` in `respond_to_team_invitation`.

Poslovna povabila ustvarijo zapise obvestil v podatkovni bazi.
Potisno in e-poštno obveščanje še nista implementirana.

## 5. Administrator

| Funkcija | Opis |
|---|---|
| `admin_verify_business(p_business_id)` | potrdi podjetje; lastnik prejme obvestilo |
| `admin_reject_business(p_business_id, p_reason)` | zavrne podjetje z razlogom |
| `admin_archive_offer(p_offer_id, p_reason)` | odstrani neustrezno ponudbo |

Administrator vidi vsa podjetja, tudi nepotrjena: `supabase.from('businesses').select('*').eq('verification_status', 'PENDING')`.

Administratorja dodamo ročno v tabelo `platform_admins`.

---

## 6. Poslovna pravila, ki jih izvaja zaledni sistem

- Rezervacija zaklene zalogo ponudbe, zato zadnji kos ob sočasnih zahtevah dobi samo en kupec.
- Cena se ob rezervaciji shrani in se ne spremeni ob poznejših spremembah ponudbe.
- Rezervacija poteče ob koncu izbranega termina. Potekle rezervacije se samodejno označijo kot `EXPIRED`, zaloga se sprosti, QR-koda pa razveljavi. To se izvede ob vsakem branju ali ustvarjanju rezervacij. Periodično izvajanje prek Supabase Cron je predvideno pozneje.
- Kupec lahko prekliče rezervacijo do začetka termina, ponudnik kadar koli z razlogom.
- Prevzem je mogoč od trenutka rezervacije do konca termina.
- QR-koda je enkratna in po potrditvi prevzema neveljavna.
- Vsa pomembna poslovna dejanja se zapišejo v `audit_logs`.

## 7. Preslikava zaslonov na API

| Zaslon ([UX](06-ux-navigacija.md)) | API |
|---|---|
| Domov (seznam, iskanje, filtri) | `categories`, `search_offers` |
| Zemljevid | `get_map_locations`, `search_offers` |
| Podrobnosti ponudbe | `from('offers').select(...)` |
| Rezervacija → QR-koda | `create_reservation` |
| Moje rezervacije | `get_my_reservations`, `get_reservation_qr`, `cancel_reservation` |
| Profil in priljubljeni | `profiles`, `favorite_businesses`, `get_saved_offers` |
| Center obvestil | `notifications`, `mark_notification_read`, `mark_all_notifications_read`, Supabase Realtime |
| Postani ponudnik | `register_business` |
| Ponudnik – Pregled | `get_my_businesses`, `get_business_statistics` |
| Ponudnik – Ponudbe | `from('offers')`, `create_offer`, `update_offer`, `set_offer_status`, `set_offer_inventory`, `add_pickup_slot` |
| Ponudnik – Prevzemi | `get_business_reservations`, `verify_pickup`, `confirm_pickup`, `provider_cancel_reservation` |
| Ponudnik – Podjetje | `update_business`, `update_business_location`, `set_opening_hours`, ekipa |
| Kako do tja? | `get_offer_route_destination`, Edge Function `get-route` |

## 8. Kode napak

| Koda | Predlagano sporočilo |
|---|---|
| `NOT_AUTHENTICATED` | Za to dejanje se prijavite. |
| `INVALID_BIRTH_DATE` | Datum rojstva ne more biti v prihodnosti. |
| `FORBIDDEN` | Za to dejanje nimate pooblastila. |
| `VALIDATION_ERROR` | Preverite vnesene podatke. |
| `INVALID_COORDINATES` | Lokacija ni veljavna. |
| `INVALID_EMAIL` | E-poštni naslov ni veljaven. |
| `BUSINESS_NOT_FOUND` / `LOCATION_NOT_FOUND` / `OFFER_NOT_FOUND` / `CATEGORY_NOT_FOUND` | Podatek ne obstaja. |
| `BUSINESS_ALREADY_REGISTERED` | Podjetje s to matično ali davčno številko je že registrirano. |
| `BUSINESS_NOT_VERIFIED` | Podjetje še ni potrjeno, zato ponudbe ni mogoče objaviti. |
| `INVALID_OPENING_HOURS` | Odpiralni čas ni veljaven. |
| `OFFER_INCOMPLETE` | Za objavo izpolnite opis, fotografijo, ceno in obdobje veljavnosti. |
| `NO_PICKUP_SLOTS` | Dodajte vsaj en termin prevzema. |
| `OFFER_EXPIRED` | Obdobje veljavnosti ponudbe je poteklo. |
| `OFFER_ARCHIVED` | Arhivirane ponudbe ni mogoče urejati. |
| `INVALID_STATUS_TRANSITION` | Te spremembe stanja ni mogoče izvesti. |
| `OFFER_NOT_RESERVABLE` | Ponudbe ni mogoče rezervirati. |
| `QUANTITY_BELOW_RESERVED` | Količina ne sme biti manjša od že rezervirane (`details`). |
| `INVALID_PICKUP_SLOT` / `PICKUP_SLOT_EXISTS` / `PICKUP_SLOT_NOT_FOUND` | Termin ni veljaven. |
| `OFFER_NOT_AVAILABLE` | Ponudba ni več na voljo. |
| `PICKUP_SLOT_NOT_AVAILABLE` | Izbrani termin ni več na voljo. |
| `PICKUP_SLOT_FULL` | Termin je zaseden. Izberite drug termin. |
| `INSUFFICIENT_STOCK` | Na voljo je samo še `details` kosov. |
| `QUANTITY_LIMIT_EXCEEDED` | Rezervirate lahko največ še `details` kosov. |
| `INVALID_QUANTITY` | Količina ni veljavna. |
| `RESERVATION_NOT_FOUND` | Rezervacija ne obstaja. |
| `RESERVATION_NOT_ACTIVE` | Rezervacija ni več aktivna (`details` = status). |
| `RESERVATION_EXPIRED` | Rezervacija je potekla. |
| `CANCELLATION_WINDOW_CLOSED` | Rezervacije po začetku termina ni več mogoče preklicati. |
| `REASON_REQUIRED` | Navedite razlog. |
| `INVALID_CODE` | Koda ni veljavna ali ne pripada temu podjetju. |
| `QR_CODE_EXPIRED` | QR-koda ni več veljavna. Kupec naj odpre rezervacijo znova. |
| `INVITATION_NOT_FOUND` / `INVITATION_NOT_PENDING` | Povabilo ne obstaja ali ni več veljavno. |
| `INVITATION_EXPIRED` | Povabilo je poteklo. |
| `INVITATION_EMAIL_MISMATCH` | Povabilo je namenjeno drugemu e-poštnemu naslovu. |
| `ALREADY_MEMBER` | Uporabnik je že član podjetja. |
| `MEMBER_NOT_FOUND` | Član ne obstaja. |
| `CANNOT_MODIFY_OWNER` | Lastnikovih pooblastil ni mogoče spreminjati. |
| `PERMISSION_ESCALATION` | Ne morete dodeliti pooblastila, ki ga sami nimate. |
| `CANNOT_MODIFY_SELF` | Uporabnik ne more spreminjati lastnih poslovnih pooblastil ali si odvzeti poslovnega dostopa. |

## 9. Migracije

| Migracija | Vsebina |
|---|---|
| `20261213120000_create_access_helpers_and_public_read_access.sql` | Pomožne funkcije, javni dostop (RLS), `search_offers`, `get_map_locations` |
| `20261213120100_create_business_and_team_functions.sql` | Podjetja, poslovalnice, odpiralni časi, ekipa, administracija |
| `20261213120200_create_offer_reservation_and_pickup_functions.sql` | Ponudbe, zaloga, termini, rezervacije, prevzemi, statistika, shranjene ponudbe, Storage |
| `20261227201016_get_offer_route_destination.sql` | Pridobivanje koordinat poslovalnice javno dostopne ponudbe |
| `20261229120000_add_profile_birth_date_and_auth_metadata.sql` | Datum rojstva, preverjanje profila, ime in priimek ob prijavi z Googlom |
| `20270101220000_create_admin_business_review.sql` | Seznam podjetij za administracijo (`admin_get_businesses`) |
| `20270101153747_enable_in_app_notifications.sql` | Označevanje prebranih obvestil prek RPC funkcij in vključitev obvestil v Supabase Realtime |
## 10. Povezana dokumentacija

- [Arhitektura sistema](03-arhitektura.md)
- [Podatkovni model](04-podatkovni-model.md)
- [UX potek in navigacija](06-ux-navigacija.md)
- [Načrt razvoja](07-nacrt-razvoja.md)
- [Vzpostavitev razvojnega okolja](09-vzpostavitev-razvojnega-okolja.md)