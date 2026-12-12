# Analýza aplikácie Kinematika Studio · 11. 12. 2026

Rozsah: vstup do editora, projekty, pripravený model krytu, jeho rozmery, Magic import, export, analýza pohybu a mobilné zobrazenie. Podkladom je osem nových snímok z prehliadača pri 1440 × 1000 a 390 × 844, prechod ovládacími prvkami, čítanie implementácie a modelové/UI testy. Snímky 01–08 zachytávajú stav 2.6.0 pred opravou. Neskoršie kontroly nových funkcií sú opísané osobitne, aby sa nemiešali s pôvodnými zisteniami.

Najväčší problém je mechanický význam údajov. Aplikácia vie vykresliť presnú predpísanú dráhu a oznámiť nulovú odchýlku, hoci vlastníctvo drážky a čapu nezodpovedá zamýšľanému mechanizmu. Ďalšou prioritou je zrozumiteľne odlíšiť namerané rozmery, odhady, ručnú skúšku a overenie väzieb.

## Prejdené kroky a dôkazy

1. **Prázdny editor — použiteľný, vstup k šablónam sa hľadá.** Knižnica má názvy aj ikony, režimy Návrh/Simulácia sú odlíšené. Text vyzýva vybrať šablónu, ale priamo v prázdnom stave chýba tlačidlo Projekty. Odporúčanie: tri zreteľné vstupy „Prázdny model“, „Šablóna“, „Obrázok / AI“. Malé sekundárne texty treba zmerať na kontrast a overiť pri zväčšení.

   ![01 · Prázdny editor](01-editor.png)

2. **Projekty — funkčné, dlhý zoznam mieša rôzne druhy predlôh.** Bežné mechanizmy majú náhľad, odhadované projekty iba riadok. Rozdiel medzi overenou šablónou a odhadom sa pri výbere ľahko prehliadne. Odporúčanie: jednotné náhľady, viditeľný typ pohybu, stav overenia a tlačidlo „Ako je mechanizmus uložený“. Ukladanie má limit 20 projektov; hľadanie a hromadná záloha by znížili ručné spravovanie.

   ![02 · Ponuka projektov](02-projects.png)

3. **Kryt displeja — nesprávna topológia voči zadaniu, priorita P0.** Snímka ukazuje pohyb celej bočnice s drážkou okolo pevného čapu. Používateľ požaduje pohyb krytu v kulise plechového krytovania. Pôvodný test kontroloval vzdialenosť bodu od krivky a nevedel rozlíšiť nesprávne priradenie dielov. Oprava: samostatný pevný plech/kulisa, pohyblivý kryt a čap pevne na kryte; testovať aj nepohyblivosť plechu, tuhosť pripojenia a voľnosti vo voľnej kópii. Počet čapov a priestorové uloženie ostávajú odhadom, kým ich nepotvrdí CAD alebo používateľ.

   ![03 · Pôvodný model s pohyblivou drážkou](03-cover.png)

4. **Rozmery krytu — funkčné, formulár zbytočne dlhý.** Trinásť rozmerov a ďalšie voľby sú v jednom stĺpci; hlavná akcia je mimo prvého výrezu. Text zároveň upevňuje nesprávne vlastníctvo drážky. Oprava v tomto kole: základné rozmery oddeliť od rozbaliteľných podrobností displeja, čapu a kulisy. Ďalšie zlepšenie: zvýrazniť príslušný rozmer priamo v náhľade a ponechať potvrdenie viditeľné pri posúvaní.

   ![04 · Pôvodný dlhý formulár](04-cover-settings.png)

5. **Magic import — zrozumiteľný začiatok, chýbal cyklus s externou AI.** Jasne uvádza podporované formáty a lokálne spracovanie. Predošlé údaje z AI nemali vlastný vstupný kontrakt. Oprava: generátor promptov, pôvodný raster a kalibrácia v kontexte, verziovaný KINMO-MAGIC JSON, náhľad nad obrázkom, vlastníctvo kotiev a výslovný výber väzieb/pohonu. Ďalšie zlepšenie: pomenovať voliteľnú detekciu ako normálny krok namiesto „2.5“, pridať obnoviteľný rozpracovaný import a kontrolu perspektívy pred meraním.

   ![05 · Začiatok Magic importu](05-magic.png)

6. **Export — bohatý a funkčne rozdelený, množstvo možností zaťažuje rozhodovanie.** Natívny súbor je správne prvý. Odporúčanie: hlavné voľby „Pokračovať v práci“, „Zdieľať pohyb“, „CAD“ a až pod nimi formáty. U každého exportu označiť, či obsahuje aktuálnu polohu, predpísaný cyklus, podkladovú fotografiu alebo iba referenčnú geometriu. Väčšie klikateľné plochy sú výhodou; jemné vysvetľujúce texty vyžadujú kontrolu kontrastu.

   ![06 · Exportné možnosti](06-export.png)

