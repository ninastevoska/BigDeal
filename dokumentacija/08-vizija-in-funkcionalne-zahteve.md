# BigDeal – Vizija in funkcionalne zahteve

## 1. Namen dokumenta

Dokument predstavlja celotno vizijo aplikacije BigDeal ter združuje funkcionalne zahteve, poslovna pravila in odločitve, sprejete med načrtovanjem projekta.

Namen dokumenta je ohraniti dolgoročno usmeritev razvoja aplikacije in zagotoviti skupno razumevanje predvidenih funkcionalnosti med člani razvojne ekipe.

Dokument ne predstavlja obveznega obsega začetne različice aplikacije. Prioritete in predvideni obseg implementacije so določeni v dokumentu [Načrt razvoja](07-nacrt-razvoja.md).

Posamezne funkcionalnosti se bodo implementirale postopoma glede na razpoložljiv čas, razvojne vire in potrebe uporabnikov.

## 2. Ideja in vizija aplikacije

BigDeal je mobilna aplikacija za odkrivanje lokalnih ugodnosti, ki povezuje kupce s ponudniki fizičnih izdelkov.

Namen aplikacije je kupcem omogočiti enostavno odkrivanje aktualnih akcij, popustov in izdelkov po znižanih cenah v njihovi okolici, ponudnikom pa zagotoviti digitalno platformo za učinkovito objavljanje ponudb, upravljanje rezervacij in organizacijo prevzemov.

Aplikacija združuje dva osnovna načina koriščenja ugodnosti:

- Odkrivanje promocijskih ponudb in nakup izdelkov neposredno pri ponudniku.
- Rezerviranje znižanih izdelkov prek aplikacije in njihov osebni prevzem pri ponudniku.

Pomembno vlogo imajo lokacija uporabnika, kategorije izdelkov, interaktivni zemljevid in personalizirano odkrivanje ugodnosti.

Dolgoročno želimo razviti platformo, ki bo uporabna tako za posamezne lokalne ponudnike kot za večja podjetja z več poslovalnicami.

Slogan aplikacije:

**Več odkriješ. Manj zapraviš.**

## 3. Ciljni uporabniki

### 3.1 Kupci

Kupci so uporabniki, ki želijo:

- Odkrivati aktualne lokalne ugodnosti.
- Iskati ponudbe glede na kategorijo in lokacijo.
- Primerjati cene in popuste.
- Poiskati pot do ponudnika.
- Rezervirati izdelke po znižanih cenah.
- Prevzeti rezervirane izdelke v izbranem terminu.
- Spremljati priljubljene ponudnike.
- Prejemati relevantna obvestila o ugodnostih.

### 3.2 Ponudniki

Ponudniki so podjetja in drugi ustrezno registrirani poslovni subjekti, ki želijo:

- Povečati prepoznavnost svojih lokalnih ponudb.
- Objavljati akcije in popuste.
- Prodajati omejene količine izdelkov po znižanih cenah.
- Učinkovito upravljati zalogo in rezervacije.
- Organizirati osebne prevzeme.
- Upravljati poslovalnice in zaposlene.
- Spremljati uspešnost svojih ponudb.

### 3.3 Zaposleni pri ponudnikih

Zaposleni uporabljajo aplikacijo za izvajanje dodeljenih poslovnih nalog, kot so:

- Ustvarjanje in urejanje ponudb.
- Upravljanje zaloge.
- Pregled rezervacij.
- Skeniranje QR-kod.
- Potrjevanje prevzemov.
- Upravljanje drugih poslovnih funkcionalnosti glede na pooblastila.

### 3.4 Administratorji BigDeal

Administratorji skrbijo za pravilno, varno in zanesljivo delovanje platforme.

Njihove naloge vključujejo preverjanje podjetij, upravljanje kategorij, obravnavo prijav in preprečevanje zlorab.

## 4. Uporabniški računi in avtentikacija

### 4.1 Enoten uporabniški račun

Vsak uporabnik ima en osebni uporabniški račun.

Uporabnik lahko z istim računom:

- Odkriva ponudbe in rezervira izdelke.
- Registrira podjetje.
- Upravlja eno ali več podjetij.
- Sodeluje kot zaposleni v enem ali več podjetjih.
- Dostopa do poslovnih funkcionalnosti glede na dodeljena pooblastila.

Osebni uporabniški račun ni neposredno vezan na eno samo poslovno vlogo.

Poslovne vloge in pooblastila se določajo glede na članstvo uporabnika v posameznem podjetju.

### 4.2 Registracija in prijava

Predvideni načini registracije in prijave so:

- Registracija z e-poštnim naslovom in geslom.
- Prijava z e-poštnim naslovom in geslom.
- Registracija in prijava z Google računom.
- Potrditev e-poštnega naslova.
- Ponastavitev pozabljenega gesla.
- Odjava iz aplikacije.
- Upravljanje uporabniške seje.

Uporabnik mora imeti potrjen e-poštni naslov za uporabo funkcionalnosti, ki zahtevajo registriran in preverjen račun.

### 4.3 Uporabniški profil

Uporabniški profil vključuje:

- Ime.
- Priimek.
- E-poštni naslov.
- Neobvezno telefonsko številko.
- Neobvezno profilno fotografijo.
- Uporabniške interese.
- Nastavitve personalizacije.
- Nastavitve obveščanja.
- Shranjene ponudbe.
- Priljubljena podjetja.
- Zgodovino rezervacij.

Uporabnik lahko ureja svoje podatke in nastavitve ter zahteva izbris osebnega uporabniškega računa.

### 4.4 Uporaba aplikacije brez registracije

Neregistrirani uporabniki lahko:

- Pregledujejo kategorije.
- Odkrivajo javno dostopne ponudbe.
- Pregledujejo podrobnosti ponudb.
- Uporabljajo zemljevid.
- Poiščejo lokacijo ponudnika.
- Uporabljajo navigacijske funkcionalnosti.

Registracija je potrebna za:

- Rezerviranje izdelkov.
- Shranjevanje ponudb.
- Dodajanje podjetij med priljubljene.
- Personalizacijo uporabniške izkušnje.
- Upravljanje podjetij.
- Dostop do poslovnih funkcionalnosti.

## 5. Uporabniška izkušnja in dostop do funkcionalnosti

### 5.1 Odkrivanje ponudb

Ob začetku nakupovanja uporabnik izbere kategorijo izdelkov, ki ga trenutno zanima.

Izbira kategorije predstavlja trenutni interes uporabnika in ni nujno povezana z njegovimi dolgoročnimi interesi.

Aplikacija uporabniku nato prikaže relevantne promocijske in rezervacijske ponudbe iz izbrane kategorije.

Predvideni so:

- Pregled ponudb v obliki seznama.
- Pregled ponudb na zemljevidu.
- Iskanje ponudb.
- Filtriranje ponudb.
- Razvrščanje ponudb.
- Pregled podrobnosti posamezne ponudbe.

Uporabniku ni treba vnaprej izbrati med promocijskimi in rezervacijskimi ponudbami.

Obe vrsti ponudb sta dostopni znotraj izbrane kategorije in predstavljeni v smiselno ločenih razdelkih.

### 5.2 Dostop do poslovnih funkcionalnosti

Uporabniki s poslovnimi pooblastili imajo dostop do poslovnih funkcionalnosti prek začetnega pregleda razpoložljivih dejanj.

Predvidena dejanja vključujejo:

- Skeniraj QR-kodo.
- Objavi ponudbo.
- Upravljaj ponudbe.
- Današnji prevzemi.
- Pregled rezervacij.
- Poslovni pregled.
- Upravljaj ekipo.
- Upravljaj poslovalnice.
- Odkrij ugodnosti.

