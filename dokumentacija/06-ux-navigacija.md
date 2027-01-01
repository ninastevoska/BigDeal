# BigDeal – UX potek in navigacija

## 1. Namen

Dokument določa predviden uporabniški potek in navigacijo mobilne aplikacije BigDeal. Cilj je omogočiti preprosto odkrivanje lokalnih ponudb ter ločiti kupčeve funkcionalnosti od upravljanja ponudb in rezervacij na strani ponudnika.

**Osnovno načelo:** en uporabniški račun omogoča uporabo aplikacije kot kupec in, ob ustvarjenem profilu podjetja, kot ponudnik. Preklop načina ne pomeni odjave ali ustvarjanja novega računa.

> Dokument opisuje **dogovorjeno ciljno UX zasnovo**. Posamezni zasloni in poti bodo implementirani postopoma.

### 1.1 Trenutno stanje implementacije

Naslednji opis predstavlja trenutno implementirane
uporabniške poteke. Preostala poglavja dokumenta
opisujejo ciljno zasnovo aplikacije in vključujejo
tudi načrtovane funkcionalnosti.

#### Kupčev način

Aplikacija se privzeto odpre na zaslonu kategorij.
Uporabnik lahko brez prijave pregleduje kategorije,
išče ponudbe, uporablja filtre in odpira podrobnosti
promocijskih ter rezervacijskih ponudb.

Kupčeva spodnja navigacija vsebuje štiri zavihke:

- Domov.
- Zemljevid.
- Rezervacije.
- Profil.

Vsi štirje kupčevi zavihki so implementirani.
Zavihka Rezervacije in Profil zahtevata prijavo uporabnika.

#### Rezervacijski postopek

Uporabnik izbere rezervacijsko ponudbo in začne
postopek rezerviranja.

Postopek vključuje:

1. Prijavo uporabnika, če še ni prijavljen.
2. Izbiro količine izdelkov.
3. Izbiro termina prevzema.
4. Pregled lokacije prevzema.
5. Pregled povzetka in skupne cene.
6. Potrditev rezervacije.
7. Prikaz potrjene rezervacije s QR-kodo.

Po uspešni rezervaciji se ob vrnitvi na seznam ponudb
osveži prikaz razpoložljive zaloge.

Plačilo poteka neposredno pri ponudniku ob osebnem prevzemu.

#### Interaktivni zemljevid

Zemljevid omogoča pregled poslovalnic z aktivnimi
promocijskimi in rezervacijskimi ponudbami.

Uporabnik lahko:

- Uporabi svojo trenutno lokacijo.
- Ročno izbere mesto oziroma območje iskanja.
- Določi iskalni radij.
- Išče ponudbe in ponudnike.
- Filtrira po kategoriji in vrsti ponudbe.
- Preklaplja med zemljevidom in seznamom.
- Ponovno izvede iskanje po premiku zemljevida.

Poslovalnice so označene z barvnimi oznakami:

- Zelena: rezervacijske ponudbe.
- Oranžna: promocijske ponudbe.
- Vijolična: obe vrsti ponudb.

Oznake se razlikujejo tudi po ikonah, njihov pomen
pa je pojasnjen v legendi.

Ob izbiri poslovalnice se prikaže drsni panel
s podatki poslovalnice in njenimi ponudbami.
Uporabnik lahko odpre podrobnosti posamezne ponudbe
in pri rezervacijskih ponudbah začne rezerviranje.

#### Pot do poslovalnice

Uporabnik lahko iz podrobnosti ponudbe ali zemljevida z izbiro »Kako do tja?« odpre namenski zaslon s predogledom poti.

- Pridobivanje trenutne lokacije z dovoljenjem uporabnika.
- Izbira načina potovanja: peš ali z avtom.
- Prikaz poti, ciljne lokacije, razdalje in predvidenega časa potovanja.
- Barva poti ustreza vrsti ponudbe oziroma poslovalnice.
- Z gumbom »Začni navigacijo« uporabnik nadaljuje navigacijo v Google Maps.

BigDeal omogoča predogled poti, navigacijo v realnem času pa prepusti zunanji aplikaciji. Funkcionalnost je dostopna tudi brez prijave.

#### Ponudnikov način

Prijava je skupna za vso aplikacijo. V glavi kupčevega
vmesnika gost vidi gumb »Prijavi se«, prijavljen uporabnik
pa svoje začetnice. Oboje odpre zavihek Profil.

