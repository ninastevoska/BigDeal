# BigDeal – Načrt razvoja

## 1. Namen dokumenta

Dokument opredeljuje predvideni obseg razvoja aplikacije BigDeal, funkcionalnosti začetne različice ter možnosti nadaljnjega razvoja sistema.

Cilj je zagotoviti postopno in učinkovito implementacijo aplikacije, pri čemer imajo prednost ključne funkcionalnosti, ki omogočajo samostojno in uporabno delovanje sistema.

Funkcionalnosti so glede na prioriteto razdeljene v tri skupine:

- **Začetna različica:** ključne funkcionalnosti, potrebne za delovanje aplikacije.
- **Dodatne funkcionalnosti:** izboljšave, ki jih bomo implementirali glede na razpoložljiv čas in napredek razvoja.
- **Prihodnje nadgradnje:** funkcionalnosti, predvidene za dolgoročni razvoj aplikacije.

Dokument predstavlja načrt razvoja in se lahko dopolnjuje glede na ugotovitve in potrebe razvojne ekipe.

## 2. Vizija aplikacije

BigDeal je mobilna aplikacija za odkrivanje lokalnih ugodnosti, ki povezuje kupce s ponudniki fizičnih izdelkov.

Kupcem omogoča pregled aktualnih promocijskih ponudb in rezervacijo izdelkov po znižanih cenah, ponudnikom pa objavljanje ponudb, upravljanje rezervacij in potrjevanje prevzemov.

Poseben poudarek je na:

- Enostavnem odkrivanju lokalnih ugodnosti.
- Iskanju ponudb glede na kategorijo in lokacijo.
- Prikazu ponudnikov na zemljevidu.
- Rezerviranju izdelkov za osebni prevzem.
- Učinkovitem upravljanju ponudb in rezervacij.
- Varni in uporabniku prijazni izvedbi poslovnih procesov.

Aplikacija bo zasnovana modularno, tako da bo omogočala postopno dodajanje novih funkcionalnosti brez večjih sprememb osnovne arhitekture.

## 3. Začetna različica aplikacije

Začetna različica predstavlja funkcionalno jedro sistema BigDeal (Minimum Viable Product – MVP).

Namen začetne različice je omogočiti celoten proces od objave ponudbe do odkrivanja ugodnosti, rezervacije izdelka in potrditve njegovega prevzema.

### 3.1 Uporabniški računi

Začetna različica bo omogočala:

- Registracijo z e-poštnim naslovom in geslom.
- Potrditev e-poštnega naslova.
- Prijavo in odjavo.
- Ponastavitev pozabljenega gesla.
- Pregled in urejanje osnovnega uporabniškega profila.
- Pregled javno dostopnih ponudb brez registracije.
- Oddajo zahteve za izbris uporabniškega računa.

Vsak uporabnik ima en osebni račun, ki ga lahko uporablja za nakupovanje in dostop do poslovnih funkcionalnosti.

Dostop do poslovnih funkcionalnosti je odvisen od članstva v podjetju in dodeljenih pooblastil.

### 3.2 Odkrivanje ponudb

Uporabnik ob začetku nakupovanja izbere kategorijo izdelkov, ki ga trenutno zanima.

Aplikacija bo omogočala:

- Pregled kategorij izdelkov.
- Pregled aktualnih ponudb iz izbrane kategorije.
- Ločen prikaz promocijskih in rezervacijskih ponudb.
- Iskanje in osnovno filtriranje ponudb.
- Pregled podrobnosti posamezne ponudbe.
- Pregled podatkov o ponudniku.
- Prikaz razpoložljivosti rezervacijskih ponudb.

Začetni nabor kategorij bo vključeval:

- Hrana in pijača.
- Živila.
- Moda in obutev.
- Elektronika.
- Lepota in nega.
- Šport in prosti čas.
- Dom in vrt.
- Drugo.

Kategorije bodo shranjene v podatkovni bazi, kar omogoča njihovo poznejše dopolnjevanje.

### 3.3 Lokacija in zemljevid

Lokacijske funkcionalnosti predstavljajo pomemben del aplikacije BigDeal.

Začetna različica bo omogočala:

- Pridobivanje trenutne lokacije uporabnika.
- Ročno izbiro lokacije.
- Iskanje ponudb v izbranem geografskem območju.
- Prikaz ponudnikov na zemljevidu.
- Pregled ponudb posamezne poslovalnice.
- Prikaz približne oddaljenosti ponudnika.
- Preklapljanje med seznamom ponudb in zemljevidom.
- Odpiranje navigacije do izbranega ponudnika v zunanji navigacijski aplikaciji.

Pri preklapljanju med seznamom in zemljevidom se ohranijo izbrana kategorija in uporabljeni filtri.

Uporabnik lahko aplikacijo uporablja tudi brez dovoljenja za samodejno pridobivanje lokacije.

Aplikacija ne spremlja lokacije uporabnika v ozadju in ne shranjuje zgodovine njegovega gibanja.

### 3.4 Podjetja in poslovalnice

Registrirani uporabnik lahko registrira podjetje in pridobi dostop do poslovnih funkcionalnosti.

Začetna različica bo omogočala:

- Registracijo podjetja.
- Vnos osnovnih in uradnih podatkov podjetja.
- Vnos lokacije poslovalnice.
- Urejanje podatkov podjetja in poslovalnice.
- Določanje osnovnih odpiralnih časov.
- Ročno preverjanje in potrjevanje podjetja.

Podjetje mora biti potrjeno, preden lahko začne javno objavljati ponudbe.

Za zmanjšanje kompleksnosti začetna različica predvideva upravljanje ene poslovalnice na podjetje.

Podatkovni model bo podjetje in poslovalnico obravnaval ločeno, kar omogoča poznejšo podporo več poslovalnicam.

### 3.5 Zaposleni in poslovna pooblastila

Začetna različica predvideva dve osnovni poslovni vlogi:

- **Lastnik (OWNER):** upravlja podjetje, ponudbe, rezervacije in zaposlene.
- **Zaposleni (EMPLOYEE):** izvaja poslovne funkcionalnosti glede na dodeljeni dostop.

Lastnik bo lahko:

- Povabil zaposlenega prek e-poštnega naslova.
- Dodelil osnovna poslovna pooblastila.
- Pregledal člane podjetja.
- Odvzel zaposlenemu poslovni dostop.

Osnovna pooblastila bodo pokrivala upravljanje ponudb ter preverjanje in potrjevanje prevzemov.

Naprednejše upravljanje poslovnih vlog in individualnih pooblastil je predvideno za nadaljnji razvoj.

### 3.6 Upravljanje ponudb

Ponudniki bodo lahko ustvarjali in upravljali dve vrsti ponudb.

#### Promocijske ponudbe

Promocijske ponudbe predstavljajo aktualne akcije, popuste in druge ugodnosti.

Kupec lahko pregleda podrobnosti in pogoje ponudbe, nakup pa opravi neposredno pri ponudniku.

Rezervacija izdelkov prek aplikacije ni mogoča.

#### Rezervacijske ponudbe

Rezervacijske ponudbe omogočajo rezerviranje omejene količine izdelkov po znižanih cenah.

Ponudnik določi razpoložljivo količino izdelkov in termine, v katerih jih lahko kupci prevzamejo.

#### Upravljanje ponudb

Ponudnik bo lahko:

- Ustvaril novo ponudbo.
- Izbral vrsto in kategorijo ponudbe.
- Vnesel naziv, opis in pogoje koriščenja.
- Določil ceno oziroma popust.
- Dodal fotografijo.
- Določil obdobje veljavnosti.
- Uredil obstoječo ponudbo.
- Začasno ustavil ali deaktiviral ponudbo.
- Upravljal zalogo rezervacijskih ponudb.
- Določil termine prevzema.

Začetna različica predvideva eno fotografijo na ponudbo.

Potrjena podjetja lahko samostojno objavljajo ponudbe brez predhodnega preverjanja vsake posamezne objave.

### 3.7 Rezervacije izdelkov

Registrirani uporabnik bo lahko rezerviral izdelke iz rezervacijskih ponudb.

Postopek rezervacije vključuje:

1. Izbiro rezervacijske ponudbe.
2. Določitev količine izdelkov.
3. Izbiro termina prevzema.
4. Pregled in potrditev rezervacije.
5. Preverjanje razpoložljivosti na zalednem sistemu.
6. Ustvarjanje rezervacije in pripadajoče QR-kode.

Rezervacija se samodejno potrdi, če so izpolnjeni vsi zahtevani pogoji.

Uporabnik bo lahko pregledoval aktivne in pretekle rezervacije ter preklical rezervacijo pred začetkom termina prevzema.

Ponudnik bo lahko pregledoval prejete rezervacije in v izjemnih primerih preklical rezervacijo z navedbo razloga.

Pri rezervaciji se shrani dogovorjena cena izdelkov, tako da poznejše spremembe ponudbe ne vplivajo na že potrjene rezervacije.

Sistem mora preprečevati rezerviranje količine izdelkov, ki presega razpoložljivo zalogo.

### 3.8 Prevzem rezerviranih izdelkov

Po uspešni rezervaciji uporabnik prejme enolično QR-kodo.

Postopek prevzema vključuje:

1. Kupec obišče poslovalnico v izbranem terminu.
2. Kupec zaposlenemu pokaže QR-kodo.
3. Zaposleni skenira QR-kodo.
4. Sistem preveri veljavnost rezervacije.
5. Zaposleni pregleda rezervirane izdelke in dogovorjeno ceno.
6. Kupec opravi plačilo neposredno pri ponudniku.
7. Zaposleni potrdi prevzem izdelkov.

Skeniranje QR-kode ne pomeni samodejne potrditve prevzema.

Po uspešno potrjenem prevzemu QR-kode ni več mogoče ponovno uporabiti.

Za potrjevanje prevzemov je potrebna internetna povezava z zalednim sistemom.

Začetna različica omogoča prevzem celotne rezervacije, ne pa delnega prevzema.

### 3.9 Osnovna administracija

Za zagotavljanje pravilnega delovanja platforme so predvidene osnovne administratorske funkcionalnosti:

- Ročno preverjanje in potrjevanje podjetij.
- Upravljanje kategorij izdelkov.
- Deaktiviranje neustreznih ponudb.
- Omejevanje dostopa v primeru zlorab.
- Beleženje ključnih poslovnih in administratorskih dejanj.

Začetna različica ne predvideva razvoja ločene administratorske aplikacije.

Administratorske operacije se bodo izvajale prek nadzorovanega zalednega postopka z ustreznimi pooblastili.

## 4. Dodatne funkcionalnosti

Po uspešni implementaciji ključnih funkcionalnosti bomo glede na razpoložljiv čas nadaljevali z izboljšavami uporabniške izkušnje.

### 4.1 Uporabniški računi

- Prijava z Google računom.
- Dodajanje profilne fotografije.
- Dodajanje neobvezne telefonske številke.

### 4.2 Shranjene ponudbe in priljubljeni ponudniki

- Shranjevanje promocijskih in rezervacijskih ponudb.
- Dodajanje podjetij med priljubljene.
- Ločen pregled aktualnih in poteklih shranjenih ponudb.
- Sinhronizacija shranjenih ponudb med napravami.

Shranjevanje ponudbe ne pomeni rezervacije izdelka in ne vpliva na razpoložljivo zalogo.

### 4.3 Personalizacija

- Neobvezna izbira uporabniških interesov.
- Urejanje in odstranjevanje izbranih interesov.
- Prednostni prikaz priljubljenih kategorij.
- Priporočanje ponudb glede na interese, lokacijo in priljubljene ponudnike.
- Možnost izklopa personalizacije.

Priporočilni sistem bo temeljil na preprostih pravilih in izrecno določenih interesih uporabnika.

Personalizacija ne bo omejevala dostopa do drugih kategorij izdelkov.

### 4.4 Navigacija

- Predogled poti neposredno v aplikaciji.
- Izračun dejanske razdalje do ponudnika.
- Prikaz predvidenega časa prihoda.
- Načrtovanje poti za hojo in vožnjo z avtomobilom.

### 4.5 Obvestila

- E-poštna potrditev rezervacije.
- Obvestila o preklicih rezervacij.
- Opomniki pred terminom prevzema.
- Obvestila ponudniku o novih rezervacijah.