Prikazane funkcionalnosti so odvisne od uporabnikovih poslovnih pooblastil.

Uporabniku ni treba ustvarjati ločenih računov ali spreminjati svoje identitete med kupcem in ponudnikom.

Če uporabnik sodeluje v več podjetjih, lahko izbere podjetje oziroma poslovalnico, v okviru katere želi izvajati poslovne naloge.

## 6. Podjetja in poslovalnice

### 6.1 Registracija podjetja

Registrirani uporabnik lahko registrira podjetje z vnosom ustreznih poslovnih podatkov.

Predvideni podatki podjetja vključujejo:

- Javno prikazano ime podjetja.
- Uradni naziv podjetja.
- Matično številko.
- Davčno številko.
- Opis podjetja.
- Kontaktni e-poštni naslov.
- Telefonsko številko.
- Spletno stran.
- Logotip podjetja.
- Status preverjanja podjetja.

Davčna številka je obvezna.

Za slovenska podjetja je predvidena tudi obvezna in enolična matična številka, ki omogoča preverjanje poslovnega subjekta.

### 6.2 Preverjanje podjetja

Pred začetkom javnega objavljanja ponudb mora biti podjetje ustrezno preverjeno.

Predvideni postopek vključuje:

1. Uporabnik registrira podjetje.
2. Podjetje pridobi status čakanja na preverjanje.
3. Administrator BigDeal preveri obstoj in podatke podjetja.
4. Administrator preveri upravičenost uporabnika do zastopanja podjetja.
5. Administrator potrdi ali zavrne registracijo.
6. Potrjeno podjetje lahko začne javno objavljati ponudbe.

Za preverjanje slovenskih poslovnih subjektov se lahko uporablja Poslovni register Slovenije (AJPES).

Predvidena stanja preverjanja so:

- PENDING – čakanje na preverjanje.
- VERIFIED – podjetje je potrjeno.
- REJECTED – registracija podjetja je zavrnjena.

Pri potrditvi oziroma zavrnitvi se evidentirajo ustrezni podatki o izvedenem postopku.

Podjetje lahko med čakanjem na potrditev pripravlja svoje podatke, vendar ne sme javno objavljati ponudb.

Dolgoročno je mogoča integracija z zunanjimi poslovnimi registri za samodejno preverjanje in pridobivanje uradnih podatkov.

Samodejno preverjanje obstoja podjetja ne nadomešča preverjanja upravičenosti uporabnika do zastopanja.

### 6.3 Poslovalnice

Podjetje ima lahko eno ali več fizičnih poslovalnic.

Poslovalnice istega podjetja se obravnavajo kot ločene poslovne lokacije.

Vsaka poslovalnica ima:

- Naziv.
- Naslov.
- Mesto.
- Poštno številko.
- Državo.
- Geografske koordinate.
- Kontaktne podatke.
- Odpiralne čase.
- Lastne ponudbe.
- Lastno razpoložljivo zalogo.
- Termine prevzema.
- Dodeljene zaposlene.

Podjetje lahko začasno deaktivira posamezno poslovalnico.

Deaktivacija ne sme povzročiti izgube zgodovine ponudb, rezervacij in poslovnih dejanj.

### 6.4 Upravljanje več podjetij

En uporabnik lahko upravlja več podjetij oziroma sodeluje v različnih podjetjih.

Podatki, pooblastila in poslovne funkcionalnosti posameznih podjetij morajo biti medsebojno ločeni.

## 7. Zaposleni in poslovna pooblastila

### 7.1 Poslovne vloge

Predvideni sta dve osnovni poslovni vlogi:

- OWNER – lastnik oziroma pooblaščeni upravljavec podjetja.
- EMPLOYEE – zaposleni z individualno dodeljenimi pooblastili.

Podjetje ima lahko več lastnikov oziroma enakovrednih upravljavcev.

Administrator BigDeal predstavlja ločeno sistemsko vlogo in ni poslovna vloga znotraj podjetja.

### 7.2 Poslovna pooblastila

Lastnik ima dostop do poslovnih funkcionalnosti podjetja in lahko določa pooblastila zaposlenih.

Predvidena pooblastila vključujejo:

- Skeniranje in preverjanje QR-kod.
- Potrjevanje prevzemov.
- Ustvarjanje in objavljanje ponudb.
- Urejanje in deaktiviranje ponudb.
- Upravljanje zaloge.
- Pregled rezervacij.
- Upravljanje terminov prevzema.
- Pregled poslovne statistike.
- Urejanje podatkov poslovalnice.
- Upravljanje zaposlenih.
- Pregled zgodovine poslovnih dejanj.

Pooblastila se določajo individualno za posameznega zaposlenega.

Zaposleni ima enaka dodeljena pooblastila v vseh poslovalnicah posameznega podjetja, do katerih ima dostop.

### 7.3 Dostop do poslovalnic

Lastnik lahko zaposlenemu omogoči dostop do ene ali več poslovalnic.

Zaposleni lahko izvaja poslovna dejanja samo:

- V podjetju, v katerem ima aktivno članstvo.
- V poslovalnicah, do katerih ima dostop.
- V okviru dodeljenih pooblastil.

Zaposleni lahko sodeluje tudi v več različnih podjetjih.

### 7.4 Povabila zaposlenim

Postopek dodajanja zaposlenega:

1. Zaposleni ima obstoječ uporabniški račun s potrjenim e-poštnim naslovom.
2. Lastnik ali ustrezno pooblaščeni zaposleni poišče uporabnika.
3. Izbere uporabnika in določi njegova poslovna pooblastila.
4. Sistem ustvari poslovno povabilo.
5. Prejemnik v osebnem profilu pregleda prejeta povabila.
6. Prejemnik povabilo sprejme ali zavrne.
7. Ob sprejemu sistem aktivira poslovno članstvo.

Povabilo velja sedem dni in ga je mogoče preklicati.

Uporabnik lahko v nastavitvah zasebnosti določi, ali ga upravljavci
podjetij lahko najdejo po imenu in priimku.

Individualno omejevanje dostopa zaposlenega na posamezne poslovalnice
ostaja predvidena nadgradnja.

### 7.5 Delegiranje upravljanja zaposlenih

Zaposleni lahko povabi druge zaposlene, če ima ustrezno pooblastilo.

Sistem mora preprečevati nepooblaščeno pridobivanje dodatnih poslovnih pravic.

Zaposleni ne sme:

- Samostojno povečevati lastnih pooblastil.
- Dodeljevati pooblastil, ki jih sam nima.
- Dodeljevati dostopa do poslovalnic, do katerih sam nima dostopa.
- Samostojno ustvarjati novih lastnikov podjetja.
- Obiti omejitev poslovnega članstva.

### 7.6 Prenehanje poslovnega članstva

Lastnik lahko spremeni ali odvzame zaposlenemu poslovna pooblastila.

Ob prenehanju poslovnega članstva se zaposlenemu odvzame poslovni dostop, pri čemer se ohrani zgodovina njegovih pomembnih poslovnih dejanj.

Prenehanje poslovnega članstva ne vpliva na osebni uporabniški račun.

Poseben postopek prenosa lastništva podjetja ni predviden za začetno različico.

## 8. Kategorije izdelkov

Ponudbe so organizirane v kategorije, ki uporabniku omogočajo usmerjeno odkrivanje ugodnosti.

Predvidene osnovne kategorije so:

- Hrana in pijača.
- Živila.
- Moda in obutev.
- Elektronika.
- Lepota in nega.
- Šport in prosti čas.
- Dom in vrt.
- Drugo.