Vsak račun je najprej kupec. Ponudnik postane, ko v profilu
pod »Moja podjetja« registrira podjetje (»+ Dodaj podjetje«)
ali sprejme povabilo v ekipo. Pod »Moja podjetja« so vsa
podjetja uporabnika z vlogo (Lastnik ali Zaposleni); klik
odpre ponudnikov način za izbrano podjetje.

Profil je meni z vrsticami: Osebni podatki, Shranjene
ponudbe, Moje rezervacije, Nastavitve računa (e-pošta,
geslo, zasebnost), Obvestila in Poslovna povabila, nato
Moja podjetja in Odjava.

Izbrano podjetje si aplikacija zapomni (po uporabniku), zato
ob naslednjem vstopu takoj odpre njegov začetni zaslon. Podjetje
uporabnik spremeni z »Zamenjaj podjetje«. Na izbiri podjetja je
tudi gumb »Ustvari novo podjetje«. Po ustvarjanju podjetja se
odpre izbira podjetja.

Ob registraciji lahko uporabnik izbere »Želim postati ponudnik«.
Po potrditvi računa se mu odpre ustvarjanje podjetja; korak lahko
preskoči in podjetje doda pozneje v profilu. Ponudnik postane šele,
ko podjetje ustvari.

Poslovni začetni zaslon prikazuje:

- Podatke o izbranem podjetju.
- Uporabnikovo poslovno vlogo.
- Možnost zamenjave podjetja.
- Hitra poslovna dejanja.
- Bližnjice do funkcionalnosti glede na pooblastila.
- Število današnjih prevzemov, kadar je na voljo.
- Možnost vrnitve v kupčev način in odjave.

Implementiran je namenski zaslon za preverjanje in
potrditev prevzema rezervacije, ki je dostopen uporabnikom
z ustreznimi pooblastili v izbranem podjetju.

Preostali namenski poslovni zasloni se bodo implementirali
v nadaljnjih fazah.

#### Vizualna identiteta

Aplikacija uporablja enoten sistem oblikovanja,
ki temelji na centralno določenih barvah, tipografiji,
razmikih in zaobljenosti elementov.

Osnovna barvna identiteta temelji na olivno zeleni
barvi in toplih nevtralnih površinah.

Vsaka kategorija ima svojo pastelno barvo in pripadajočo
ikono, kar omogoča hitrejše vizualno prepoznavanje.

Uporabniški vmesnik uporablja ikone Lucide prek skupne
komponente AppIcon. Barve dopolnjujejo besedilne oznake
in ikone ter niso edini način posredovanja informacij.

#### Trenutna organizacija navigacije

```text
mobile/src/app/
├── _layout.tsx
├── (tabs)/
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── map.tsx
│   ├── reservations.tsx
│   └── profile.tsx
└── provider.tsx
```

Podrobnosti ponudb in rezervacijski zasloni se odpirajo
znotraj pripadajočih funkcionalnosti.

## 2. Prvi zagon in prijava

1. Aplikacija se odpre v **kupčevem načinu**; zaslon za izbiro vloge ob prvem zagonu ni predviden.
2. Gost lahko pregleduje, išče in filtrira ponudbe ter odpira njihove podrobnosti.
3. Za rezervacijo in dostop do osebnih funkcionalnosti je potrebna prijava oziroma registracija.
4. Če gost začne rezervacijo, ga aplikacija usmeri na prijavo in ga po uspešni prijavi vrne k izbrani ponudbi.
5. Po odjavi je znova na voljo kupčev način za goste.

## 3. Kupčev način

Spodnja navigacija vsebuje štiri zavihke:

- **Domov:** aktualne ponudbe, iskalnik, kategorije in filtri (lokacija, vrsta ponudbe, cena, popust).
- **Zemljevid:** prikaz ponudnikov oziroma ponudb glede na lokacijo; če dostop do lokacije ni dovoljen, je na voljo ročna izbira območja.
- **Rezervacije:** aktivne in pretekle rezervacije, statusi, QR-kode in ocenjeni prihranki. Za dostop je potrebna prijava.
- **Profil:** uporabniški podatki, priljubljeni ponudniki, obvestila, nastavitve in vstop v ponudnikov način.

### 3.1 Pregled ponudbe