7. **Analýza — prehľadná tabuľka, riziko zavádzajúceho výsledku P0.** Stav 121/121 a 0 voľných súradníc bol odvodený z predpísanej šablóny. Nejde o nezávislý dôkaz mobility. Pri percentuálnom ručnom kryte sa ponúkal výpočet síl, ktorý výpočtové jadro odmieta. Oprava: pri kryte uviesť dve ručné súradnice, pomenovať kontrolu čapu/tuhosti a nahradiť neúčelnú silovú akciu vysvetlením. Ďalšie zlepšenie: zjednotiť metriku „geometria“, „väzby“, „kolízie v rovine“ a „neoverené priestorové vôle“ aj v exportovaných reportoch.

   ![07 · Pôvodná analýza pohybu](07-analysis.png)

8. **Mobil — bez vodorovného presahu, pracovná plocha je stiesnená.** Navigácia sa prispôsobí a hodnoty ostávajú čitateľné. Prehrávanie a hlavička zaberajú veľkú časť výšky; toast môže zakryť malý náhľad. Odporúčanie: dočasne sklápateľné prehrávanie, väčší detail čapu/drážky a toast mimo pracovného detailu. Overiť dotykové ciele, orientáciu na šírku a klávesnicu pri zadávaní čísel.

   ![08 · Mobilná analýza](08-mobile.png)

## Kontrola implementácie nad rámec snímok

- **Mechanické jadro:** registrované projekty majú vlastný analytický solver; predchádzajúce `freedom()` pri každej šablóne vracalo 0 bez výpočtu. Odporúčanie P1: jednotný kontrakt definície mechanizmu so zoznamom telies, pevných pripojení, fyzických vstupov a nezávislým vyhodnotením zvyškov väzieb. Tuhé diely sa pri testoch musia porovnávať v lokálnom systéme a pevné v svetovom.
- **AI a import:** natívny projekt a návrh z obrázka majú odlišný význam. Nový kontrakt ich oddeľuje. JSON parser musí odmietnuť nevhodné ID, súradnice mimo rastra, zmenu mierky, neexistujúce kotvy, cyklické vlastníctvo, nepodporované väzby a nadmerné dáta. Žiadny navrhnutý spoj sa nesmie považovať za potvrdený len preto, že ho vytvorila AI.
- **História a zmena modelu:** existuje atómové Späť aj obnovenie kalibrácie. Odporúčanie P1: spoločné transakčné rozhranie pre všetky importy a opravy vrátane kontroly revízie; znížiť počet miest, ktoré zapisujú do globálneho `state`.
- **Ukladanie:** localStorage má zálohovanie do IndexedDB a detekciu plného úložiska. Odporúčanie P1: pri asynchrónnom zápise ukazovať „Ukladá sa“ až do potvrdenia trvalého zápisu a ponúknuť overený záložný `.kinmo`. Limit 20 projektov by mal mať zrozumiteľný dôvod alebo správcu archívu.
- **Výkon:** drahý priebeh 121 polôh je cachovaný; číselná simulácia aj raster majú limity. Odporúčanie P2: presunúť detekciu a dlhé prepočty do Web Worker, zachovať zrušenie a merať oneskorenie interakcie na slabom mobile. Samotné snímky výkon nedokazujú.
- **Export a distribúcia:** natívny formát uchováva geometriu a väzby, ZIPy majú funkčné verejné odkazy na GitHube aj na webe. Priama kontrola balíka 2.6.0 na webe vrátila HTTP 200; statické assety sa doručujú pred obsluhou natívnych vydaní Workerom. Odporúčanie P2: automaticky vytvárať verziované webové balíky s kontrolným súčtom po úspešnom CI a uvádzať ich commit. Staré balíky zachovať ako historické verzie.
- **Architektúra/testy:** klasické skripty zdieľajú globálny stav; časť UI testov extrahuje funkcie regulárnym výrazom do VM. Odporúčanie P2: explicitné moduly pre príkazy modelu, kontrakty dát a zobrazenie; ponechať skutočné prehliadačové regresie. Počet testov je užitočný až spolu s nezávislými mechanickými invarianciami.

## Odporúčané poradie ďalšej práce