Vsaka ponudba pripada eni glavni kategoriji.

Dolgoročno bodo podprte tudi podkategorije, ki omogočajo natančnejšo klasifikacijo izdelkov.

Kategorije se hranijo v podatkovni bazi.

Administrator BigDeal lahko:

- Ustvarja nove kategorije.
- Ureja obstoječe kategorije.
- Določa vrstni red prikaza.
- Upravlja podkategorije.
- Deaktivira kategorije.

Ponudniki izbirajo med razpoložljivimi kategorijami in jih ne ustvarjajo samostojno.

## 9. Ponudbe

### 9.1 Vrste ponudb

BigDeal podpira dve osnovni vrsti ponudb:

- PROMOTION – promocijska ponudba.
- RESERVABLE – rezervacijska ponudba.

Obe vrsti ponudb sta del enotnega sistema odkrivanja lokalnih ugodnosti.

### 9.2 Promocijske ponudbe

Promocijske ponudbe predstavljajo aktualne akcije, popuste in druge ugodnosti pri ponudnikih.

Primeri:

- 30 % popusta na športne copate.
- 2 + 1 gratis.
- Znižane cene izbranih izdelkov.
- Posebne sezonske akcije.
- Popusti na celotno skupino izdelkov.

Promocijska ponudba lahko vključuje konkretno redno in znižano ceno, odstotek popusta ali opis posebne ugodnosti.

Kupec lahko:

- Pregleda podrobnosti ponudbe.
- Pregleda pogoje koriščenja.
- Preveri obdobje veljavnosti.
- Poišče lokacijo ponudnika.
- Odpre navigacijo.
- Shrani ponudbo.
- Deli ponudbo z drugimi uporabniki.

Promocijske ponudbe ne omogočajo rezerviranja izdelkov prek aplikacije.

Pri promocijskih ponudbah sistem ne spremlja rezervirane količine, ne ustvarja rezervacij in ne generira QR-kod.

Nakup poteka neposredno pri ponudniku.

### 9.3 Rezervacijske ponudbe

Rezervacijske ponudbe omogočajo rezerviranje omejene količine izdelkov po znižanih cenah.

Ponudnik določi:

- Izdelek oziroma vsebino ponudbe.
- Redno ceno.
- Znižano ceno.
- Razpoložljivo količino.
- Obdobje veljavnosti.
- Termine prevzema.
- Morebitne omejitve količine na kupca.
- Pogoje koriščenja.

Kupec lahko izbere količino izdelkov in termin prevzema ter ustvari rezervacijo.

Plačilo in prevzem potekata neposredno pri ponudniku.

### 9.4 Podatki ponudbe

Ponudba lahko vključuje:

- Naziv.
- Opis.
- Vrsto ponudbe.
- Kategorijo.
- Poslovalnico.
- Fotografije.
- Redno ceno.
- Znižano ceno.
- Odstotek popusta.
- Valuto.
- Pogoje koriščenja.
- Začetek veljavnosti.
- Konec veljavnosti.
- Datum objave.
- Trenutni status.
- Podatke o ustvarjalcu ponudbe.

Podatki, povezani z zalogo in rezervacijami, so namenjeni rezervacijskim ponudbam.

Cene in odstotki popusta morajo biti medsebojno skladni.

### 9.5 Fotografije ponudb

Dolgoročno lahko posamezna ponudba vsebuje do pet fotografij.

Pred javno objavo mora ponudba vsebovati najmanj eno fotografijo.

Fotografije bodo shranjene prek storitve Supabase Storage.

### 9.6 Ustvarjanje in upravljanje ponudb

Pooblaščeni uporabniki lahko:

- Ustvarjajo ponudbe.
- Shranjujejo nedokončane ponudbe kot osnutke.
- Objavljajo ponudbe.
- Načrtujejo objavo za prihodnji datum.
- Urejajo podatke obstoječih ponudb.
- Spreminjajo cene.
- Spreminjajo zalogo rezervacijskih ponudb.
- Upravljajo termine prevzema.
- Začasno ustavljajo ponudbe.
- Deaktivirajo oziroma arhivirajo ponudbe.

Potrjena podjetja lahko samostojno objavljajo ponudbe brez predhodne administratorske potrditve posamezne ponudbe.

Administrator lahko odstrani neustrezno ponudbo.

### 9.7 Objava v več poslovalnicah

Ponudnik lahko isto ponudbo objavi v več izbranih poslovalnicah.

Sistem za posamezne poslovalnice ustvari ločene ponudbe, kar omogoča neodvisno upravljanje:

- Cen.
- Zaloge.
- Terminov prevzema.
- Obdobij veljavnosti.
- Statusov ponudb.

### 9.8 Življenjski cikel ponudbe

Predvidena stanja ponudbe vključujejo:

- DRAFT – osnutek.
- SCHEDULED – načrtovana objava.
- ACTIVE – aktivna ponudba.
- PAUSED – začasno ustavljena ponudba.
- EXPIRED – potekla ponudba.
- ARCHIVED – arhivirana ponudba.

Razprodanost predstavlja stanje razpoložljivosti zaloge in ne nujno samostojnega življenjskega statusa ponudbe.

Razprodane ponudbe ostanejo vidne do izteka veljavnosti z ustrezno oznako.

Začasna ustavitev ponudbe preprečuje ustvarjanje novih rezervacij, vendar ne razveljavi že potrjenih rezervacij.

Ponudbe z obstoječimi rezervacijami se ne brišejo na način, ki bi povzročil izgubo zgodovinskih podatkov.

## 10. Zaloga

### 10.1 Upravljanje razpoložljive količine

Zaloga se spremlja pri rezervacijskih ponudbah.

Vsaka poslovalnica ima svojo zalogo posamezne rezervacijske ponudbe.

Sistem razlikuje med:

- Skupno količino izdelkov.
- Trenutno rezervirano količino.
- Prevzeto količino.
- Razpoložljivo količino.

Razpoložljiva količina se izračunava na podlagi dejanskega stanja zaloge in rezervacij.

### 10.2 Spreminjanje zaloge

Pooblaščeni ponudnik lahko povečuje ali zmanjšuje zalogo tudi po objavi ponudbe.

Zmanjšanje zaloge ne sme ogroziti že potrjenih rezervacij.

Sistem mora preprečiti:

- Negativno zalogo.
- Rezerviranje več izdelkov, kot jih je na voljo.
- Večkratno sproščanje iste rezervirane količine.
- Neskladje med rezervacijami in stanjem zaloge.

Vse kritične spremembe zaloge se izvajajo transakcijsko na zalednem sistemu.

### 10.3 Omejitve rezerviranja

Ponudnik lahko določi neobvezno največjo količino izdelkov, ki jo lahko rezervira posamezni kupec.

Kupec lahko rezervira več kosov istega izdelka, če to dopuščajo zaloga in določene omejitve.

Pri preverjanju omejitve se upoštevajo obstoječe veljavne in že prevzete rezervacije iste ponudbe.

### 10.4 Razprodane ponudbe

Ko razpoložljiva količina doseže nič, ustvarjanje novih rezervacij ni mogoče.

Ponudba ostane vidna z oznako Razprodano do konca obdobja veljavnosti.

Če ponudnik poveča zalogo in je ponudba še aktivna, ponovno postane rezervabilna.

### 10.5 Opozorila o zalogi

Ponudnik lahko določi prag nizke zaloge.

Sistem lahko pošlje obvestilo, ko:

- Razpoložljiva količina doseže določen prag.
- Ponudba postane razprodana.
- Se zaradi preklica ali poteka rezervacije ponovno sprosti zaloga.