**Domov / Zemljevid → Podrobnosti ponudbe**

Rezervacijske ponudbe in akcije se razlikujejo po barvnih
poudarkih, prikazanih informacijah in glavnih uporabniških
dejanjih.

Pri prikazu vseh ponudb so rezervacijske ponudbe razporejene
v vodoravnem seznamu, akcije pa v navpičnem seznamu.
Ob izbiri posamezne vrste se ponudbe prikažejo v prilagodljivi
mreži kartic.

Kartice prikazujejo naslovno fotografijo, naziv ponudbe,
ponudnika ter podatke, značilne za posamezno vrsto ponudbe.

Podrobnosti vključujejo galerijo fotografij, opis, podatke
ponudnika, lokacijo in razširljive pogoje, kadar so določeni.

- **Akcija (`PROMOTION`):** oranžni poudarki, prikaz popusta
  in veljavnosti ter gumb Kako do tja?. Rezervacija ni potrebna.
- **Rezervacijska ponudba (`RESERVABLE`):** zeleni poudarki,
  prikaz cene, prihranka, zaloge in najbližjega termina prevzema.
  Glavno dejanje je Rezerviraj, dodatno pa je na voljo možnost
  prikaza poti do lokacije prevzema.

Glavna uporabniška dejanja so umeščena neposredno za ključnimi
informacijami o ponudbi. Tehnične podrobnosti napak niso
prikazane uporabniku.

Opisana razporeditev je implementirana. Gumb Kako do tja?
trenutno odpre zunanjo navigacijo.

### 3.2 Rezervacija izdelka

**Podrobnosti → Izbira količine in termina → Povzetek → Potrditev → QR-koda → Moje rezervacije**

Ob potrditvi sistem preveri veljavnost ponudbe, termin in razpoložljivo količino. Ob uspehu shrani rezervacijo, zmanjša zalogo in kupcu prikaže QR-kodo, termin ter lokacijo prevzema. V primeru napake prikaže razumljivo sporočilo in ne potrdi neuspešne rezervacije.

Plačilo poteka neposredno pri ponudniku. Aplikacija ne omogoča spletnega plačila ali dostave.

### 3.3 Pregled in upravljanje lastnih rezervacij

Zavihek Rezervacije omogoča prijavljenemu uporabniku
pregled in upravljanje njegovih rezervacij.

Rezervacije so razdeljene na:

- **Aktivne:** rezervacije, ki čakajo na prevzem,
  razvrščene po najbližjem terminu prevzema.
- **Pretekle:** prevzete, preklicane in potekle rezervacije,
  razvrščene od najnovejšega termina proti starejšim.

Aktivne rezervacije prikazujejo podatke o ponudbi,
količino, skupno ceno in termin prevzema.

Podrobnosti aktivne rezervacije omogočajo:

- Prikaz QR-kode in ročne prevzemne kode.
- Pregled lokacije prevzema in predogled poti do poslovalnice.
- Preklic rezervacije pred začetkom termina prevzema.

Pred preklicem mora uporabnik potrditi svojo odločitev.
Zaledni sistem preveri dovoljenost preklica in sprosti
rezervirano zalogo. Preklicana rezervacija se premakne
med pretekle rezervacije.

Pretekle rezervacije ne omogočajo prikaza QR-kode
ali ponovnega preklica. Uporabnik lahko odpre njihove
podrobnosti in pripadajočo ponudbo, če je še dostopna.

Po uspešni rezervaciji lahko uporabnik neposredno odpre
zavihek Rezervacije.

### 3.4 Center obvestil

**Profil → Obvestila → Podrobnosti povezane vsebine**

Vsi prijavljeni uporabniki imajo dostop do skupnega centra
obvestil prek osebnega profila.

Center obvestil omogoča:

- Kronološki pregled obvestil od najnovejšega do najstarejšega.
- Vizualno razlikovanje prebranih in neprebranih obvestil.
- Označevanje posameznega obvestila kot prebranega.
- Označevanje vseh obvestil kot prebranih.
- Ročno osveževanje in postopno nalaganje starejših obvestil.

Število neprebranih obvestil je prikazano v osebnem profilu
in ob ikoni zavihka Profil v spodnji navigaciji.
Če uporabnik nima neprebranih obvestil, števec ni prikazan.