| Priorita | Zmena | Merateľné prijatie |
|---|---|---|
| P0 · v tomto kole | Opraviť vlastníctvo kulisy/čapu a ovládanie krytu | Pevný plech nemení polohu, čap sa pohybuje po jeho dráhe; montáž čapu aj tuhosť krytu zostávajú zachované pri prehrávaní i ručnom ovládaní |
| P0 · v tomto kole | Rozlíšiť predpísaný pohyb od fyzických voľností | Analýza krytu zobrazuje dve ručné súradnice a nesľubuje nepodporovaný silový výpočet |
| P1 · v tomto kole | Generátor promptov a kontrolovaný AI import | Obrázok → prompt → JSON → náhľad → výber väzieb → skúška → vloženie → Späť/Znova, bez automatického odosielania |
| P1 · 2.8.0 | Jednotný mechanický graf pre všetky šablóny | Rovnaké nezávislé zvyšky väzieb a vysvetlenie voľností v šablóne aj vo voľnej kópii |
| P1 · 2.8.0 | Spoľahlivý stav uloženia a zálohy | Hlásenie uloženia až po potvrdení zápisu; obnova po prerušení, plnom úložisku a opätovnom otvorení |
| P1 · 2.8.0 | Začiatok práce a prístupnosť | Viditeľné vstupy priamo v prázdnom editore, úplný priechod klávesnicou a zmerané kontrasty/ciele |
| P2 · ďalej | Menej preplnené mobilné panely a export | Dôležité ovládanie neprekrýva náhľad; používateľ rozumie obsahu exportu pred stiahnutím |
| P2 · ďalej | Výpočty na pozadí a automatické balíky | Zrušiteľné dlhé operácie, merané odozvy a ZIP priradený ku konkrétnemu úspešnému buildu |

## Hranice analýzy

Toto nie je potvrdenie súladu s WCAG ani rekonštrukcia originálneho CAD. Nebol dostupný rozmerový model, počet čapov ani pohľad na skryté uloženie. Snímky neoverujú priestorové kolízie, čítačku obrazovky, všetky telefóny, výpočtovú presnosť síl ani dlhodobú spoľahlivosť úložiska. Spätný cyklus AI je overovaný deterministickou odpoveďou podľa kontraktu; presnosť konkrétnej externej AI sa tým nepreukazuje.

## Overenie vykonaných úprav

Nasledujúce snímky sú zo skutočného prehliadačového priechodu po oprave, so syntetickým testovacím obrázkom ramena pre AI cyklus. Nie sú dôkazom rozpoznania pôvodného CAD mechanizmu externou AI.

![09 · Pevné plechové krytovanie s kulisou a ručné ovládanie krytu](09-cover-fixed.png)

Skutočné ťahanie myšou posunulo čap po nepohyblivej drážke. Samostatné ovládanie uhla zachovalo montážnu vzdialenosť a nulovú odchýlku čapu od kulisy. Prehrávanie obnovilo pripravený cyklus.

![10 · Generátor promptu z pôvodného rastra](10-ai-prompt.png)

Obrázok bol nahratý ako bežný PNG 1000 × 600. Prompt prebral tieto rozmery a poznámky. Stiahnutý obrázok má rovnaké bajty ako nahratý; textový prompt a spätná väzba kopírovania boli overené.

![11 · Náhľad návrhu AI s výberom väzieb a skúškou pohybu](11-ai-review.png)

Odpoveď podľa kontraktu bola načítaná zo súboru aj z vloženého textu. Chybná odpoveď projekt nezmenila. Náhľad nevložil ani automaticky nezapol žiadnu väzbu. Po výbere spoja a pohonu prešla skúška 31 polôh; vloženie malo jeden krok Späť/Znova vrátane obnovy mierky. Zrušenie obnovilo pôvodný projekt.


## Ďalšie priority dokončené vo verzii 2.8.0

- [Spoločný mechanický graf](../mechanical-graph.md) kontroluje šablóny aj voľné kópie rovnakými zvyškami väzieb, tuhosťou a pevnými montážami. Výsledky idú do Analýzy, HTML aj PDF. Dvojito sklápanej zásuvke zostáva jedna neurčená súradnica bez fyzickej západky; kryt má dve ručné súradnice. Poradie prehrávania tieto uloženia nenahrádza.
- [Potvrdené ukladanie](../project-storage.md) rozlišuje synchrónne localStorage a dokončenú IndexedDB transakciu. Regresie zahŕňajú odložený zápis, novšie úpravy počas zápisu, skutočné prerušenie transakcie po úspechu požiadavky, plnú kvótu a obnovu denníka bez lokálnej značky.
- Priamy vstup do prázdneho editora má tri bežné HTML tlačidlá. Overené cez Enter aj klik na 1440 × 900 a 390 × 844; všetky tri ciele majú výšku najmenej 44 px. Textové kontrasty proti bielemu podkladu: hlavný text 17,85 : 1, vedľajší 7,58 : 1, biely text hlavného tlačidla proti #4f46e5 6,29 : 1. Ide o kontrolu tohto vstupu v svetlom vzhľade, nie celej aplikácie podľa WCAG.

![12 · Priamy začiatok v prázdnom editore](12-empty-editor.png)

![13 · Rovnaké tri možnosti na mobile](13-empty-mobile.png)