## 11. Termini prevzema

### 11.1 Določanje terminov

Ponudnik določa časovne intervale, v katerih lahko kupci prevzamejo rezervirane izdelke.

Posamezna ponudba lahko vsebuje več terminov v istem ali različnih dnevih.

Vsak termin vključuje:

- Datum prevzema.
- Čas začetka.
- Čas konca.
- Status razpoložljivosti.
- Neobvezno največje število rezervacij.

Termini morajo biti časovno smiselni in usklajeni z razpoložljivostjo ponudbe ter odpiralnim časom poslovalnice.

### 11.2 Izbira termina

Izbira termina prevzema je obvezna pri ustvarjanju rezervacije.

Kupec lahko izbere samo razpoložljiv termin, ki še omogoča sprejem novih rezervacij.

Če je dosežena največja dovoljena kapaciteta termina, nove rezervacije v tem terminu niso mogoče.

### 11.3 Spreminjanje terminov

Ponudnik lahko ustvarja, ureja in deaktivira termine.

Časovnega intervala termina, za katerega že obstajajo potrjene rezervacije, ni dovoljeno neposredno spreminjati.

S tem preprečujemo nenapovedane spremembe dogovorjenih prevzemov.

Kopiranje in ponovno uporabljanje predhodno določenih terminov ni predvideno za začetno različico, vendar je mogoča poznejša nadgradnja.

## 12. Rezervacije

### 12.1 Ustvarjanje rezervacije

Registrirani uporabnik lahko rezervira izdelke iz rezervacijske ponudbe.

Postopek vključuje:

1. Izbiro rezervacijske ponudbe.
2. Izbiro količine izdelkov.
3. Izbiro termina prevzema.
4. Pregled cene in pogojev.
5. Potrditev rezervacije.
6. Zaledno preverjanje poslovnih pogojev.
7. Ustvarjanje rezervacije.
8. Generiranje enolične QR-kode.

Rezervacija se samodejno potrdi, če so izpolnjeni vsi zahtevani pogoji.

Ročna potrditev ponudnika ni potrebna.

### 12.2 Preverjanje pogojev

Pred ustvarjanjem rezervacije mora sistem preveriti:

- Identiteto uporabnika.
- Veljavnost ponudbe.
- Status podjetja in poslovalnice.
- Razpoložljivo količino.
- Omejitev količine na kupca.
- Razpoložljivost termina.
- Morebitno kapaciteto termina.
- Veljavnost dogovorjene cene.

Preverjanje in ustvarjanje rezervacije morata biti izvedena transakcijsko.

Če dva uporabnika hkrati rezervirata zadnji razpoložljivi izdelek, lahko uspešno rezervacijo ustvari samo eden.

### 12.3 Podatki rezervacije

Rezervacija vključuje:

- Enolični identifikator.
- Številko rezervacije.
- Podatke o kupcu.
- Povezano ponudbo.
- Poslovalnico prevzema.
- Rezervirano količino.
- Dogovorjeno ceno na kos.
- Skupno dogovorjeno ceno.
- Valuto.
- Izbrani termin prevzema.
- Status rezervacije.
- Datum in čas ustvarjanja.
- Čas poteka.
- Podatke o preklicu.
- Podatke o izvedenem prevzemu.

Po potrebi se shranijo tudi zgodovinski podatki ponudbe, potrebni za poznejši pregled rezervacije.

### 12.4 Dogovorjena cena

Ob ustvarjanju rezervacije se shrani cena izdelkov, ki velja v trenutku rezerviranja.

Poznejša sprememba cene ponudbe ne vpliva na že potrjene rezervacije.

Za izračun zgodovinskih prihrankov se ohrani tudi ustrezna referenčna redna cena, kadar je na voljo.

### 12.5 Statusi rezervacije

Predvideni statusi vključujejo:

- CONFIRMED – potrjena rezervacija.
- COMPLETED – uspešno prevzeta rezervacija.
- CANCELLED – rezervacija, ki jo je preklical kupec.
- CANCELLED_BY_PROVIDER – rezervacija, ki jo je preklical ponudnik.
- EXPIRED – rezervacija, ki ni bila pravočasno prevzeta.

Zaključena rezervacija se ne sme ponovno uporabiti za prevzem izdelkov.

### 12.6 Preklic rezervacije s strani kupca

Kupec lahko prekliče rezervacijo do začetka termina prevzema.

Ob uspešnem preklicu se:

- Posodobi status rezervacije.
- Razveljavi pripadajoča prevzemna koda.
- Sprosti rezervirana količina.
- Posodobi razpoložljivost ustreznega termina.

Sproščena količina je ponovno na voljo za rezerviranje, če je ponudba še veljavna in obstajajo razpoložljivi prihodnji termini.

### 12.7 Preklic rezervacije s strani ponudnika

Ponudnik lahko v izjemnih primerih prekliče potrjeno rezervacijo.

Pri preklicu mora navesti razlog.

Kupec mora biti o preklicu obveščen prek razpoložljivih kanalov obveščanja.

Sistem evidentira osebo, ki je izvedla preklic, čas in razlog preklica.

### 12.8 Spreminjanje rezervacije

Neposredno spreminjanje količine ali termina potrjene rezervacije ni predvideno.

Kupec lahko ob upoštevanju pogojev prekliče obstoječo rezervacijo in ustvari novo.

Nova rezervacija je odvisna od trenutne razpoložljivosti izdelkov, terminov in cen.

### 12.9 Potek rezervacije

Če kupec izdelkov ne prevzame v dovoljenem času, rezervacija poteče.

Predviden je dodatni čas za prevzem v trajanju največ 15 minut po koncu termina, če poslovalnica še obratuje.

Ob poteku rezervacije se prevzemna koda razveljavi.

Zaloga se samodejno sprosti, če je ponudba še veljavna in obstajajo prihodnji termini prevzema.

Neprevzete rezervacije se evidentirajo za potrebe zgodovine in statistike.

Samodejno sankcioniranje uporabnikov zaradi neprevzetih rezervacij ni predvideno.

### 12.10 Zgodovina rezervacij

Uporabnik lahko pregleda:

- Aktivne rezervacije.
- Uspešno prevzete rezervacije.
- Preklicane rezervacije.
- Potekle oziroma neprevzete rezervacije.

Ponudnik ima dostop do rezervacij, ki pripadajo njegovemu podjetju in poslovalnicam, do katerih ima ustrezna pooblastila.

## 13. QR-kode in osebni prevzem

### 13.1 Generiranje QR-kode

Vsaka uspešno potrjena rezervacija prejme enolično prevzemno QR-kodo.

QR-koda predstavlja varen identifikator za preverjanje rezervacije.

QR-koda mora biti:

- Enolična.
- Naključno generirana.
- Časovno omejena.
- Povezana s konkretno rezervacijo.
- Uporabna samo za en uspešno potrjen prevzem.

QR-koda ne sme neposredno razkrivati osebnih ali drugih občutljivih podatkov uporabnika.

### 13.2 Preverjanje rezervacije

Pooblaščeni zaposleni skenira QR-kodo in pridobi podatke o rezervaciji.

Sistem preveri:

- Veljavnost prevzemne kode.
- Trenutni status rezervacije.
- Ustreznost podjetja in poslovalnice.
- Pooblastila zaposlenega.
- Dovoljen čas prevzema.
- Ali je bila rezervacija že prevzeta.

Zaposlenemu se prikažejo potrebni podatki o izdelkih, količini in dogovorjeni ceni.

### 13.3 Potrjevanje prevzema

Skeniranje QR-kode samo po sebi ne pomeni uspešno opravljenega prevzema.

