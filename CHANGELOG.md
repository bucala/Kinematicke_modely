# História zmien

## 2.10.0 · jednoduchý a profesionálny režim

- **Dva režimy ovládania:** prepínač **Jednoduchý / Profesionálny** nad plátnom nahrádza Základné a Pokročilé ovládanie. Jednoduchý je predvolený a ukazuje iba bežné nástroje. Profesionálny ponecháva všetky nástroje, presné hodnoty a výber typu väzby.
- **Spájanie ťahaním:** v jednoduchom režime sa bod po pustení na iný bod, stred alebo dráhu hneď spojí. Malý panel pri spoji zmení typ, vyberie iný bod alebo spoj zruší. Presun aj spojenie tvoria jeden krok Späť.
- **Gestá v oboch režimoch:** Shift + ťahanie potiahne spojovaciu čiaru k inému dielu a voľný diel k nemu prisunie; Ctrl + ťahanie presúva kópiu; Alt + ťahanie vypne prichytávanie. Shift + klik a Ctrl + klik fungujú ako doteraz.
- **Kontextové ponuky:** položka **Spojiť s…** ponúka najbližšie diely. Jednoduchý režim má krátku ponuku, zvyšok je pod **Viac…**. Typ väzby sa mení priamo v jej ponuke vrátane pevného spojenia.
- **Jeden projekt vo dvoch kartách:** uloženie už neprepíše novšiu verziu z inej karty. Aplikácia ponúkne uloženie kópie, otvorenie novšej verzie alebo prepísanie. Karta bez zmien novšiu verziu prevezme sama.
- **Plné úložisko:** pri 20 projektoch hlavička a hlásenie uvedú dôvod, prečo sa nový projekt neuložil.
- **Pohyb zo síl:** kyvadlo bez tlmenia a trenia si zachová energiu; predtým po 10 s zostalo 74 až 83 %.
- **Čitateľnosť:** texty rozhrania majú aspoň 10 px, opravený kontrast v Projektoch a odkaz na preskočenie obsahu v tmavých témach, výrazný aktívny režim. V Simulácii sa knižnica prvkov skryje.
- **Výkon:** kulisy sa kreslia z bodov, kde sa krivka naozaj ohýba, takže dvojitá zásuvka prekresľuje zlomok pôvodného zápisu.
- **Náhľad pull requestov na Cloudflare:** wrangler pred nahratím sám zostaví `dist/`. Bez neho náhľad vetvy zlyhával na chýbajúcom priečinku.

## 2.9.3 · stiahnutie modelu krytu

- Ponuka **Projekty** umožňuje stiahnuť samostatný model krytu s pohyblivou kulisou a pevným čapom. Súbor `.kinmo` je súčasťou statickej aplikácie a zdrojového ZIP.
- Pri jednom pevnom čape a pohyblivej kulise je predvolený režim **Posúvať aj otáčať**. Bod uchopenia sleduje kurzor v dosahu drážky a zároveň mení posuv aj natočenie. Samostatný posuv a otáčanie zostávajú v ponuke.

## 2.9.2 · posuv a otáčanie na čape

- Výber čapu, kontextová ponuka a vlastnosti ponúknu **Čap do kulisy…** pre priamu aj zakrivenú dráhu. Otočný spoj na koniec tej istej kulisy sa nahradí jednou väzbou na celú dráhu. Zmena už priradenej dráhy upraví existujúcu väzbu. Ostatné uloženia zostávajú aktívne a zmenu možno vrátiť krokom Späť.
- Pri spojení sa voľný čap alebo voľná zostava usadí na najbližší bod dráhy bez zmeny natočenia. Pri pohyblivej kulise na pevnom čape ponúka Simulácia samostatný posuv a otáčanie bez motora. Pri blokovaní zobrazuje príčinu a zachová poslednú platnú polohu.
- Pridaná regresia v Chromium, ktorá vloží čap, konvertuje otočnú väzbu a ťahaním overí obidva pohyby.

## 2.9.1 · priama kulisa a ručné otáčanie na čape

- Krajné polohy tvarového telesa zobrazujú skutočný obrys a vynechajú zhodnú polohu. Odstránená čiara medzi bodmi A a B pripomínala drážku.
- Samostatná a pripojená kulisa je štandardne nad telesom a dá sa vybrať kliknutím v šírke drážky. Voľná zostava sa dá v Simulácii ručne otočiť na pevnom otočnom čape.
- Priama kulisa pridáva nastaviteľné priame úseky s dotyčnicovým prechodom, uhlom a rádiusom. Rozmery sa ukladajú v `.kinmo`.

## 2.9.0 · tvarové telesá a pevné dráhy

- Nová položka Tvarové teleso: bodové kreslenie uzavretého obrysu s náhľadom, krokom 45°, dokončením cez Enter/prvý bod, lokálnym vrátením bodu a zrušením bez zásahu do projektu. Validácia 3–64 vrcholov, editácia obrysu a vloženie vrcholu cez pravé tlačidlo; natívny/CAD prenos využíva existujúce tuhé panely.
- Sprievodca pripojením dráhy k telesu: zachovanie polohy alebo A kulisy na A/B/C telesa, lokálny posun X/Y a relatívny uhol, bez prevzatia pôvodného stojana. Opravený výber nosiča pri zoskupení voľného telesa s kulisou; voliteľné uvoľnenie zámkov a ich obnova po rozpojení. Vonkajšie väzby zostávajú aktívne.
- Pohyblivosť tuhej časti alebo zostavy na jednom mieste: skutočne voľná kulisa v riešiči, analýze voľnosti aj dynamike; voliteľné odpojenie vonkajších väzieb, zachovanie vnútorných spojov a jeden krok Späť. Podporované sú aj voľné zostavy viacerých kulís. Staršie projekty zachovávajú implicitne pevné vedenia.
- Oddelené presúvanie telesa a úprava jeho tvaru. Konštantná obrazovková veľkosť uchopovačov, väčšie zásahové plochy, presun celého nosiča pri výbere člena a umiestnenie mimo okrajov a prekryvných líšt. Ctrl+klik otvára pomenovaný výber prekrytých telies/dráh a bodov/väzieb.
- Ctrl+Shift+ťahanie otáča celú zostavu; Ctrl+klik a Shift+klik zachovávajú prepínanie a viacnásobný výber. Shift/Ctrl+pravý klik sprístupňuje pracovnú plochu alebo nosič. Kontextové ponuky pribudli do hlavičky, knižnice, uložených projektov, inšpektora, prehrávania, profilu a analýzy; natívna práca s textom zostáva dostupná.
- Rozšírený prehľad skratiek, lokalizácia EN/DE a regresie skutočným ukazovateľom pre kreslenie, pohyb, otočenie a rozpojenie.

## 2.8.0 · 2026-12-12: spoločná mechanická kontrola a potvrdené ukladanie

- Jednotný geometrický graf pre šablóny a vlastné projekty. Nezávislá kontrola tuhosti, pevných montáží a spojov v celom cykle; numerické voľnosti z fyzických väzieb aj v HTML/PDF reporte. Kľukový model dopĺňa explicitnú dráhu vedenia. Šuflík priznáva jednu neurčenú súradnicu opory, kryt dva ručné vstupy.
- Ukladanie cez IndexedDB sa potvrdzuje až po transakcii. Poradie zápisov, kontrola revízie pri prepnutí projektu, bezpečný Magic Finish, obnova denníka aj bez lokálnej značky a export konfliktnej zálohy.
- Prázdny editor má viditeľné klávesnicové vstupy pre šablóny, Magic import a prvé rameno. Hlavička označuje Projekty a stav uloženia oznamuje cez živý prístupný text. Nové ovládanie je preložené do EN/DE.

## 2.7.1 · 2026-12-11: zachovanie AI pôvodu po dokončení

- Dokončenie Magic importu zachová AI pôvod a všetky nejasnosti návrhu. Prenášajú sa cez uloženie/načítanie `.kinmo` a zobrazujú sa v Analýze.

## 2.7.0 · 2026-12-11: funkčné celky krytu a AI cyklus Magic importu