Pomembne informacije o stanju rezervacije morajo biti vedno dostopne v aplikaciji.

Obvestilo o preklicu s strani ponudnika predstavlja pomembno funkcionalnost, ki ji bomo pri uvedbi obveščanja dali prednost.

### 4.6 Poslovna statistika

Ponudnikom bomo omogočili osnovni pregled uspešnosti njihovih ponudb.

Predvideni kazalniki vključujejo:

- Število aktivnih ponudb.
- Število rezervacij.
- Število uspešnih prevzemov.
- Število preklicanih rezervacij.
- Število neprevzetih rezervacij.
- Vrednost prevzetih rezervacij.
- Ocenjene prihranke kupcev.

Ker plačilo poteka neposredno pri ponudniku, aplikacija ne predstavlja računovodskega sistema in ne spremlja celotnega dejanskega finančnega prometa podjetja.

### 4.7 Izboljšave rezervacij in prevzemov

- Ročni vnos prevzemne kode, kadar skeniranje QR-kode ni mogoče.
- Omejitev količine izdelkov na posameznega kupca.
- Omejitev števila rezervacij na termin.
- Podpora več terminom v različnih dnevih.
- Možnost predčasnega prevzema s potrditvijo zaposlenega.
- Dodatni čas za prevzem po koncu termina, če poslovalnica še obratuje.

## 5. Prihodnje nadgradnje

Dolgoročna vizija aplikacije vključuje naprednejše funkcionalnosti, ki niso obvezni del začetne različice.

### 5.1 Napredno upravljanje podjetij

- Upravljanje več podjetij z enim uporabniškim računom.
- Upravljanje več poslovalnic posameznega podjetja.
- Ločeni odpiralni časi in zaloga posamezne poslovalnice.
- Deaktiviranje poslovalnic brez izgube zgodovinskih podatkov.
- Objava ponudb v več poslovalnicah hkrati.
- Morebitno samodejno preverjanje poslovnih subjektov prek zunanjih registrov.

### 5.2 Napredno upravljanje zaposlenih

- Več lastnikov oziroma enakovrednih upravljavcev podjetja.
- Članstvo zaposlenega v več podjetjih.
- Dodeljevanje dostopa do posameznih poslovalnic.
- Individualno določanje poslovnih pooblastil.
- Delegiranje upravljanja zaposlenih pooblaščenim osebam.
- Podrobnejši pregled zgodovine dejavnosti zaposlenih.

Dodeljevanje pooblastil mora preprečevati nepooblaščeno pridobivanje dodatnih pravic.

### 5.3 Napredno upravljanje ponudb

- Podpora podkategorijam izdelkov.
- Dodajanje do pet fotografij posamezni ponudbi.
- Shranjevanje nedokončanih ponudb kot osnutkov.
- Načrtovanje objave ponudb.
- Hkratno ustvarjanje ponudb za več poslovalnic.
- Naprednejše filtriranje in razvrščanje ponudb.

### 5.4 Napreden sistem obveščanja

- Center za obvestila znotraj aplikacije.
- Ločevanje prebranih in neprebranih obvestil.
- Potisna obvestila na mobilnih napravah.
- Podpora obveščanju na več napravah.
- Individualne nastavitve vrst in kanalov obveščanja.
- Obvestila o ponudbah iz uporabnikovih interesov.
- Obvestila o novih ponudbah priljubljenih podjetij.
- Obvestila o skorajšnjem izteku shranjenih ponudb.
- Opozorila ponudnikom o nizki zalogi.

Promocijska obvestila bodo privzeto izklopljena in se bodo pošiljala samo na podlagi izrecne uporabnikove izbire.

Predvidena je tudi omejitev pogostosti promocijskih obvestil.

### 5.5 Napredna poslovna statistika

- Filtriranje statistike po obdobju.
- Filtriranje statistike po poslovalnici.
- Primerjava uspešnosti posameznih ponudb.
- Prikaz trendov rezervacij in prevzemov.
- Pregled deleža neprevzetih rezervacij.
- Agregirani podatki o shranjenih ponudbah.
- Agregirani podatki o priljubljenosti podjetja.