Predvideni postopek vključuje:

1. Preverjanje QR-kode.
2. Pregled podatkov rezervacije.
3. Pripravo rezerviranih izdelkov.
4. Plačilo neposredno pri ponudniku.
5. Potrditev prevzema s strani zaposlenega.
6. Posodobitev statusa rezervacije.
7. Posodobitev stanja zaloge.
8. Razveljavitev prevzemne kode.

Potrjevanje prevzema mora biti transakcijsko varno.

Sistem mora preprečiti, da dva zaposlena hkrati uspešno potrdita isto rezervacijo.

### 13.4 Ročni vnos prevzemne kode

Če skeniranje QR-kode ni mogoče, lahko pooblaščeni zaposleni ročno vnese ustrezno prevzemno kodo.

Ročni vnos mora uporabljati enaka varnostna preverjanja kot skeniranje QR-kode.

Sistem mora omejevati ponavljajoče se neuspešne poskuse preverjanja kode.

### 13.5 Čas prevzema

Kupec praviloma prevzame izdelke v izbranem terminu.

Predčasen prevzem je mogoč s potrditvijo pooblaščenega zaposlenega, če poslovalnica obratuje in je rezervacija še veljavna.

Zamuda je dovoljena največ 15 minut po koncu termina, če poslovalnica še obratuje.

### 13.6 Omejitve prevzema

Potrjevanje prevzema zahteva internetno povezavo z zalednim sistemom.

Potrjevanje prevzemov brez povezave in naknadna sinhronizacija nista predvidena.

Začetni koncept omogoča prevzem celotne rezervacije in ne predvideva delnega prevzema posameznih izdelkov.

## 14. Lokacijske funkcionalnosti

### 14.1 Pridobivanje lokacije

Aplikacija omogoča dva načina določanja lokacije:

- Samodejno pridobivanje trenutne lokacije naprave.
- Ročno izbiro lokacije uporabnika.

Ročna izbira lahko vključuje:

- Iskanje mesta.
- Iskanje naslova.
- Izbiro točke na zemljevidu.

Uporabnik lahko aplikacijo uporablja tudi brez dovoljenja za samodejno pridobivanje lokacije.

### 14.2 Geografsko iskanje ponudb

Uporabnik lahko išče ponudbe v svoji okolici ali na drugi izbrani lokaciji.

Privzeti iskalni radij znaša 5 km.

Uporabnik lahko spreminja iskalni radij v območju od 1 do 50 km.

Geografsko iskanje upošteva:

- Izbrano lokacijo.
- Iskalni radij.
- Izbrano kategorijo.
- Veljavnost ponudb.
- Razpoložljive filtre.
- Status poslovalnic.

### 14.3 Zemljevid

Aplikacija omogoča interaktiven pregled lokalnih ponudb na zemljevidu.

Zemljevid prikazuje:

- Izbrano oziroma trenutno lokacijo uporabnika.
- Lokacije poslovalnic.
- Poslovalnice z ustreznimi ponudbami.
- Informacije o promocijskih in rezervacijskih ponudbah.
- Približno oddaljenost poslovalnic.

Če ima poslovalnica več ustreznih ponudb, se prikaže en označevalnik poslovalnice, prek katerega uporabnik dostopa do pregleda teh ponudb.

Pri preklapljanju med seznamom in zemljevidom se ohranijo:

- Izbrana kategorija.
- Izbrana lokacija.
- Iskalni radij.
- Uporabljeni filtri.

### 14.4 Navigacija

Uporabnik lahko pridobi informacije o poti do izbrane poslovalnice.

Predvidene funkcionalnosti vključujejo:

- Predogled poti neposredno v aplikaciji.
- Prikaz dolžine poti.
- Prikaz predvidenega časa prihoda.
- Načrtovanje poti za hojo.
- Načrtovanje poti za vožnjo z avtomobilom.
- Odpiranje poti v zunanji navigacijski aplikaciji.

Pri prikazu razdalje razlikujemo med zračno razdaljo in dejansko dolžino poti.

Za geografske poizvedbe je predvidena uporaba razširitve PostGIS.

Za izračun poti je predvidena uporaba ustrezne zunanje navigacijske storitve.

### 14.5 Zasebnost lokacijskih podatkov

Aplikacija ne zahteva spremljanja lokacije v ozadju.

Lokacija se pridobiva samo med uporabo funkcionalnosti, ki jo potrebujejo.

Trenutna GPS-lokacija in zgodovina gibanja uporabnika se ne hranita trajno.

Zadnja ročno izbrana lokacija se lahko shrani lokalno na napravi.

## 15. Shranjene ponudbe in priljubljena podjetja

### 15.1 Shranjene ponudbe

Registrirani uporabnik lahko shrani promocijske in rezervacijske ponudbe.

Shranjevanje ponudbe:

- Ne predstavlja rezervacije.
- Ne vpliva na zalogo.
- Ne zagotavlja razpoložljivosti izdelkov.
- Omogoča poznejši dostop do ponudbe.

Uporabnik lahko kadar koli odstrani shranjeno ponudbo.

Potekle shranjene ponudbe se ohranijo v ločenem razdelku, dokler jih uporabnik ne odstrani.

### 15.2 Priljubljena podjetja

Uporabnik lahko podjetje doda med priljubljene.

Priljubljenost se določa na ravni podjetja in ne posamezne poslovalnice.

Uporabnik lahko:

- Pregleda priljubljena podjetja.
- Pregleda njihove aktualne ponudbe.
- Odstrani podjetje med priljubljenimi.
- Omogoči obvestila o njihovih novih ponudbah.

### 15.3 Sinhronizacija

Shranjene ponudbe in priljubljena podjetja se hranijo v povezavi z uporabniškim računom.

Podatki se sinhronizirajo med napravami.

### 15.4 Zasebnost uporabnikov

Ponudnikom je lahko dostopna agregirana statistika o številu shranjenih ponudb in priljubljenosti podjetja.

Ponudnik nima dostopa do osebnih podatkov uporabnikov samo zato, ker so shranili njegovo ponudbo ali podjetje dodali med priljubljene.

## 16. Personalizacija in uporabniški interesi

### 16.1 Dolgoročni interesi

Uporabnik lahko določi kategorije izdelkov, ki ga dolgoročno zanimajo.

Izbira interesov je neobvezna in se lahko ponudi ob registraciji ali pozneje v nastavitvah profila.

Uporabnik lahko:

- Izbere poljubno število kategorij.
- Dodaja nove interese.
- Odstranjuje obstoječe interese.
- Spreminja nastavitve personalizacije.
- Popolnoma izklopi personalizacijo.

### 16.2 Trenutni interes

Trenutni interes predstavlja kategorijo, ki jo uporabnik izbere ob začetku odkrivanja ponudb.

Trenutni interes je neodvisen od dolgoročnih interesov.

Dolgoročni interesi uporabniku ne omejujejo dostopa do drugih kategorij.

### 16.3 Personaliziran prikaz

Pri omogočeni personalizaciji se lahko uporabnikove izbrane kategorije prikažejo pred drugimi kategorijami.

Vse razpoložljive kategorije ostanejo dostopne.

Priporočanje ponudb lahko upošteva:

- Izrecno določene interese.
- Trenutno izbrano kategorijo.
- Izbrano lokacijo.
- Oddaljenost ponudnika.
- Priljubljena podjetja.
- Veljavnost in razpoložljivost ponudb.

### 16.4 Priporočilni sistem

Predviden je priporočilni sistem na podlagi pravil.

Za osnovno personalizacijo uporaba strojnega učenja ni potrebna.