- Opravené vlastníctvo kulisy: nepohyblivý plech s drážkou J, pohyblivý kryt a čap pripojený ku krytu. Skutočné ťahanie čapu a otáčanie krytu, dva ručné vstupy, geometricky verná voľná kópia a prevod starších pripravených projektov bez straty ID/rozmerov/vlastných prvkov.
- Analýza krytu rozlišuje dve ručné súradnice a kontrolu geometrie od nezávislého overenia mobility či síl. Základné rozmery sú oddelené od podrobností vedenia.
- Lokálny Generátor promptov v Magic importe: obraz, kalibrácia, poznámky a kandidáti → prompt pre externú AI → KINMO-MAGIC 1 JSON → náhľad → potvrdenie rolí a spojov → skúška pohybu → vloženie. Podporuje súbor aj vložený text, bezpečné odmietnutie chybných údajov a jeden krok Späť/Znova vrátane mierky.
- Zdokumentovaná analýza ôsmich pracovných krokov aplikácie s aktuálnymi snímkami a prioritami P0–P2. Formát AI má JSON Schema, platný príklad a návod.

## 2.6.0 · 2026-12-11: kryt displeja ovládacieho panelu

- Nový samostatný pripravený model podľa troch dodaných CAD pohľadov, dostupný vedľa dvojito sklopeného šuflíka. Kryt s pevnou drážkou J sleduje čap na nepohyblivom paneli a preklopí sa o 180°. Tri hlavné polohy, prehrávanie a časová os otvorenia 0–100 %.
- Rozmery, drážka, čap a displej sú nastaviteľné; obe poradia ručného ovládania majú hladký prechod fáz. Zmena má jeden krok Späť a neplatné rozmery ani zastarané potvrdenie model neprepíšu.
- Samostatné ukladanie, duplikovanie, natívny export/import a geometrická voľná kópia s drážkou pevne na kryte. CAD export obsahuje obrys krytu aj skutočnú drážku. Percentuálny postup sa nezamieňa za lineárny zdvih alebo silový pohon.
- Rozmery sú odhadové. Poradie pohybov volí operátor; jeden čap v drážke sám mechanickú postupnosť neurčuje. Schéma troch polôh je odvodená z modelu a označená ako odhad.

## 2.5.1 · 2026-12-11: presné kalibračné body v Magic importe

- Opravené posunutie bodov A/B pri výbere mierky obrázka po zoome alebo posune plátna. Magic import neukladal aktuálny vykreslený pohľad a neukončoval dočasnú CSS transformáciu; následné kliknutie sa tak prepočítalo podľa iného zobrazenia než obrázok.
- Bežná scéna aj obrázok teraz používajú spoločné potvrdenie pohľadu. Zruší čakajúce prekreslenie, dokončí gesto a zosúladí SVG `viewBox` s prevodom súradníc ešte pred vykreslením bodov. Platí aj pri kliknutí počas zoomu, opakovanom výbere A/B a zmene veľkosti okna.
- Prehliadačové regresie načítajú skutočný PNG cez vstup pre súbor a overujú polohu A/B myšou aj dotykom, zoom, posun, zmenu rozmerov okna a potvrdenie mierky 500 mm bez úpravy mechanizmu.

## Súčasť 2.5.1: jednoduchšie rozhranie, režimy a tmavé témy

- **Režimy namiesto jednej preplnenej lišty:** nástroje nad plátnom sa menia podľa režimu. **Návrh** (predtým Úprava geometrie) ukáže Zostavy, Voľnosť a Skúšobný pohyb; **Simulácia** Fázy pohybu, Pohyb zo síl, Prečo sa nehýbe? a ponuku Poloha; **Analýza** ostáva samostatnou kartou. Zriedkavé nástroje sú v jednej ponuke **Viac** iba v pokročilom ovládaní (predtým Ďalšie nástroje so 13 položkami v každom režime).
- **Projekty bez duplicít:** karta **Aktuálny projekt** má Premenovať, Duplikovať a Verzie (predtým samostatné tlačidlá Duplikovať aktuálny a Premenovať aktuálny popri ikone kopírovania pri projekte). **Nový prázdny projekt** nahrádza kartu Vlastný mechanizmus, **Otvoriť súbor** tlačidlo Importovať.
- **Zostavy na jednom mieste:** pripravené zostavy a vlastné podzostavy sú dve karty jedného okna **Zostavy** (predtým Zostavy nad plátnom a Vlastné podzostavy v projektoch).
- **Verzie na jednom mieste:** okno **Verzie** obsahuje pomenované verzie aj automatické zálohy (predtým Pomenované verzie v projektoch a Automatické verzie v Ďalších nástrojoch).
- **Panel prvkov:** okno Pridať prvok do modelu zrušené, lebo opakovalo knižnicu v paneli. Každá karta prvku má viditeľné tlačidlo **+**; kliknutie pridá prvok do stredu plátna, potiahnutie na zvolené miesto. Popisy pod názvami sú v bublinke. Tlačidlo v hornej lište **skryje celý panel** a plátno sa zväčší; voľba sa pamätá. Na mobile panel ostáva vysúvací.
- Menej textov na plátne: bez nadpisov KINEMATICKÝ MODEL a Bočný pohľad · Rovinný mechanizmus.
- **Tri nové tmavé témy:** Graphite & Amber, Forest Night a Midnight Violet (spolu so svetlými 8 tém, 4 tmavé). Tmavé témy zdieľajú tmavé stavové farby; kontrast textu je overený testom (≥ 4,5 : 1).

## Súčasť 2.5.1: webové nasadenie bez R2

- Nasadenie na Cloudflare zlyhávalo pri vytváraní verzie Workeru s chybou R2 10136 (R2 nie je v účte aktivované), hoci testy a build prešli. `wrangler.toml` už nepripája R2 bucket `kinematika-releases`; webová aplikácia ho nepotrebuje a Worker na adresy sťahovania natívnych balíkov odpovie „Release not published yet“. Postup na opätovné zapojenie po aktivácii R2 je v `DEPLOYMENT.md`.

## Súčasť 2.5.1: spoľahlivejší riešič a druhy problémov polohy