Ob kliku na obvestilo se obvestilo označi kot prebrano.
Pri poslovnih povabilih in kupčevih rezervacijah se odpre
ustrezen zaslon s podrobnostmi. Za druge vrste obvestil
se prikažejo podrobnosti samega obvestila.

Nova obvestila in spremembe njihovega stanja se prek
Supabase Realtime prikažejo brez ročnega osveževanja.

Potisna obvestila in neposreden dostop do centra obvestil
iz ponudnikovega načina še niso implementirani.

## 4. Prehod v ponudnikov način

Možnost je dostopna v **Profilu** kupčevega načina, ne v glavnem seznamu ponudb.

- **Uporabnik še nima podjetja:** vidi možnost **»Postani ponudnik«**. Sledi kratka predstavitev, obrazec za ustvarjanje profila podjetja in ob uspešnem zaključku prehod na ponudnikov pregled.
- **Uporabnik že upravlja podjetje:** vidi možnost **»Preklopi na ponudnika«**, ki odpre ponudnikov način brez ponovne prijave.
- **Uporabnik upravlja več podjetij:** v ponudnikovem načinu izbere aktivno podjetje. Prikazane ponudbe in rezervacije se nanašajo samo nanj.

V ponudnikovem načinu je vedno dostopna možnost **»Preklopi na kupca«**. Ob vrnitvi se prikaže kupčev domači zaslon.

## 5. Ponudnikov način

Ponudnik ima svojo spodnjo navigacijo s štirimi zavihki:

- **Pregled:** izbrano podjetje, ključni podatki o ponudbah, rezervacijah in prevzemih ter hitri dostop do objave ponudbe.
- **Ponudbe:** seznam lastnih ponudb, njihove podrobnosti, urejanje in ustvarjanje novih ponudb.
- **Prevzemi:** prejete rezervacije, statusi in skeniranje QR-kode za potrditev prevzema.
- **Podjetje:** podatki podjetja, urejanje profila, izbira podjetja in preklop v kupčev način.

### 5.1 Objava ponudbe

**Ponudbe → Nova ponudba → Izbira vrste → Obrazec → Predogled → Objava**

- Pri **promocijski ponudbi** ponudnik vnese opis, kategorijo, fotografijo, ceno oziroma popust ter obdobje veljavnosti. Količine in termini prevzema se ne prikazujejo.
- Pri **rezervacijski ponudbi** dodatno vnese razpoložljivo količino in termine prevzema.

Pred objavo aplikacija preveri obvezne podatke in prikaže morebitne napake.

### 5.2 Potrditev prevzema

**Poslovni začetni zaslon → Skeniraj QR-kodo → Preverjanje rezervacije → Potrditev prevzema**

Uporabnik z ustreznimi pooblastili lahko preveri rezervacijo
na dva načina:

- S skeniranjem QR-kode kupca s kamero.
- Z ročnim vnosom prevzemne kode.

Sistem preveri obstoj rezervacije, njen status, veljavnost
kode in pripadnost izbranemu podjetju.

Ob uspešnem preverjanju se prikažejo podatki o ponudbi,
kupcu, količini, terminu prevzema in znesku za plačilo.

Skeniranje kode ne pomeni samodejne potrditve prevzema.
Ponudnik prevzem potrdi šele po plačilu in izročitvi izdelkov
kupcu.

Že prevzetih, preklicanih in poteklih rezervacij ni mogoče
ponovno potrditi.

Po uspešni potrditvi se status rezervacije spremeni v
COMPLETED, kupec pa rezervacijo vidi med preteklimi
rezervacijami z oznako »Prevzeta«.

Ponudnik lahko nato nadaljuje z naslednjim prevzemom.
### Upravljanje poslovne ekipe

Uporabnik s pooblastilom za upravljanje ekipe lahko prek
ponudnikovega začetnega zaslona dostopa do funkcionalnosti
Upravljaj ekipo.

Zaslon vsebuje dva zavihka:

- Člani: aktivni in nekdanji člani podjetja, poslovne vloge,
  profilne fotografije ter dodeljena pooblastila.
- Povabila: čakajoča in pretekla poslovna povabila z možnostjo
  preklica veljavnih povabil.

#### Povabljanje zaposlenega

1. Upravljavec izbere možnost Povabi zaposlenega.
2. Poišče registriranega uporabnika po celotnem e-poštnem
   naslovu ali imenu in priimku, če je uporabnik dovolil iskanje.