Interesi se določajo na podlagi izrecnih uporabnikovih izbir in ne s samodejnim spremljanjem zgodovine klikov, iskanj, ogledov ali gibanja.

## 17. Obvestila

### 17.1 Kanali obveščanja

Predvideni so trije osnovni kanali:

- Obvestila znotraj aplikacije (in-app).
- Potisna obvestila na mobilnih napravah (push).
- E-poštna obvestila.

Uporabnik lahko določa vrste obvestil in želene kanale obveščanja.
### 17.2 Operativna obvestila za kupce

Predvidena obvestila vključujejo:

- Uspešno ustvarjeno rezervacijo.
- Potrditev rezervacije.
- Opomnik za prevzem.
- Preklic rezervacije s strani ponudnika.
- Uspešno izveden prevzem.
- Potek rezervacije.

Potrditev rezervacije je predvidena tudi prek e-pošte.

Pomembni dogodki rezervacije morajo biti dostopni znotraj aplikacije tudi takrat, ko ima uporabnik izklopljena push ali e-poštna obvestila.

### 17.3 Opomniki za prevzem

Predviden je samodejni opomnik eno uro pred začetkom termina prevzema.

Opomnik vsebuje potrebne informacije o rezervaciji, poslovalnici in času prevzema.

### 17.4 Promocijska obvestila

Uporabnik lahko omogoči obvestila o:

- Novih ponudbah iz svojih interesnih kategorij.
- Novih ponudbah priljubljenih podjetij.
- Skorajšnjem izteku shranjenih ponudb.
- Posebnih aktualnih ugodnostih.

Promocijska obvestila so privzeto izklopljena.

Uporabnik jih mora izrecno omogočiti in jih lahko kadar koli izklopi.

Predvidena omejitev je največ eno združeno promocijsko obvestilo dnevno.

### 17.5 Poslovna obvestila

Ponudniki in zaposleni lahko glede na pooblastila prejemajo obvestila o:

- Novih rezervacijah.
- Preklicanih rezervacijah.
- Neprevzetih rezervacijah.
- Nizki zalogi.
- Razprodanih ponudbah.
- Sprejetih povabilih zaposlenih.
- Spremenjenih poslovnih pooblastilih.
- Potrditvi podjetja.
- Zavrnitvi registracije podjetja.

Poslovna obvestila se posredujejo samo ustrezno pooblaščenim osebam.

### 17.6 Center za obvestila

**Stanje: implementirano.**

Uporabnik ima dostop do skupnega centra obvestil
znotraj osebnega profila.

Center omogoča:

- Pregled prejetih obvestil.
- Ločevanje prebranih in neprebranih obvestil.
- Označevanje posameznih in vseh obvestil kot prebranih.
- Prikaz števila neprebranih obvestil.
- Samodejno osveževanje prek Supabase Realtime.
- Postopno nalaganje starejših obvestil.
- Neposredno odpiranje poslovnih povabil in kupčevih rezervacij.
- Prikaz podrobnosti drugih vrst obvestil.

Vsak uporabnik lahko dostopa samo do svojih obvestil.

Podatki o prebranosti obvestil se hranijo v podatkovni
bazi in niso vezani samo na trenutno napravo.

Neposredno odpiranje drugih povezanih poslovnih
funkcionalnosti in ponudb se bo dopolnjevalo ob
implementaciji pripadajočih zaslonov.

### 17.7 Obveščanje na več napravah

Uporabnik lahko uporablja aplikacijo na več napravah.

Sistem mora omogočati upravljanje potisnih obvestil za posamezne naprave.

### 17.8 Zanesljivost obveščanja

Neuspešno pošiljanje e-poštnega ali push obvestila ne sme povzročiti razveljavitve uspešno ustvarjene rezervacije.

Sistem mora omogočati evidentiranje neuspelih poskusov pošiljanja, preprečevanje podvajanja in ustrezno ponovno pošiljanje, kadar je to potrebno.

Za avtomatizacijo obveščanja je predvidena uporaba Supabase Edge Functions, Supabase Cron in ustreznih zunanjih storitev.

## 18. Poslovna statistika

### 18.1 Poslovni pregled

Ponudnik lahko spremlja uspešnost svojih ponudb in rezervacij.

Predvideni kazalniki vključujejo:

- Število aktivnih ponudb.
- Skupno število rezervacij.
- Število rezerviranih izdelkov.
- Število prevzetih izdelkov.
- Število uspešnih prevzemov.
- Število preklicanih rezervacij.
- Število neprevzetih rezervacij.
- Delež uspešnih prevzemov.
- Delež neprevzetih rezervacij.
- Vrednost prevzetih rezervacij.
- Ocenjene prihranke kupcev.
- Število shranjenih ponudb.
- Število uporabnikov, ki spremljajo podjetje.

### 18.2 Filtriranje statistike

Ponudnik lahko statistiko filtrira glede na:

- Časovno obdobje.
- Podjetje.
- Poslovalnico.
- Posamezno ponudbo.

Dostop do poslovne statistike je odvisen od pooblastil uporabnika.

### 18.3 Prikaz statistike

Predvideni so:

- Številčni kazalniki.
- Preglednice.
- Grafični prikazi.
- Primerjave obdobij.
- Prikazi trendov.
- Pregledi uspešnosti ponudb.

Izvoz statistike ni predviden za začetno različico.

### 18.4 Omejitve statistike

Ker plačilo poteka neposredno pri ponudniku, BigDeal ne spremlja celotnega dejanskega finančnega prometa podjetja.

Vrednost prevzetih rezervacij predstavlja evidentirano vrednost rezerviranih in prevzetih izdelkov.

Sistem ne more neposredno ugotavljati števila nakupov, opravljenih na podlagi običajnih promocijskih ponudb.

BigDeal ne predstavlja računovodskega sistema.

## 19. Sledljivost poslovnih dejanj

### 19.1 Zgodovina dejavnosti

Sistem evidentira pomembna poslovna dejanja uporabnikov.

Predvidena dejanja vključujejo:

- Registracijo podjetja.
- Spremembe podatkov podjetja.
- Spremembe podatkov poslovalnice.
- Ustvarjanje in objavljanje ponudb.
- Spremembe cen.
- Spremembe zaloge.
- Deaktiviranje ponudb.
- Preklice rezervacij.
- Potrjevanje prevzemov.
- Povabila zaposlenih.
- Spremembe pooblastil.
- Odvzem poslovnega dostopa.
- Pomembna administratorska dejanja.

### 19.2 Podatki dogodka

Posamezen dogodek lahko vključuje:

- Identifikator dogodka.
- Uporabnika, ki je izvedel dejanje.
- Podjetje.
- Poslovalnico.
- Vrsto dejanja.
- Povezani poslovni objekt.
- Relevantne prejšnje vrednosti.
- Relevantne nove vrednosti.
- Datum in čas izvedbe.

Pri avtomatskih dogodkih uporabnik, ki je izvedel dejanje, ni nujno določen.

### 19.3 Dostop do zgodovine

Zgodovina poslovnih dejanj je dostopna:

- Lastnikom podjetja.
- Zaposlenim z namenskim pooblastilom.
- Ustrezno pooblaščenim administratorjem BigDeal.

Običajni uporabniki ne smejo ročno spreminjati ali brisati zapisov o poslovnih dejanjih.

### 19.4 Varovanje občutljivih podatkov

Zgodovina dejavnosti ne sme vsebovati:

- Gesel.
- Skrivnih ključev.
- Avtentikacijskih žetonov.
- Skrivnih prevzemnih kod.
- Nepotrebnih osebnih podatkov.