- **Newtonov krok v riešiči vlastných modelov:** ak postupná projekcia väzieb po 20 prechodoch nekonverguje, prevezme Levenberg–Marquardt nad tými istými rovnicami väzieb (otočné, posuvné, kulisy, vačky, limity, vozíky vedení). Reťaz 16 štvorkĺbov sa doteraz hlásila ako zablokovaná s odchýlkou 0,17 mm; teraz sa vyrieši presne. Jedna poloha trvá 6–15 ms namiesto 35–50 ms a 61 vzoriek 0,34 s namiesto 2,6 s. Kľuka ako vlastný model 0,45 ms namiesto 1,8 ms na polohu.
- **Druh problému polohy:** výsledok riešenia rozlišuje nemožnú polohu (nesplniteľná väzba, doraz, chybná geometria) od kolízie. Nová voľba **Kolízia zastaví pohyb** v nastaveniach simulácie (predvolene zapnutá); po vypnutí sa kolízia iba vyznačí a pohyb pokračuje. Stav plátna ukáže „Kolízia zastavila pohyb“ alebo „Kolízia · pohyb pokračuje“.
- **Ťahanie poháňaného mechanizmu za diel** sleduje mechanizmus od aktuálnej polohy (Gauss–Newton na dráhe ťahaného bodu) namiesto prehľadávania celého rozsahu. Na štvorkĺbe s plnou otáčkou, kde koniec vahadla prejde každou polohou dvakrát, doterajšie hľadanie pri 150 pohyboch myši preskočilo 61-krát; teraz poloha plynule sleduje kurzor a zmení smer iba v úvrati. Namiesto 79 riešení na pohyb stačí 3–6 (šablóny 0,07–0,17 ms na pohyb). Na inú polohu mechanizmu prejde iba vtedy, keď je kurzor viac ako 40 px od dráhy a iná poloha je zreteľne bližšie; vtedy hľadá v hotových vzorkách bez ďalších výpočtov.
- **Kolízie podľa tvaru dielov:** rameno ako úsečka s hrúbkou, doska ako obdĺžnik, obrysy, rám s obrysom a vačka ako polygóny; kolízia je prekrytie hlbšie ako 0,5 mm. Teraz sa zachytí prekrytie hrubých ramien, dosky cez seba, rameno v obryse rámu a kríženie pri konci ramena, ktoré stará kontrola osí nevidela. Vynechajú sa diely spojené kĺbom alebo spoločným čapom, nosné telesá, pevné zostavy, rôzne roviny, kulisy, vedenia, čapy, pružiny, piesty, motor s krytom a rám nakreslený iba ako čiara. Diel s obrysom, ktorý sa prekrýva už v nakreslenej polohe, sa berie ako vrstva nad iným dielom a kolíziu hlási až prekrytie vzniknuté pohybom; vo voľnej kópii dvojitého šuflíka dostane rám zásuvky vlastnú rovinu, lebo kovanie sedí na jeho boku. Viacriadkové texty (napríklad zoznam hlásení v stave plátna) sa prekladajú po riadkoch. Na šablónach, zostavách z knižnice a modeloch z kontrol v prehliadači nepribudla žiadna falošná kolízia; čas riešenia sa merateľne nezmenil.
- **Dynamika voľných dielov aj bez pružín:** kyvadlo, padajúca klapka alebo páka s protizávažím sa simulujú iba s gravitáciou. Takéto diely sa po kroku premietajú na väzby podľa hmotnosti a momentu zotrvačnosti okolo ťažiska (polohová dynamika); predtým projekcia vrátila diel posunom a kyvadlo stálo. Perióda voľného kyvadla sa od teórie líši o 0,08 % (10°) a 0,12 % (45°); numerické tlmenie uberie asi 0,7 % amplitúdy na kmit. Úplne voľný diel bez uloženia dynamika naďalej odmietne. Tlačidlo **Pohyb zo síl** sa ukáže aj pri modeli bez pohonu s uloženými dielmi s hmotnosťou. Pružinové zostavy používajú projekciu ako doteraz (energia ramena so ťažnou pružinou je rovnaká).
- **Implicitné tlmenie čapov a uzlov:** tlmenie pružín a celkové tlmenie sa pre diely bez natočenia počíta implicitne, takže ich krok už neobmedzuje tlmenie, iba tuhosť. Ľahký čap s tlmenou pružinou: krok 0,89 ms namiesto 0,20 ms, výpočet 2 s pohybu za polovičný čas.
- **Úvrate:** ak odhad stupňov voľnosti ukáže súradnicu navyše iba v aktuálnej polohe pohonu, nie kúsok vedľa, aplikácia ju pomenuje ako úvrať (singulárnu polohu) namiesto rady doplniť uloženie. Skúšobný pohyb, dynamika aj overenie motora sa v úvrati spustia.
- **Tolerancia väzieb** je nastavenie simulácie (predvolene 0,05 mm a 0,05°, povolené 0,001–5). Riešič, diagnostika väzieb aj stav plátna ju používajú; vzorky pohybu sa pri jej zmene prepočítajú.
- **Úložisko projektov s IndexedDB:** každé uloženie sa zálohuje do IndexedDB. Keď je `localStorage` plné, projekty prevezme IndexedDB (v `localStorage` zostane značka, pôvodný obsah sa nahradí až po potvrdenom zápise) a pri štarte sa posledný projekt otvorí odtiaľ. Kontrola v prehliadači to overuje simulovaným plným úložiskom.
- Nové testy: reťaz 16 štvorkĺbov (so starým riešičom zlyhá), kolízia podľa nastavenia vs. nesplniteľná väzba, plynulé ťahanie za vahadlo štvorkĺbu, desať prípadov kolízií podľa tvaru, perióda voľného kyvadla a implicitné tlmenie čapu (oba so starou fyzikou zlyhajú); v prehliadači kyvadlo bez pohonu po zapnutí pohybu zo síl.

## Súčasť 2.5.1: motor s vačkou, poradie zobrazenia, plynulý zoom a návrat pružiny