Ponudnikom ne bodo dostopni osebni podatki uporabnikov zgolj na podlagi shranjevanja njihovih ponudb ali podjetij med priljubljene.

### 5.6 Administratorski portal

Predviden je razvoj ločene spletne aplikacije za administratorje BigDeal.

Portal bo omogočal:

- Pregled in potrjevanje registriranih podjetij.
- Upravljanje kategorij.
- Obravnavo prijav neustreznih ponudb.
- Odstranjevanje neustreznih ponudb z navedbo razloga.
- Začasno blokiranje uporabnikov in podjetij.
- Pregled statistike platforme.
- Pregled pomembnih administratorskih in poslovnih dejanj.

Administratorske pravice bodo ločene od poslovnih pravic ponudnikov.

## 6. Tehnološka zasnova

### 6.1 Mobilna aplikacija

Mobilna aplikacija bo razvita z naslednjimi tehnologijami:

- **React Native:** razvoj mobilnega uporabniškega vmesnika.
- **Expo:** razvojno okolje in dostop do funkcionalnosti mobilnih naprav.
- **TypeScript:** tipizacija podatkov in programske logike.
- **Expo Router:** navigacija med zasloni.

Mobilna aplikacija se razvija v mapi `mobile/`.

Ohranili bomo obstoječo organizacijo aplikacije po funkcionalnostih (feature-based architecture).

### 6.2 Zaledni sistem

Za zaledni sistem smo izbrali **Supabase Free**, ki predstavlja platformo Backend as a Service (BaaS).

Predvidene komponente vključujejo:

- **Supabase PostgreSQL:** trajno shranjevanje podatkov.
- **Supabase Auth:** registracija in avtentikacija uporabnikov.
- **Supabase Storage:** shranjevanje fotografij.
- **Row Level Security (RLS):** nadzor dostopa do podatkov.
- **PostgreSQL Functions (RPC):** izvajanje zahtevnejših poslovnih operacij.
- **PostGIS:** geografske poizvedbe in iskanje bližnjih ponudb.
- **Supabase Edge Functions:** dodatna poslovna logika in zunanje integracije po potrebi.
- **Supabase Cron:** izvajanje časovno načrtovanih operacij po potrebi.

Samostojnega Spring Boot strežnika ne bomo razvijali.

Zaledni sistem bomo razvijali postopoma glede na potrebe posameznih funkcionalnosti.

### 6.3 Razvojno okolje

Za razvoj zalednega sistema uporabljamo:

- Supabase CLI.
- Docker Desktop.
- Lokalno razvojno okolje Supabase.
- Skupni oblačni projekt Supabase.
- Git in GitHub.

Konfiguracija Supabase in verzionirane SQL migracije se hranijo v mapi `supabase/`.

Spremembe podatkovne sheme se izvajajo prek SQL migracij, ki omogočajo ponovljivo vzpostavitev podatkovne baze.

Lokalno okolje uporabljamo za razvoj in testiranje, oblačno okolje pa za skupno integracijo aplikacije.

## 7. Varnost in integriteta podatkov

Ne glede na obseg implementiranih funkcionalnosti bomo upoštevali naslednja načela:

- Preverjanje uporabniške identitete.
- Nadzor dostopa do zasebnih in poslovnih podatkov.
- Preverjanje poslovnih pooblastil na zalednem sistemu.
- Uporaba RLS politik za zaščito podatkovne baze.
- Transakcijsko varno ustvarjanje in preklic rezervacij.
- Preprečevanje prekoračitve razpoložljive zaloge.
- Preprečevanje večkratne uporabe QR-kod.
- Ohranjanje dogovorjenih cen obstoječih rezervacij.
- Preprečevanje nepooblaščenih sprememb poslovnih podatkov.
- Varno upravljanje skrivnih ključev in okoljskih spremenljivk.
- Zbiranje samo potrebnih osebnih podatkov.
- Ustrezno brisanje oziroma anonimizacija osebnih podatkov.

Ključna poslovna pravila se ne preverjajo izključno v mobilni aplikaciji, ampak tudi na zalednem sistemu.

Poenostavitev obsega začetne različice ne sme zmanjšati varnosti in pravilnosti delovanja aplikacije.

## 8. Načrt implementacije