Zapisi nastajajo na zalednem sistemu in omogočajo preverjanje pomembnih poslovnih sprememb.

## 20. Administracija platforme

### 20.1 Administratorske pravice

Administratorji BigDeal imajo ločena sistemska pooblastila.

Administratorska pooblastila se ne pridobijo prek običajne registracije ali poslovnega članstva.

### 20.2 Upravljanje podjetij

Administrator lahko:

- Pregleda registrirana podjetja.
- Preveri uradne poslovne podatke.
- Preveri upravičenost do zastopanja.
- Potrdi registracijo podjetja.
- Zavrne registracijo podjetja.
- Navede razlog zavrnitve.
- Začasno omeji oziroma blokira poslovni dostop podjetja.

### 20.3 Upravljanje kategorij

Administrator lahko ustvarja, ureja, razvršča in deaktivira kategorije ter podkategorije.

### 20.4 Upravljanje ponudb

Administrator lahko pregleda in odstrani neustrezne, zavajajoče ali drugače nedovoljene ponudbe.

Pri odstranitvi ponudbe mora navesti razlog.

Odstranjevanje ponudbe mora ustrezno upoštevati obstoječe rezervacije in zgodovinske podatke.

### 20.5 Upravljanje uporabnikov

Administrator lahko začasno omeji ali blokira uporabniški račun v primeru utemeljene zlorabe platforme.

Pri blokadi mora biti evidentiran razlog.

Administrator nima dostopa do uporabniških gesel in ne sme samovoljno spreminjati zgodovine rezervacij.

### 20.6 Prijavljanje neustreznih ponudb

Uporabniki lahko prijavijo neustrezno ali zavajajočo ponudbo.

Prijava lahko vključuje:

- Povezano ponudbo.
- Razlog prijave.
- Dodatno pojasnilo.
- Datum prijave.
- Status obravnave.
- Rezultat administratorske obravnave.

Administrator lahko pregleda prijavo in sprejme ustrezen ukrep.

### 20.7 Administratorski portal

Dolgoročno je predvidena ločena spletna aplikacija za administratorje BigDeal.

Portal omogoča:

- Upravljanje podjetij.
- Preverjanje registracij.
- Upravljanje kategorij.
- Obravnavo prijav.
- Moderiranje ponudb.
- Upravljanje blokad uporabnikov in podjetij.
- Pregled statistike platforme.
- Pregled pomembnih poslovnih in administratorskih dogodkov.

Administratorski portal uporablja isti zaledni sistem kot mobilna aplikacija, pri čemer so dostopi strogo ločeni glede na pooblastila.

## 21. Tehnološka zasnova

### 21.1 Mobilna aplikacija

Mobilna aplikacija temelji na tehnologijah:

- React Native.
- Expo.
- TypeScript.
- Expo Router.

Programska koda je organizirana po funkcionalnih sklopih (feature-based architecture).

### 21.2 Zaledni sistem

Za zaledni sistem je izbrana platforma Supabase kot Backend as a Service (BaaS).

Predvidene komponente vključujejo:

- Supabase PostgreSQL za podatkovno bazo.
- Supabase Auth za avtentikacijo.
- Supabase Storage za shranjevanje fotografij.
- Row Level Security za nadzor dostopa.
- PostgreSQL Functions (RPC) za poslovne operacije.
- PostGIS za geografske poizvedbe.
- Supabase Edge Functions za dodatno logiko in integracije.
- Supabase Cron za časovno načrtovane operacije.
- Supabase Realtime po potrebi za sprotne posodobitve.

Samostojen Spring Boot strežnik ni predviden.

Za razvoj uporabljamo brezplačni paket Supabase, pri čemer se lahko infrastruktura pozneje prilagodi dejanskemu obsegu uporabe.

### 21.3 Zunanje storitve

Glede na potrebe aplikacije so predvidene zunanje storitve za:

- Prikaz zemljevidov.
- Geokodiranje naslovov.
- Izračun navigacijskih poti.
- Pošiljanje e-poštnih obvestil.
- Potisna obvestila prek Expo.
- Morebitno preverjanje poslovnih subjektov.

Konkretni ponudniki storitev se določijo med implementacijo ob upoštevanju tehničnih zahtev, stroškov, licenc in omejitev uporabe.

### 21.4 Razvojno okolje

Za razvoj zalednega sistema uporabljamo:

- Supabase CLI.
- Docker Desktop.
- Lokalno razvojno okolje Supabase.
- Skupni oblačni projekt Supabase.
- Git in GitHub.

Podatkovno shemo in njene spremembe upravljamo prek verzioniranih SQL migracij.

Lokalno okolje je namenjeno razvoju in testiranju, oblačno okolje pa skupni integraciji sistema.

## 22. Varnost in integriteta podatkov

Sistem mora zagotavljati varno in pravilno izvajanje vseh poslovnih operacij.

Ključna varnostna načela vključujejo:

- Preverjanje identitete uporabnikov.
- Preverjanje poslovnih pooblastil.
- Ločevanje podatkov posameznih podjetij.
- Omejevanje dostopa do poslovalnic.
- Uporabo Row Level Security politik.
- Nadzor dostopa do fotografij in drugih datotek.
- Preprečevanje nepooblaščenega spreminjanja podatkov.
- Preprečevanje nepooblaščenega pridobivanja pooblastil.
- Transakcijsko varno rezerviranje izdelkov.
- Preprečevanje prekoračitve zaloge.
- Preprečevanje večkratnega preklica iste rezervacije.
- Preprečevanje večkratne uporabe QR-kod.
- Ohranjanje dogovorjenih cen rezervacij.
- Zanesljivo obravnavo sočasnih zahtev.
- Preprečevanje podvajanja rezervacij ob ponavljanju iste zahteve.
- Omejevanje ponavljajočih se neuspešnih preverjanj prevzemnih kod.
- Evidentiranje pomembnih poslovnih dejanj.
- Varno upravljanje skrivnosti in dostopnih ključev.

Kritična poslovna pravila se preverjajo na zalednem sistemu in ne izključno v uporabniškem vmesniku.

Mobilna aplikacija ne sme neposredno izvajati nezaščitenih sprememb zaloge, statusov rezervacij ali poslovnih pooblastil.

Skrivni zaledni ključi ne smejo biti vključeni v mobilno aplikacijo ali javno dostopni Git repozitorij.

## 23. Zasebnost in osebni podatki

Aplikacija zbira samo podatke, ki so potrebni za zagotavljanje predvidenih funkcionalnosti.

Predvidena načela vključujejo:

- Omejevanje zbiranja osebnih podatkov.
- Varovanje uporabniških profilov.
- Varovanje zgodovine rezervacij.
- Izrecno omogočanje promocijskih obvestil.
- Možnost izklopa personalizacije.
- Možnost urejanja osebnih podatkov.
- Možnost zahteve za izbris uporabniškega računa.
- Izbris oziroma anonimizacijo osebnih podatkov.
- Ohranjanje nujno potrebnih zgodovinskih podatkov, kadar za to obstaja ustrezna pravna podlaga.
- Preprečevanje nepotrebnega razkrivanja osebnih podatkov ponudnikom.
- Izogibanje trajnemu spremljanju lokacije uporabnika.

Dostop do osebnih podatkov je odvisen od namena posamezne funkcionalnosti in uporabnikovih pooblastil.

## 24. Nefunkcionalne zahteve

### 24.1 Uporabnost

Aplikacija mora omogočati:

- Pregleden in intuitiven uporabniški vmesnik.
- Enostavno navigacijo.
- Hitro odkrivanje ponudb.
- Razumljiv postopek rezerviranja.
- Hiter dostop do poslovnih dejanj.
- Jasno prikazovanje statusov in napak.
- Ustrezno povratno informacijo po izvedenih dejanjih.