- **Oprava – vačka na motore sa neotáčala:** pri spájaní dielu so stredom motora bola prvou ponukou stred krytu (ten sa neotáča) a v režime Montáž boli body hriadeľa skryté. Teraz sa pri spájaní ukážu body krytu aj hriadeľa a vačka, rameno či doska sa pripojí na os hriadeľa pevným spojením, takže sa otáča s motorom. Rám a vedenie sa naďalej pripájajú na kryt.
- **Výstup motora:** iba hriadeľ (bod A, bez páky) alebo hriadeľ s pákou (body A a B) – v ponuke motora aj v jeho parametroch. Prepnutie na iba hriadeľ odmietne, ak sú na páke väzby.
- **Poradie zobrazenia:** v ponuke telesa **Poloha a poradie zobrazenia** (navrch, o úroveň dopredu, o úroveň dozadu, naspodok) a skratky Ctrl + ] / Ctrl + [ (so Shift navrch / naspodok). Poradie sa ukladá v projekte a pri prekrytých telesách sa vyberá to vrchné. Kryt motora je predvolene za dielmi na hriadeli.
- **Plynulý zoom a posun:** počas gesta kolieskom, trackpadom alebo pravým tlačidlom sa nakreslený obraz iba zväčšuje a posúva na grafickej karte; ostré prekreslenie príde, keď gesto na chvíľu ustane. Bod pod kurzorom ostáva presný. Pri 4× spomalenom CPU zoom 60 snímok/s namiesto 54 a bez výpadkov aj s pružinami, piestmi a kulisou.
- **Plynulý návrat pružiny po pustení čapu:** ľahký čap s tlmenou pružinou potreboval kroky 25 µs, teda 2 449 krokov a 4 898 riešení mechanizmu na snímok; snímok trval 0,2–0,3 s. Krok tlmenia má teraz rezervu 2,5× namiesto 20×, sily na začiatku kroku využijú polohu z predchádzajúceho kroku a fyzika má na snímok rozpočet 9 ms (ak ho nestihne, pohyb sa mierne spomalí a údaj dynamiky to ukáže). Návrat ide v reálnom čase pri 60 snímkach/s.
- Krivka kulisy sa pri riešení neprepočítava z Bézierových bodov, kým sa jej tvar nezmení.

## Súčasť 2.5.1: plynulá animácia, zoom a ťahanie

Merané na modeli s pružinou, čapom v kulise a motorom pri 4× spomalenom CPU (bežný notebook):

| | Pred | Po |
|---|---|---|
| Zoom kolieskom | 34 snímok/s, 95 % pod 117 ms | 54 snímok/s, 95 % pod 33 ms |
| Ťahanie čapu | 25 snímok/s, 95 % pod 150 ms, výpadky do 367 ms | 41 snímok/s, 95 % pod 50 ms |
| Ťahanie v pohybe zo síl | 32 snímok/s, 95 % pod 117 ms | 46 snímok/s, 95 % pod 50 ms |
| Zapnutie pohybu zo síl / zmena modelu | 1076 ms | 120 ms |

- **Scéna po častiach:** každý diel, väzba a skupina uzlov je samostatná časť plátna. Prepíšu sa iba časti, ktoré sa zmenili, takže pri zoome alebo pohybe jedného dielu prehliadač neprekresľuje celý mechanizmus.
- **Zoom bez výpočtov:** krajné polohy a diagnostika väzieb sa počítajú iba pri zmene modelu alebo polohy. Doteraz sa pri každom snímku, aj pri zoome, riešil mechanizmus vo všetkých fázach. Mierka plátna sa zisťuje bez vynúteného prepočtu rozloženia stránky.
- **Koliesko a trackpad:** viac udalostí v jednom snímku sa vykreslí raz.
- **Panely** (nástroje, kontrola modelu, súhrn výberu) sa prepíšu iba pri zmene obsahu.
- **Vzorky pohybu:** 121 polôh sa rieši s teplým štartom z predošlej polohy (pri určených mechanizmoch rovnaký výsledok, 1,5–6× rýchlejšie). Neprepočítavajú sa pri zmene názvu, nastavení simulácie, kót ani uložených dráh.
- **Ťahanie:** riešič má počas ťahania strop opakovaní na snímok a po pustení dopočíta polohu presne. Pri ťahaní pohonu s pružinou proti dorazu sa hranica hľadá raz, nie pri každom pohybe myši.
- **Rýchlejšie výpočty:** hľadanie bodu na kulise bez alokácií, vzdialenosť bez `Math.hypot`, formátovanie čísel s uloženými formátovačmi.
- **Žiara** zvýraznenia (filter) sa počas ťahania a prehrávania vypína.
- **Oprava:** v simulácii má pri chytení prednosť pohyblivý diel pred pevnou kulisou alebo rámom, takže široká kulisa už neprekryje čap.
- Debug režim ukazuje snímky za sekundu, najdlhší snímok a čas vykreslenia scény. `npm run test:browser` pridáva výkonnostnú kontrolu.

## Súčasť 2.5.1: paleta príkazov a prehľad skratiek

- **Ctrl/Cmd + K** otvorí paletu príkazov (aj tlačidlom s lupou v hlavičke). Ponúka viditeľné a povolené tlačidlá aplikácie, vkladanie prvkov z knižnice a výber dielov modelu podľa názvu. Hľadanie ignoruje diakritiku a veľkosť písmen a pozná aj skratky slov („zbr mriez“). Pri príkazoch je uvedená klávesová skratka. Režimy a Magic import obmedzujú paletu rovnako ako tlačidlá.
- **?** otvorí prehľad klávesových skratiek rozdelený na Všeobecné, Plátno, Výber a Dotyk. Rovnaký zoznam používa obrázkový návod.
- `npm run test:browser` overuje skutočné klávesy palety a spustí každý ponúknutý príkaz na čistej stránke bez chyby.

## Súčasť 2.5.1: dotykové gestá a spoľahlivé ťahanie v simulácii

- **Dotyk:** jeden prst po prázdnej ploche posúva plátno, ťuk dvoma prstami vráti krok a troma ho zopakuje (pohľad sa pri ťuku nemení, štipnutie ani dlhé podržanie krok nevracia). Dvojťuk a opakovaný ťuk fungujú ako dvojklik a opakovaný klik s väčšou toleranciou pre prst.
- **Oprava:** čap vo vedení kulisy sa v simulácii nedal ťahať, keď bola k nemu pripojená pružina alebo piest. Pružina nie je kinematická väzba; jej koniec teraz čap sleduje.
- **Oprava:** rameno otočne uložené na jednom pevnom čape (kyvadlo, páka) sa pri silovom ťahaní nehýbalo, lebo posun vrátil otočný kĺb. Teraz sa okolo čapu otočí za kurzorom.
- V simulácii ťahanie spoločného bodu kĺbu hýbe pevným členom tohto kĺbu namiesto iba výberu. Ak ťaháte teleso, ktoré pohon nepohne, aplikácia to oznámi namiesto tichého nič.
- Hlásenie odhadovej dynamiky menuje diely, ktoré sa ešte voľne pohybujú.
- `npm run test:browser` overuje, že ťahanie v simulácii nikdy nezlyhá potichu (každý pohyblivý diel v piatich modeloch sa pohne alebo dostane vysvetlenie), a skutočné dotykové gestá cez DevTools protokol.

## Súčasť 2.5.1: ovládanie myšou, kolieskom a medzerníkom, kontextové ponuky podľa typu entity

- **Opakovaný klik** na to isté miesto prepína prekrývajúce sa uzly, väzby a telesá; stlačenie a ťahanie na tom istom mieste posúva aktuálne vybranú entitu, nie ďalšiu.
- **Obdĺžnikový výber** ťahaním po prázdnej ploche: zľava doprava vyberie telesá celé vo vnútri, sprava doľava aj telesá, ktoré obdĺžnik pretne. Shift/Cmd pridáva k výberu, klik bez pohybu výber zruší ako doteraz. Na dotykovej obrazovke sa správanie nemení.
- **Dvojklik** a **Enter** otvoria hlavnú úpravu entity (vlastnosti telesa, súradnice uzla, úpravu väzby, parametre motora a vačky, body dráhy; na prázdnej ploche prispôsobia pohľad). Ponuka ju označuje skratkou Dvojklik. Dvojklik sa rozpoznáva z udalostí ukazovateľa, lebo prehliadač pri prekresľovaní plátna natívny `dblclick` nedoručí.
- Na macOS Ctrl + klik už nevyberá ďalšiu entitu súčasne s otvorením systémovej ponuky; otvorí iba kontextovú ponuku.
- **Posun plátna** aj ťahaním pravým tlačidlom (pravý klik bez pohybu ďalej otvorí ponuku, v poradí udalostí Windows aj Linux/macOS) a s **podržaným medzerníkom** nad čímkoľvek. Ťuknutie medzerníka prehráva ako doteraz, spúšťa sa pri pustení klávesu.
- **Koliesko a trackpad:** koliesko myši zoomuje ako doteraz; trackpad sa rozpozná pri šikmom posune dvoma prstami a potom posúva, štipnutie a Ctrl + koliesko plynulo zoomujú. Shift + koliesko posúva vodorovne, **Alt + koliesko** posúva polohu pohonu o 1/60 rozsahu.
- Každý typ entity má vlastnú krátku ponuku (uzol, väzba, teleso podľa typu, výber viacerých telies, dráha, riadiaci bod, kóta, plocha). Telesá predtým zdieľali 13 – 15 rovnakých položiek a ponúkali neaktívne akcie, ktoré sa na daný typ nehodili.
- Každá akcia má jedno miesto. Typ väzby mení väzba (predtým uzol, aj bez väzby), pohon a vlastnosti patria telesu, uzol väčšieho člena odkazuje na **Celý člen**. Odstránené duplicity: dvojité odpojenie, tri cesty k vlastnostiam a dve cesty k pohonu.
- Motor a vačka majú na telese zapnutie, overenie a parametre. Výber dvoch a viac telies ponúka spojenie do pevnej zostavy, izolovanie a uloženie do knižnice. Chránená šablóna ponúka iba cestu k voľnej kópii.
- Z ponúk zmizol pomocník ku klikaniu (je v návode) a zápis do knižnice pri jednotlivých telesách. Kontextové ponuky sú preložené do EN a DE.
- `npm run test:browser` kontroluje ponuky 12 typov entít: žiadne duplicity a neaktívne položky, najviac 10 položiek na hornej úrovni, každá položka sa vykoná a je preložená. Skutočnou myšou overuje obdĺžnikový a krížový výber, dvojklik a opakovaný klik.

## 2.5.0 · 2026-10-23: pevné zostavy, montáž a kontrola motora

- Viacnásobný výber funguje cez Shift/Ctrl v strome, Shift na plátne a prepínač pre postupné kliknutia alebo dotyky. Dve a viac samostatných telies možno spojiť do pomenovanej pevnej zostavy, ktorá zachová aktuálnu polohu a prenáša pohyb. Rozpojenie obnoví telesá aj pozastavené vnútorné väzby; obe operácie sú atómové a vratné. Uloženie, knižnica, samostatné kópie a mazanie zachovávajú identitu zostáv.
- Motor je v strome rozbaľovacia zostava krytu a rotora s kopírovaním a odstránením. Montáž a Pohon prepínajú výber aj dostupné body; skúšku otáčania možno spustiť priamo z lišty.
- Základné a pokročilé vlastnosti, prípojné body podľa kontextu a dočasné izolovanie výberu uľahčujú prácu s hustými modelmi. Mobilná ponuka sprístupňuje viacnásobný výber, spojenie, rozpojenie a izolovanie.
- Overenie motora zohľadní menovitý výkon, otáčky, prevod a jeho účinnosť, zaťaženie a čas rozbehu. Graf zobrazuje potrebný a dostupný moment; voliteľná ochrana zastaví kinematické prehrávanie pri preťažení. Ide o vzorkovaný mechanický odhad jedného pohonu.
- Magic import určuje vlastníctvo otvorov a zabraňuje duplicitnému ložisku pre ten istý otvor. Neisté priradenie používateľ potvrdí nad očíslovanou predlohou. Väzby sa kontrolujú v samostatnom kroku a možno ich skúsiť dočasným pohonom okolo pevného čapu bez zmeny projektu.
- Publikuje sa iba web; Windows ani Android balíky sa nevytvárajú.

## 2.4.1 · 2026-10-22: čitateľný motor a jednoduchá editácia

- Elektromotor má vlastnú vektorovú ikonu so svorkovnicou, rebrami a pätkami; od vačky sa odlišuje v knižnici aj v strome.
- Na plátne sa kryt zobrazuje ako technický symbol motora. Rotor a montážne body zostávajú funkčné; nadbytočný nápis M a dlhý popis výkonu sa odstránili z kresby.
- Kryt nemá 48 viditeľných ani skrytých úchytov vrcholov. Kryt aj rotor používajú jediný úchyt priemeru; polohu a uhol možno stále upraviť číselne a teleso presúvať ťahaním.
- Úprava priemeru cez kryt rovnomerne prepočíta aj rozmery motora a zachová os hriadeľa. Panel krytu ponúka rozmer, parametre motora a montáž. Pohon sa nastavuje na rotore.

## 2.4.0 · 2026-10-22: kryt motora, opravy väzieb a výber prichytenia

- Nový motor sa vkladá ako kryt s úchytmi A/B a stredom C a samostatný rotor s osou A a výstupným čapom B. Pevná väzba krytu k rámu neobmedzí otáčanie rotora; pevné spojenie hriadeľa prenáša otáčanie na rameno alebo vačku. Kryt je bežné tuhé teleso a treba mu určiť uloženie.
- **Vlastnosti → Kryt a montážne body** vyberie kryt; starší motor rozdelí pri zachovaní jeho ID, väzieb a fázy pohonu. Presun motora presúva kryt s rotorom, zmena priemeru zachová os a kópia dostane vlastný kryt. Vypnutie a opätovné zapnutie uchová zobrazenú fázu. CAD obsahuje kryt a úzky výstup rotora ako samostatné profily.
- **Prečo sa nehýbe?** označí konkrétnu väzbu aj jej telesá. Pri nesplnenej pevnej väzbe ponúkne uvoľnenie otáčania, pri doraze jeho vypnutie a pri konflikte odpojenie väzby. Náhľad ukazuje stav pred/po, počet nesplnených väzieb a voľných súradníc. Zmenu potvrdzuje používateľ; Späť ju obnoví. Náhľad hodnotí aktuálnu polohu bez kolízií, neurčuje automaticky správny mechanizmus.
- Prekryté ciele prichytávania majú zväčšený náhľad s číslami a tlačidlami na výber konkrétneho bodu. Výber funguje pri priamom ťahaní bodu aj pri inteligentnom prichytávaní; zachová spoločný krok Späť. Ponuka rozlišuje otočný čap, pevné spojenie, vedenie a samotné zarovnanie.
- Publikovanie zostáva iba pre web cez existujúce Workers Builds; nové Windows ani Android balíky sa nevytvárajú.

## 2026-10-13: viac polôh, predloha a pracovné postupy

- Magic import porovná prvý obrázok a ďalšie tri polohy po zarovnaní rovnakým pevným úsekom. Zhodu a odhad pevnej/posuvnej/otočnej časti oddelí od skóre geometrie; nejednoznačné zhody nepotvrdí automaticky.
- Návrhy možno opraviť ťahaním koncov, vrcholov a čapov, doplniť čap, rozlíšiť otvor/samostatný čap, spojiť fragmenty, rozdeliť teleso alebo dokresliť obrys. Opravy majú oddelené Späť/Znova. Opakovaná detekcia potvrdzuje nahradenie opráv.
- Finish archivuje zmenšenú kalibrovanú predlohu prvého obrázka v projekte, `.kinmo` aj JSON. Tlačidlo Predloha je dostupné pre Magic projekty; upraví viditeľnosť, priehľadnosť a zarovnanie. Starší projekt môže doplniť pôvodný obrázok bez zmeny existujúcej geometrie.
- Voľnosť zobrazuje lokálne možné smery vybraného telesa. Skúšobný pohyb prechádza medzipolohy a vzorky analýzy, označí blokovanie a zachová poslednú funkčnú polohu; ukončenie obnoví režim/polohu bez zmeny modelu.
- Štyri pripravené mechanické zostavy majú nastaviteľné rozmery, montážne body, skutočné väzby a voliteľný jediný pohon. Vloženie je atómové.
- Úpravy uloženia s naviazanými závislosťami, odpojenie a mazanie ponúkajú konkrétne dôsledky a zachovanie zobrazeného východiska. Zrušenie model nemení.
- Až 12 pomenovaných nadväzujúcich fáz jedného pohonu: dorazy, trvanie, plynulý/lineárny priebeh, zotrvanie, spätný smer a zachytenie konca na plátne. Plán a predloha sa validujú a prenášajú natívnym súborom; podzostavy nekopírujú celý projektový podklad/plán.


## 2026-10-13: jednoduchšie vkladanie a väzby

- Vloženie kliknutím alebo drag & drop ukazuje tvar prvku a umožňuje zvoliť montážny bod A/B/C/CT/CB. Tab a Shift+Tab prepínajú bod, Zrušiť/Escape ukončí náhľad bez zásahu do modelu.
- Kruhový montážny bod presúva celé tuhé teleso bez deformácie. Rozmery sa menia samostatnými úchytmi. Alt dočasne obíde bodové, sieťové a uhlové prichytávanie.
- Stabilné prichytenie používa vstupnú toleranciu 8 px a uvoľnenie pri 12 px. Popis určuje cieľový prvok a bod. Pri bode je malá ponuka kompatibilných spojov; vloženie/posun a potvrdený spoj majú spoločný krok Späť.
- Panel Spojenia/Uloženie/Pohon rozlišuje bodovú fixáciu a uloženie telesa. Pri vedení ponúka pohyblivý vozík alebo vedenie. Klikateľné odporúčania vyberú a vycentrujú prvok či konfliktné kĺby a otvoria príslušnú úpravu.


## 2026-10-13: pevný vozík, pohyblivé vedenie a uhlové kroky

- Samostatné vlastné vedenie podporuje režim pevného vozíka a lineárne poháňanej koľajnice. Kontextová ponuka alebo F na pôvodne pevnom A/B prepne uloženie celej zostavy; spätné prepnutie, história a natívny export/import zachovajú režim a zobrazenú polohu.
- Prichytávanie C/CT/CB umožňuje upraviť pozdĺžnu polohu vozíka aj priečnu polohu vedenia. Potvrdenie ponúka pevné spojenie a používa aktuálny zdvih. Žiadny spoj nevzniká bez potvrdenia.
- Tlačidlo 10° je samostatné od siete 5 mm a smart snap. Otáčanie/ťahanie smeru používa absolútny uhol po 10°, číselné vstupy sú presné. Preferencie a export si voľbu pamätajú.


## 2026-10-13: Magic import, oblasti a montážne body

- Výber jednej oblasti dvoma rohmi v kroku 2.5, bez zmeny kalibrácie; celý obrázok a Escape obnovia spracovanie celého podkladu.
- Oblasti oddelené hranami, úzke biele vnútorné pásy a malé kruhové otvory dopĺňajú pôvodné obrysové návrhy. Rozlíšenie duplicitných telies používa obrys, nie iba vzdialenosť koncov hrubého člena.
- Montážne body vo vnútri ramena/čela sú nesené uzly. Voliteľné otočné spoje používajú ich polohy. Body sú viditeľné pred vložením, pri každom telese sa dajú vypnúť; rám ich vyžaduje výslovne zapnúť. Vloženie aj s bodmi zostáva jedným krokom Späť.
- Testy pokrývajú prekrývajúce sa obrysové dosky, čiernobiely variant, vnútorné čapy, prenos mierky a súradníc výrezu, import/export, históriu a odmietnutie chybných bodov. Opravené zastavenie na kroku 2.5: návrh nemôže mať body mimo obrázka ani prekročiť limity importu; chyby označia konkrétny riadok a po odznačení možno pokračovať. Následný test na skutočnom JPG Kinka doplnil regresný raster a opravil zámeny širokého zakriveného člena za kulisu aj jednopixelové JPEG návrhy. Úplné obrysy oboch modrých členov a mechanická topológia zostávajú neoverené.


Zmeny Kinematika Studio sú zoradené od najnovších. Dátum a Git commit označujú zmeny zdrojov, nie potvrdenie produkčného nasadenia. Návody sú v [README.md](README.md), rozsah kontrol v [VALIDATION.md](VALIDATION.md).

## 2026-10-13: prichytávanie, vačka, obrysy a krivkové časti

Rozšírenie nad `5e9798b`. Používateľ výslovne požiadal o aktualizované README/changelog, commit a štandardný push do existujúceho `main`, bez prepisu histórie. Skutočný commit a stav vetvy potvrdzuje Git. Manuálny deploy nie je súčasťou tohto publikovania.

- **Spoločný snap pri drag/drop:** skutočné body pred osami/strednicami, hranami a viditeľnými trajektóriami, rovnaký náhľad a výsledná poloha pri vložení. Vlastné teleso a nesení potomkovia sa vylúčia. Prichytenie samo nevytvára spoj.
- **Samostatná sieť 5 mm:** prepínač mení iba zaokrúhľovanie polohy. Inteligentné prichytávanie aj viditeľnosť kreslenej mriežky zostávajú nezávislé.
- **Pružiny a vozíky:** voľné konce pružín sa upravujú a prichytávajú; namontované sú chránené. Vozík má otočený obrys a montážne C/CT/CB. Šablónové polohy ich doplnia ešte pred riešením nesených prvkov; stav bodu zohľadní montážny bod rodiča.
- **Rotačná vačka:** uzavretý harmonický radiálny profil R/h/fáza, jediná fyzická os A, otočný pohon, vedený posúvač a valček. `cam-contact` používa polomer valčeka, solver, diagnostiku a lokálnu analýzu voľnosti. Odhadová dynamika tento model výslovne odmietne.
- **Obrysová detekcia:** spojitá geometria nezávislá od odtieňa a tieňovania, vonkajšie obrysy, spojitá strednica zakrivenej dráhy a zachovanie konkávneho rámu. Nejasné/rozvetvené tvary nie sú predvybrané; doplnková segmentácia podľa hrán je nízkodôverná. Import prenesie validovaný obrys v kalibrovanej lokálnej sústave. Ohraničené komponenty, kontúry, návrhy a práca zjednodušovania; stále bez uploadu a automatického pohonu.
- **Presné časti a pravý klik:** samostatné identity riadiaceho bodu, vrcholu a dráhy. Ponuka kliknutej časti zachová zvýraznené telesá a odstránenie P2 neodstráni kulisu. Pravé pozadie neruší výber. Klávesnicové zameranie a Shift+F10 používajú presnú geometriu časti.
- **Skutočný Bézier:** všetky 2–32 body, nie iba prvé štyri. Pridanie/odstránenie mení stupeň; vnútorné body nie sú interpolované ani montážne uzly. Lokálne súradnice, otočený rodič a číselné výrazy sa spracujú atómovo.
- **Presný polkruh s R:** 180° profil s dvoma koncami, voľba strany. Predvolený R zachová konce; zmenený R zachová P0 a nastaví tetivu na 2R. Úprava konca alebo hromadný formulár prepočíta R. Mierka, natívny round-trip a CAD profil zachovajú geometriu.
- **História a export:** ťahanie bodov vytvorí jeden krok až po skutočnej zmene; zrušenie, zlyhanie a no-op zachovajú aj plnú 60-krokovú históriu. CAD pridáva `CAM`, `CAM_AXIS` a `RAIL_CARRIAGE`; vačka má polygonové ťažisko a zotrvačnosť. Výber sledovaného bodu zahŕňa C/CT/CB a rešpektuje skutočné body prvku.
- **Opravy z reálneho QA:** pohon vačky používa správny uhlový rozsah vrátane 360°, Analýza a predvolená trajektória sledujú fyzické A aj po čerstvom vložení a karta vačky má popis namiesto `undefined`. Rozšírené regresie najskôr zlyhali a po oprave prešli.
- **Stabilný cieľ dropu:** náhľad už neprepisuje celé SVG počas HTML5 ťahania. Mení iba neinteraktívnu vrstvu prichytenia a zachová živý cieľ prehliadača. Priehľadná drop plocha nezakrýva geometriu ani snap značku. Samostatná regresia kontroluje opakovaný náhľad aj jeho vyčistenie bez výmeny geometrie.
- **Overenie:** kompletných **591 JS testov**, syntax a build prešli aj pri predpublikačnej kontrole 13. 10. 2026. Zdieľaná prehliadačová sada pri funkčnom overení 12. 10. prešla **362 / 362** cez HTTP aj offline `file://`; pri publikačnej príprave sa gestá neopakovali. 25 statických assetov sa zhoduje so zdrojmi; verejný inventár má 26 súborov a deterministický Fusion ZIP. Natívne gestá, syntetický drop a presné hranice sú oddelené v [VALIDATION.md](VALIDATION.md).

Vačkový kontakt predpokladá trvalý dotyk, nie reakčné sily alebo odskok. Detektor navrhuje geometriu, nie preukázanú mechanickú funkciu. CAD obrysy nie sú výrobné kontúry. Nové lokálne výsledky nepotvrdzujú vzdialené CI alebo nasadenie.

## Publikované `5e9798b`, 2026-10-12: mierka, detekcia, projekty, analýza a kóty

Rozšírenie nad `6554b75` je publikované štandardným push do existujúcej vetvy `main`. Manuálny deploy sa nespustil. Úspech vzdialeného CI a Workers Builds sa z lokálnych výsledkov neodvodzuje.

- **Jedna mierka X/Y/A–B:** jeden známy rozmer prepočíta celý obrázok bez zmeny pomeru strán. Neskoršia zmena vyžaduje potvrdenie prepočtu geometrie a lineárnych parametrov; Späť/znova obnovia mierku aj geometriu spolu.
- **Voliteľný krok 2.5:** lokálna detekcia hrubých geometrických návrhov, náhľad, výber a oprava typov pred atómovým vložením. Raster do 768 × 768 px, najviac 60 kandidátov, zrušenie a uvoľnenie dekódera/plátna. Žiadny upload ani automatický pohon.
- **Stabilné dialógy:** kliknutie mimo neukončí číselný formulár a nestratí vstup. Oneskorená udalosť zatvorenia nevyčistí už znovu otvorený dialóg.
- **Profil a časová os:** predvolene skryté; prepínače pri diagnostike zostávajú dostupné.
- **Mechanizmy a projekty:** Magic import v spoločnej ponuke, nezávislé duplikovanie aj neuloženého stavu a potvrdené mazanie. Mazanie aktívneho projektu zastaví staré autosave. Plné alebo poškodené úložisko nikdy nevymaže starší projekt.
- **Samostatná Analýza:** priechodnosť celého vzorkovaného rozsahu, kritické intervaly a polohy, oddelené mm/° chyby, pohyby členov, voľnosť a odhad síl/momentu. Fit View má ikonu bez stredového kruhu.
- **Výber a pravé menu:** hit-testing bodov, čiar aj vyplnených obrysov, výber prekrývajúcich sa entít a podponuky mimo posuvného koreňa. Teleso možno odpojiť, fixovať alebo priradiť pohon jeho koncu. Mazanie kĺbu či kóty sa týka iba danej entity.
- **Inteligentné kóty:** bezpečný ohraničený parser bez `eval`, čiarka, výrazy, mm/cm/m a uhlové vstupy v °/deg/rad. Dva kliky na plátne vyberú A/B a otvoria nezapísaný návrh. Riadenie jednoduchého člena zachová A, B alebo stred; vodorovná/zvislá kóta správne mení projekciu. Úprava počas simulácie spätne odpočíta otočný/lineárny pohon, zachová zobrazený bod a nezapočíta motor dvakrát, ani v otočenom rodičovi. Neplatný vstup nemení projekt ani históriu.
- **Opravy z natívneho QA:** návod na plátne neblokuje kliknutia, hit-testing panelu používa body namiesto SVG textu a zapnutie autodetekcie nestratí rozpísané kalibračné súradnice.
- **Overenie:** syntax, 542 JS testov a build prešli; skorší izolovaný Python beh mal 23 úspešných testov. Zdieľané prípady prešli 338 / 338 cez HTTP aj so sieťovo vypnutým `file://`. Natívne desktopové/mobilné kontroly a ich hranice sú v [VALIDATION.md](VALIDATION.md).

Detekcia nezaručuje správne členy ani funkciu mechanizmu. Jedna mierka neopravuje perspektívu. Analýza vzorkuje polohy, nie všetky možné stavy medzi nimi. Geometrické úpravy nenahrádzajú overenie vonkajších väzieb v simulácii.

## Commit `6554b75`: panely, skutočná schéma v PDF a animovaný GIF

Zmeny nad `dc24ef2` sú už zaznamenané v Gite v `6554b75`. Existencia commitu sama osebe nepotvrdzuje produkčné nasadenie.

### Pridané a zlepšené

- Nezávislé prepínače profilového grafu a prehrávania časovej osi. Obnovenie je trvalo dostupné; plátno sa zväčší okolo rovnakého stredu bez zmeny priblíženia, polohy alebo histórie.
- Prepínač vizuálnych názvov, textov, uhlov a uhlových oblúkov. Kóty, dostupnosť uzlov a výpočtové údaje ostávajú samostatné. Všetky tri nové voľby sú v preferenciách aj `.kinmo`.
- `scene-export.js`: snímok skutočného SVG s vypočítanými farbami, fontmi, viditeľnosťou a mierkou čiar. PNG, PDF/HTML a GIF nezahŕňajú editačné úchyty ani dočasný podklad; externý a aktívny SVG obsah sa odmieta.
- PDF používa ostrú rasterizovanú schému pracovného plátna, vyberateľný slovenský text a vektorové grafy/tabuľky. HTML zachová rovnakú SVG kresbu. Geometrický milimetrový SVG/CAD export ostáva oddelený.
- `gif-export.js`: závislosťami nezaťažený GIF89a encoder, LZW, adaptívna 256-farebná paleta, presné trvanie, oba smery a voliteľné opakovanie.
- GIF nastavenia, odhad náročnosti, priebeh, zrušenie a ohraničenie 1 200 × 1 200 px / 180 snímok / 60 miliónov bodov / 32 MB / 90 sekúnd. Prázdny, nehybný, neviditeľný, nepoháňaný vlastný alebo zablokovaný model sa neexportuje.
- Snímky používajú rovnaké kreslenie na samostatnom skrytom SVG a jednom opakovane využitom rasterovom plátne. Export nemení projekt, aktuálnu polohu, výber, históriu ani dynamický záznam.

### Regresie a hranice

- Vyriešené CSS premenné sa odstránia aj z pôvodných prezentačných atribútov SVG. Snímok nemení zdrojové plátno a dočasné URL sa uvoľnia pri chybe, zrušení aj dokončení.
- Zámok editora počas GIF dovolí vlastné Blob sťahovanie. Zatvorenie dialógu zruší úlohu aj pri oneskorenom doručení natívnej udalosti `close`; čiastočné súbory sa nestiahnu.
- Natívne Enter/Space na tlačidlách neovládajú prehrávanie na pozadí. Zaokrúhlenie GIF cyklu neprekročí 20 snímok/s.
- Encoder kontroluje nezávislý testovací dekóder vrátane 9–12-bitových prechodov a resetu slovníka. Reálne výstupy kontroluje aj natívny dekóder Chromium, nie iba rovnaký encoder.
- **PDF je statické. GIF zobrazuje predpísaný kinematický rozsah, nie časový záznam odhadovej dynamiky alebo skutočnú rýchlosť motora.** Paleta môže zmeniť jemné odtiene. Aktuálny výrez sa zámerne zachová; pred exportom ho prispôsobte.

## 2026-10-11: Magic import a rozšírenie editora

Rozšírenie nadväzuje na `5e985fd` a zahŕňa požadované funkcie 2 až 7 aj sprievodcu importom náčrtu. Obdĺžnikový výber nie je súčasťou tejto zmeny.

### Pridané

- **Magic import:** lokálny PNG/JPG/neanimovaný WebP → mierka z dvoch bodov A/B → pevný rám, podlaha a body → členy a väzby → Finish. Ide o ručné obkreslenie, nie automatické rozpoznávanie fotografie.
- Podklad s priehľadnosťou a možnosťou skrytia. Kalibrácia používa mm, začiatok v A a existujúcu os Y nadol; po začatí geometrie sa zamkne. Raster zostáva dočasný a nevstupuje do projektu ani exportov.
- Izolovaný rozpracovaný projekt, samostatný Finish, obnovenie originálu a histórie pri zrušení, export geometrie a záloha pôvodného neuloženého projektu pri nedostupnom úložisku.
- Priame **úchyty X/Y, rotácie, pivotu a dĺžky**, aj číselné dialógy. Panel Vlastnosti sa naďalej otvára iba ručne.
- **Diagnostika väzieb:** pomenované spoje, samostatné chyby v mm/°, výber problémového kĺbu, zostávajúca voľnosť a upozornenia na opakované alebo konfliktné požiadavky.
- **Inteligentné prichytávanie iba na požiadanie:** body, stredy, vedenia a osi v tolerancii 9 px. Začína vypnuté a zapína sa len tlačidlom. Prichytenie nevytvára väzbu bez samostatného potvrdenia.
- **Knižnica podzostáv** s prenosom `.kinmolib`, novými ID a zachovaním vnútorných väzieb. Vloženie je samostatná nezávislá kópia a jeden krok Späť.
- **Pomenované verzie a porovnanie** rozmerov so znamienkom rozdielu, prenos `.kinmoversions` a povinná záloha pred obnovením.
- Voliteľné uzavreté **referenčné obrysy drážok v DXF a Fusion**, vrátane vonkajšej/vnútornej vrstvy uzavretej strednice. Strednice zostávajú zachované.
- Klasické moduly `workbench.js`, `slot-outline.js` a `magic-import.js`, zahrnuté do offline buildu aj explicitných serverových a publikačných zoznamov.

### Opravené a spevnené

- Solver správne normalizuje kladné aj záporné úplné otáčky. Uhlové, rovnobežné, pevné a posuvné väzby sa zhodujú s diagnostikou; hranice ±180° zachovávajú znamienko.
- Prevody SVG udalostí a kalibrácia zachovávajú X/Y z prototypových accessors, nie iba vlastné vlastnosti objektu.
- Pri spájaní presne prekrývajúcich sa uzlov druhý klik vyberá iný prvok, nie opakovane prvý bod. Bežná priorita samostatných bodov sa nemení.
- Kolízie ID, plné alebo poškodené kolekcie a zlyhanie zápisu neprepisujú staršie záznamy. Knižnica má limit 20 podzostáv, kolekcia 40 verzií, každá najviac 2 MB.
- Import rastera kontroluje formát a rozmery pred dekódovaním: najviac 10 MB, 8 192 px na stranu a 16 miliónov pixelov. Chybové a zastarané načítania uvoľňujú vlastné Blob URL.
- Obrysy odmietajú pretínanie, zrútenie a neplatnú šírku. Export jednej polyline ostáva ohraničený na 1 001 vrcholov; husté strednice sa zjednodušujú iba v stanovenej tolerancii.

### Dokumentácia a overenie

- README obsahuje návody pre Magic import, úchyty, diagnostiku, snap, podzostavy, verzie a referenčné obrysy. Návod pribalený k Fusion má vlastnú históriu zmien.
- Funkčná verzia prešla **428 JS a 23 izolovanými Python testami**, kontrolou syntaxe a statickým buildom.
- Zdieľané prehliadačové prípady: **299 / 299** cez HTTP aj offline `file://`.
- Rozhranie: **147 / 147** kontrol v každom rozložení, desktop 1 440 × 900 a offline mobil 393 × 852. Z toho 57 kontrol Magic import a 90 regresií editora.
- Gestá boli syntetické. Natívne ťahanie, prirodzené časovanie animácie, snímky rozhrania a živý Fusion import zostávajú manuálnymi akceptačnými kontrolami.

### Hranice

Jedna mierka neopravuje perspektívu ani skreslenie fotografie. Finish dokončuje geometriu, nie dôkaz správnej funkcie. Diagnostika nie je úplný symbolický dôkaz určitosti. CAD obrysy sú referenčné, nie overená výrobná kontúra. Prepojenie s Fusion stále vyžaduje lokálny doplnok, presný Origin, dočasný kľúč a výslovný súhlas s novým dokumentom.

## Predchádzajúce publikované zmeny

| Dátum | Commit | Zmena |
|---|---|---|
| 2026-10-12 | `5e9798b` | Mierka obrázka, voliteľná detekcia, projekty, samostatná Analýza a inteligentné kóty. |
| 2026-10-11 | `5e985fd` | Click+Select, multiselect, kontextové operácie a interaktívne README. |
| 2026-10-10 | `3194075` | Ručne otváraný panel Vlastnosti, jediná projektová ponuka, témy a ochrana pred výberom textu rozhrania. |
| 2026-10-10 | `fc04c71` | Oprava CI: zachovanie pripnutých bajtov PDF fontov pomocou `.gitattributes`. |
| 2026-10-10 | `7a527f6` | Rozšírená editácia, väzby, témy, exporty/reporty, odhadová dynamika a opt-in Fusion prepojenie. |
| 2026-10-09 | `60d92b2` | Základné slovenské štúdio mechanizmov, solvery, ukladanie a exporty bez závislostí. |

Ďalšie podrobnosti a pôvodné súbory zaznamenáva Git história. Vzdialené CI a Workers nasadenie overujte samostatne podľa [DEPLOYMENT.md](DEPLOYMENT.md).

## 2026-10-14 · 2.1: Fusion, debug a priame aplikácie

- Fusion 1.2.0: samostatné chyby zaneprázdnenia/udalosti, bezpečná diagnostika, kontrola registrácie handlera a náhradné dokončenie už odoslaného výkresu tlačidlom vo Fusion. Import sa prevezme iba raz aj pri súbehu udalostí.
- Voliteľný debug režim v menu: priebežný IndexedDB záznam, JS chyby, akcie a snímky projektu, export JSON, obmedzenie veľkosti a redakcia kľúčov. Predloha Magic importu len na výslovný výber.
- Windows x64 EXE (.NET/WebView2) a podpísaný Android APK (WebView), lokálny editor, zachovanie profilu pri aktualizáciách a Android výber/ukladanie súborov.
- Automatické platformové buildy a verzie cez Actions; Cloudflare Worker/R2 download endpointy, kontrolné súčty a publikovanie oboch balíkov pred aktualizáciou latest manifestu. Aktivácia vyžaduje súkromné signing a Cloudflare secrets.

## 2026-10-14 · 2.1.1: správne obrysy Fusion exportu

- Korpus dvojitej zásuvky je jeden spojitý uzavretý obrys bez prekrývajúcich sa rohov; zadná opora zachová šírku 6 mm, zásuvka svoj L profil a držiak trojuholník.
- Obrysy template dielov zdieľajú editor, export aj nové voľné kópie. Samostatné vedenie zachová slotWidth a vozík; rám a ramená exportujú fyzickú hrúbku aj zaoblené konce. Piestnica má samostatný uzavretý obrys podľa rodDiameter. Parametrická zásuvka neexportuje fiktívny štandardný vozík.
- Pomocné trajektórie do Fusion sú samostatná predvolene vypnutá voľba. Kóty a referenčné kulisové dráhy ostávajú voliteľné.
- KinmoFusion 1.2.1 vypína zobrazovanie jednotlivých bodov skíc, ak túto vlastnosť podporuje API. Jednotky, párovanie a referencia v novom dokumente zostávajú zachované.

## 2026-10-14 · 2.2.0: vačka, plochy, motor a jazyky

- Priame otáčanie vačky/motora, centrovanie na pevnej osi, oprava pevného uhlového uloženia osi a periodické otáčanie bez zmeny smeru. Limitované pohony zachovávajú spätný chod. Parametrické šablóny vytvoria voľnú kópiu.
- Kontaktná definícia bod/valček/plochá hrana, náhľad obrysu a zvýraznenie hrany; uloženie lokálnej plochy a indexu hrany. Pasívny vozík má samostatnú súradnicu po pevnom vedení, rešpektuje konce a rozmerové zmeny. Diagnostika aj kreslenie používajú tú istú kontaktnú geometriu.
- Elektromotor ako nový prvok: rozmerové a menovité elektrické/mechanické údaje, redukcia, smer, otáčanie a osový bod pre pevné prepojenie. Dáta sa uchovajú v natívnom súbore, CAD má obrys telesa a hriadeľa. Číselný vstup podporuje desatinnú čiarku a W/kW, V/mV/kV, rpm.
- Prepínanie SK/EN/DE, slovenčina predvolene, lokálny katalóg UI a zachovanie používateľských dát. Aktualizované dynamické texty sa prekladajú bez servera. Nezaradené technické texty používajú SK fallback.

## 2026-10-15 · 2.2.1: obrázkový návod a kontextová nápoveda

- Otáznik v hlavičke alebo F1 otvorí vyhľadateľný návod s 29 témami: všetkých 13 typov prvkov a 16 pracovných postupov. Každá téma má vlastnú SVG schému, vysvetlenie a postup. Vyhľadávanie rozumie aj textu bez diakritiky.
- Skrátený obsah rovnakého návodu sa zobrazí po 2 sekundách nad prvkom v knižnici, telesom alebo uzlom na plátne a podporovanými ovládacími tlačidlami. Pri kliknutí, ťahaní, rolovaní alebo otvorení ponuky sa skryje; pri prehrávaní a na dotykových vstupoch sa neotvára.
- Návod rešpektuje aktívnu farebnú tému a na mobile používa jeden stĺpec. Klávesové skratky zostávajú súčasťou návodu.

## 2026-10-15 · Oprava nasadenia pri chýbajúcom R2 úložisku

- Workers Builds teraz pripravia `kinematika-releases` ešte pred nasadením Workeru; chýbajúci bucket už nemusí najprv vytvoriť natívny release workflow. Existujúce objekty sa nemenia.
- Spoločná príprava R2 pre web a natívne aplikácie bezpečne zvláda súbežné vytvorenie úložiska. Pri chýbajúcom tokene, neaktívnom R2 alebo nedostatočných oprávneniach vypíše potrebné kroky.

## 2026-10-15 · Oprava natívnych buildov z GitHub Actions logov

- Android SDK setup už nepoužíva vyradený balík `tools`; explicitne inštaluje `platform-tools` a zachováva SDK 35/build-tools 35.0.0.
- Windows release čaká na dokončenie GUI self-testu cez `Start-Process -Wait -PassThru`, potom overí a skopíruje EXE na nahratie. Chyba self-testu neotvára dialóg vyžadujúci obsluhu.
- Upload chýbajúcich EXE, APK alebo release manifestu skončí chybou. Natívne joby majú časové limity.

## 2026-10-15 · Podpora spoločného Android secretu

- Android workflow rozumie JSON objektu `ANDROID_SECRETS`, ktorý bol viditeľný na dodanom screenshote nastavení repozitára. Zachováva aj podporu troch samostatných secrets s prednosťou pred JSON hodnotami.
- Príprava podpisu kontroluje úplnosť údajov, Base64 a formát keystore bez vypisovania citlivých hodnôt. Jednotlivé údaje maskuje pred odovzdaním ďalším krokom a nezakladá nový podpisový kľúč.
- Overenie podpisových údajov prebieha pred inštaláciou Android SDK.

## 2026-10-15 · Cloudflare token a konce riadkov

- Spoločná validácia Cloudflare údajov odstraňuje okrajové medzery/CRLF pred R2 požiadavkami. Viacriadkový alebo inak chybný token odmietne bez vypísania citlivej hodnoty.
- GitHub publish krok odovzdá očistené a maskované údaje aj Wrangleru. Nahrádza nejasné zlyhanie `Headers.append ... invalid header value` konkrétnym pokynom na opravu secretu.

## 2026-10-15 · Presná diagnostika neaktivovaného R2

- Čítacia diagnostika v GitHub Actions potvrdila platný token a správny účet. Skutočnou príčinou R2 HTTP 403 je API kód 10042: služba R2 ešte nie je aktivovaná.
- Príprava bucketu rozpoznáva 10042 a odkazuje priamo na aktiváciu R2 v cieľovom účte; táto odpoveď sa už nezamieňa s chybným API tokenom.

## 2026-10-16 · 2.3: publikovanie iba webovej aplikácie

- Windows a Android release workflow bol odstránený. Aktívny workflow Kinematika web overí aplikáciu; existujúce Cloudflare Workers Builds z main publikuje iba web do Cloudflare; nepotrebuje .NET, Android SDK ani podpisové Android secrets.
- Zostava automaticky zaznamená presný commit. Web publikuje iba Workers Builds; GitHub Actions nevykonáva duplicitné nasadenie. Pull requesty spúšťajú validáciu.
- Ponuka stiahnutia EXE/APK bola odstránená z desktopového aj mobilného rozhrania. Webový balík neobsahuje natívny klient; build vyčistí predchádzajúce generované súbory.
- Nové natívne balíky ani R2 objekty sa nevytvárajú. Doterajšie zdroje, podpisové zálohy a vydané archívne balíky sa nemažú; ich existujúce URL zostávajú obsluhované pôvodným bindingom.