Razvoj bo potekal postopoma po funkcionalnih sklopih.

| Faza | Funkcionalni sklop | Predvideni rezultat |
|---|---|---|
| 1 | Razvojno okolje | Vzpostavljen lokalni in oblačni Supabase ter Git repozitorij. |
| 2 | Uporabniški računi | Delujoča registracija, prijava in uporabniški profil. |
| 3 | Podjetja in zaposleni | Registracija podjetja, poslovalnica in osnovni poslovni dostop. |
| 4 | Kategorije in ponudbe | Ustvarjanje, urejanje in pregled ponudb. |
| 5 | Rezervacije | Upravljanje zaloge, termini prevzema in rezerviranje izdelkov. |
| 6 | Prevzemi | Generiranje, skeniranje in preverjanje QR-kod. |
| 7 | Lokacijske funkcionalnosti | Lokacijsko iskanje, zemljevid in navigacija. |
| 8 | Integracija in testiranje | Preverjanje celotnega sistema in odpravljanje napak. |
| 9 | Dodatne funkcionalnosti | Postopne nadgradnje glede na razpoložljiv čas. |

Pri razvoju posameznega funkcionalnega sklopa bomo:

1. Določili zahteve in poslovna pravila.
2. Pripravili potrebno podatkovno shemo.
3. Implementirali zaledno logiko in varnost.
4. Implementirali uporabniški vmesnik.
5. Povezali uporabniški vmesnik z zalednim sistemom.
6. Preverili pravilnost delovanja.
7. Združili preverjene spremembe v glavno razvojno vejo.

Funkcionalne sklope lahko člani razvojne ekipe razvijajo vzporedno, kadar njihove medsebojne odvisnosti to dopuščajo.

Podatkovnega modela za prihodnje funkcionalnosti ne bomo implementirali vnaprej, če ga trenutna različica aplikacije še ne potrebuje.

## 9. Meje projekta

Aplikacija BigDeal je namenjena lokalnim ponudbam fizičnih izdelkov.

V začetni različici niso predvideni:

- Spletno plačevanje.
- Dostava izdelkov.
- Nakupovalna košarica za več ponudnikov.
- Rezerviranje storitev.
- Integracija z blagajniškimi sistemi.
- Napredni sistemi umetne inteligence.
- Samostojen računovodski sistem.

Plačilo in prevzem izdelkov potekata neposredno pri ponudniku.

## 10. Merila uspešnosti začetne različice

Začetna različica se šteje za funkcionalno, ko omogoča naslednji celovit uporabniški scenarij:

1. Ponudnik registrira podjetje.
2. Potrjeni ponudnik ustvari in objavi ponudbo.
3. Kupec poišče ponudbo glede na kategorijo in lokacijo.
4. Kupec pregleda podrobnosti ponudbe in lokacijo ponudnika.
5. Registrirani kupec rezervira razpoložljive izdelke.
6. Sistem ustvari rezervacijo in enolično QR-kodo.
7. Kupec obišče poslovalnico.
8. Pooblaščeni zaposleni skenira QR-kodo.
9. Kupec opravi plačilo pri ponudniku.
10. Zaposleni potrdi prevzem.
11. Sistem ustrezno posodobi stanje rezervacije in zaloge.

Poleg uspešnega osnovnega scenarija mora sistem pravilno obravnavati napake, preklice, nedostopne ponudbe, nezadostno zalogo in nepooblaščene dostope.

## 11. Povezana dokumentacija

- [Opis projekta](01-opis-projekta.md)
- [Ključni uporabniški scenariji](02-uporabniski-scenariji.md)
- [Arhitektura sistema](03-arhitektura.md)
- [Podatkovni model](04-podatkovni-model.md)
- [Pravila razvoja](05-pravila-razvoja.md)
- [Uporabniška izkušnja in navigacija](06-ux-navigacija.md)

---

Načrt razvoja predstavlja trenutno usmeritev projekta BigDeal. Prednost ima kakovostna implementacija ključnih funkcionalnosti, dodatne funkcionalnosti pa se vključujejo postopoma glede na napredek razvoja in razpoložljive vire.

Obstoječa dokumentacija bo usklajena z dejansko implementacijo sistema.