3. Izbere uporabnika in določi poslovna pooblastila.
4. Pošlje poslovno povabilo z veljavnostjo sedem dni.

Prejemnik v osebnem profilu odpre razdelek Poslovna povabila,
pregleda podjetje in predlagana pooblastila ter povabilo sprejme
ali zavrne.

Po sprejemu povabila pridobi dostop do podjetja brez ustvarjanja
dodatnega uporabniškega računa.

#### Upravljanje pooblastil in zasebnost

Zaposleni lahko dodeljuje samo pooblastila, ki jih ima sam,
ter upravlja člane, katerih pooblastila so podmnožica njegovih.

Spreminjanje lastnih pooblastil in pooblastil lastnikov ni dovoljeno.

Profilne fotografije ostanejo v zasebni shrambi. Dostop je omejen
glede na aktivno članstvo, veljavna povabila in uporabnikovo
nastavitev zasebnosti.

Prejeta poslovna povabila so vključena v skupni center
obvestil in omogočajo neposreden dostop do podrobnosti
posameznega povabila.

## 6. Pravila uporabniškega vmesnika

1. **Kupčev način je privzet** tudi za uporabnika, ki upravlja podjetje.
2. **Navigacija je ločena:** kupec ne vidi ponudnikovih zavihkov, ponudnik pa v svojem načinu ne vidi kupčevih zavihkov.
3. **Prijavo zahtevamo ob dejanju**, ki potrebuje uporabniški račun, ne ob prvem ogledu ponudb.
4. **Dostop je nadzorovan:** prikrivanje gumba ni nadomestilo za preverjanje pravic. Ponudnikove poti in dejanja mora sistem preverjati tudi na zalednem sistemu.
5. **Ohranjamo uporabnikov kontekst:** po prijavi se vrne k začetemu postopku, kjer je to mogoče.
6. **Prazna stanja in napake so jasne:** če ni ponudb, rezervacij ali povezave, prikažemo ustrezno razlago in naslednji korak.
7. **Zasloni uporabljajo slovenska besedila**, dosledno poimenovanje dejanj in enotne oblikovne komponente.

## 7. Predvidena organizacija navigacije (Expo Router)

Naslednja struktura predstavlja **predlog poti**, ne nujno trenutnega stanja repozitorija. Datoteke v `src/app/` povezujejo poti z zasloni, implementiranimi v `src/features/`.

```text
mobile/src/app/
├── _layout.tsx
├── index.tsx
├── (buyer)/
│   ├── _layout.tsx
│   ├── home.tsx
│   ├── map.tsx
│   ├── reservations.tsx
│   └── profile.tsx
├── (provider)/
│   ├── _layout.tsx
│   ├── dashboard.tsx
│   ├── offers.tsx
│   ├── pickups.tsx
│   └── business.tsx
├── offer/
│   └── [id].tsx
├── reservation/
│   ├── create.tsx
│   └── [id].tsx
└── auth/
    ├── login.tsx
    └── register.tsx
```

Ob implementaciji je treba določiti tudi poti za ustvarjanje profila podjetja, objavo ponudbe in izbiro aktivnega podjetja. Dostop do zaščitenih zaslonov je odvisen od prijave in pravic uporabnika.

## 8. Povezana dokumentacija

- [Opis projekta in diagram primerov uporabe](01-opis-projekta.md)
- [Ključni uporabniški scenariji](02-uporabniski-scenariji.md)
- [Arhitektura sistema](03-arhitektura.md)
- [Podatkovni model](04-podatkovni-model.md)
- [Pravila razvoja](05-pravila-razvoja.md)

### Prevzemi

Gumb »Prevzemi« na ponudnikovem začetnem zaslonu odpre pregled
prevzemov in rezervacij:

- **Danes** (zgoraj): zavihki »Čaka«, »Prevzeto« in »Ostalo«
  (preklicane in neprevzete rezervacije).
- **Prihodnji prevzemi** (spodaj, ločen razdelek): rezervacije po
  dnevih (»Jutri«, »Petek, 8. 1.« …), preklicane samo preštete.
- Gumb »Skeniraj QR-kodo« za člane s pravico do potrjevanja prevzemov.

Akcijske ponudbe nimajo rezervacij, zato se v pregledu ne pojavijo.