### 24.2 Zanesljivost

Sistem mora zagotavljati pravilno delovanje tudi pri:

- Sočasnih rezervacijah.
- Prekinitvah internetne povezave.
- Ponavljanju zahtev.
- Neuspešnem pošiljanju obvestil.
- Poteku ponudb in rezervacij.
- Spremembah poslovnih pooblastil.
- Napačnih ali neveljavnih uporabniških vnosih.

### 24.3 Zmogljivost

Sistem mora omogočati učinkovito:

- Iskanje ponudb.
- Filtriranje po kategorijah.
- Geografsko iskanje.
- Pridobivanje podatkov rezervacij.
- Upravljanje zaloge.
- Nalaganje fotografij.

Podatki se pridobivajo glede na potrebe posameznega uporabniškega vmesnika.

### 24.4 Razširljivost

Arhitektura mora omogočati postopno vključevanje novih funkcionalnosti.

Predvidene so možnosti razširitve na:

- Več podjetij.
- Več poslovalnic.
- Večje število uporabnikov.
- Nove kategorije izdelkov.
- Dodatne načine obveščanja.
- Naprednejšo personalizacijo.
- Zunanje integracije.
- Dodatne poslovne funkcionalnosti.

### 24.5 Vzdrževanje

Razvoj temelji na:

- Modularni programski arhitekturi.
- Jasno določenih odgovornostih komponent.
- Verziranih spremembah podatkovne baze.
- Dosledni tipizaciji.
- Avtomatiziranem testiranju.
- Pregledovanju sprememb prek Pull Requestov.
- Sprotni kontroli kakovosti programske kode.

## 25. Meje sistema

BigDeal je namenjen lokalnim ponudbam fizičnih izdelkov in rezerviranju izdelkov za osebni prevzem.

V trenutni viziji niso predvideni:

- Spletno plačevanje.
- Obdelava plačilnih kartic.
- Dostava izdelkov.
- Nakupovalna košarica za več ponudnikov.
- Rezerviranje storitev.
- Klasična spletna trgovina.
- Integracija z blagajniškimi sistemi.
- Samostojen računovodski sistem.
- Neposredno spremljanje celotne prodaje ponudnika.
- Trajno spremljanje gibanja uporabnikov.

Plačilo poteka neposredno pri ponudniku.

Aplikacija omogoča odkrivanje ugodnosti, organizacijo rezervacij in preverjanje prevzemov, ne nadomešča pa blagajniškega ali računovodskega sistema.

## 26. Predvideni celoviti uporabniški scenariji

### 26.1 Odkrivanje promocijske ponudbe

1. Uporabnik odpre aplikacijo.
2. Izbere kategorijo izdelkov.
3. Določi lokacijo in iskalni radij.
4. Pregleda aktualne ponudbe.
5. Izbere promocijsko ponudbo.
6. Pregleda pogoje in veljavnost akcije.
7. Poišče pot do poslovalnice.
8. Obišče ponudnika in opravi nakup.

### 26.2 Rezerviranje in prevzem izdelkov

1. Uporabnik poišče rezervacijsko ponudbo.
2. Pregleda razpoložljivo količino.
3. Izbere količino izdelkov in termin.
4. Potrdi rezervacijo.
5. Sistem preveri poslovne pogoje.
6. Sistem ustvari rezervacijo in QR-kodo.
7. Uporabnik prejme potrditev rezervacije.
8. Uporabnik prejme opomnik za prevzem.
9. Uporabnik obišče poslovalnico.
10. Zaposleni skenira QR-kodo.
11. Sistem preveri rezervacijo.
12. Kupec plača izdelke pri ponudniku.
13. Zaposleni potrdi prevzem.
14. Sistem posodobi rezervacijo in zalogo.

### 26.3 Registracija in aktivacija podjetja

1. Uporabnik ustvari osebni račun.
2. Registrira podjetje.
3. Vnese uradne poslovne podatke.
4. Doda poslovalnico.
5. Administrator preveri podjetje.
6. Administrator potrdi registracijo.
7. Lastnik pridobi dostop do poslovnih funkcionalnosti.
8. Lastnik začne objavljati ponudbe.

### 26.4 Dodajanje zaposlenega

1. Lastnik odpre upravljanje ekipe.
2. Vnese e-poštni naslov zaposlenega.
3. Določi poslovna pooblastila.
4. Določi dostop do poslovalnic.
5. Sistem pošlje povabilo.
6. Zaposleni sprejme povabilo.
7. Sistem aktivira poslovno članstvo.
8. Zaposleni pridobi dostop do dovoljenih funkcionalnosti.

### 26.5 Objavljanje ponudbe

1. Pooblaščeni uporabnik izbere ustvarjanje ponudbe.
2. Izbere vrsto ponudbe.
3. Izbere kategorijo.
4. Vnese podatke in fotografije.
5. Določi ceno oziroma popust.
6. Izbere poslovalnico oziroma poslovalnice.
7. Pri rezervacijski ponudbi določi zalogo in termine.
8. Določi obdobje veljavnosti.
9. Objavi ponudbo ali načrtuje njeno objavo.
10. Ponudba postane dostopna kupcem.

### 26.6 Upravljanje poslovnih rezultatov

1. Pooblaščeni uporabnik odpre poslovni pregled.
2. Izbere podjetje oziroma poslovalnico.
3. Izbere časovno obdobje.
4. Pregleda statistiko ponudb in rezervacij.
5. Na podlagi rezultatov prilagodi prihodnje ponudbe.

## 27. Razvoj in nadaljnje nadgradnje

Funkcionalnosti, predstavljene v tem dokumentu, predstavljajo dolgoročno vizijo aplikacije BigDeal.

Njihova implementacija bo potekala postopoma.

Pri določanju prioritet upoštevamo:

- Dodano vrednost za kupce.
- Dodano vrednost za ponudnike.
- Zahtevnost implementacije.
- Razpoložljiv čas razvojne ekipe.
- Tehnične odvisnosti.
- Varnost in zanesljivost.
- Omejitve uporabljene infrastrukture.
- Rezultate testiranja in povratne informacije uporabnikov.

Podatkovnih struktur in poslovne logike za prihodnje funkcionalnosti ne implementiramo vnaprej, če jih trenutna različica aplikacije še ne potrebuje.

Začetna različica in prioritete razvoja so podrobneje določene v dokumentu [Načrt razvoja](07-nacrt-razvoja.md).

Podrobnosti, ki še zahtevajo dodatno tehnično ali poslovno opredelitev, se določijo ob implementaciji ustreznega funkcionalnega sklopa.

## 28. Povezana dokumentacija

- [Opis projekta](01-opis-projekta.md)
- [Ključni uporabniški scenariji](02-uporabniski-scenariji.md)
- [Arhitektura sistema](03-arhitektura.md)
- [Podatkovni model](04-podatkovni-model.md)
- [Pravila razvoja](05-pravila-razvoja.md)
- [Uporabniška izkušnja in navigacija](06-ux-navigacija.md)
- [Načrt razvoja](07-nacrt-razvoja.md)

---

Dokument predstavlja celotno načrtovano vizijo aplikacije BigDeal in zbirko funkcionalnih zahtev za njen dolgoročni razvoj.

Posamezne funkcionalnosti se lahko dopolnjujejo, prilagajajo ali prestavljajo v prihodnje različice glede na razvojne potrebe.

Obseg posamezne različice aplikacije je določen ločeno od celotne vizije sistema.