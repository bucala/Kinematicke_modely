# Analýza fungovania modelu aplikácie Kinematika

Stav kódu: vetva `main` po PR #6 (december 2026). Merania v tomto dokumente sú urobené priamo nad zdrojovým kódom (`engine.js`, `physics.js`, `editor.js`) v Node.js 22 na jednom jadre bez spomalenia. Postup je opísaný v časti [Ako sa meralo](#ako-sa-meralo).

## Zhrnutie

Model aplikácie je postavený dobre pre to, na čo vznikol: rovinné mechanizmy s jedným pohonom, desiatkami dielov a pružnými prvkami. Výpočty sú deterministické a šablóny (zásuvka, štvorkĺb, kľuka, dvojitý šuflík) sa riešia presne, vzorcom, za zlomok milisekundy. Dynamika s jednou zovšeobecnenou súradnicou sedí s analytickou periódou kyvadla na 0,1 %.

Najväčšie slabiny merania potvrdili na štyroch miestach (všetky body z časti 3 sú už opravené, pozri ich stav):

| Priorita | Zistenie | Dôsledok pre používateľa |
|---|---|---|
| **1** | Riešič vlastných modelov (postupná projekcia väzieb) nekonverguje na dlhších reťazcoch | Zostaviteľný mechanizmus so 16 stupňami sa hlási ako **zablokovaný** (odchýlka 0,17 mm). Newtonova metóda ten istý stav vyrieši na 10⁻⁷ mm za 4 iterácie. |
| **1** | Poloha je „zablokovaná“ pri **akomkoľvek** hlásení, aj pri kolízii alebo varovaní | Varovanie zastaví prehrávanie rovnako ako nesplniteľná väzba. |
| **2** | Kolízie sa kontrolujú iba medzi osami ramien a dosiek | Prekrytie hrubých dielov, prienik do obrysu rámu a kríženie pri konci ramena sa **nezachytí**. Stav „Pohyb bez kolízií“ preto môže zavádzať. |
| **2** | Ťahanie poháňaného mechanizmu za teleso hľadá polohu v celom rozsahu | 79 riešení pri každom pohybe myši (76 ms na vlastnom modeli). Pri bode, ktorý sa v rozsahu vyskytne dvakrát, poloha **preskočí** (štvorkĺb: 61 preskokov na 150 pohybov). Opravené, pozri 3.4. |
| **2** | Dynamika voľných telies funguje iba so pružinou alebo piestom | Obyčajné kyvadlo na čape iba s gravitáciou dynamika odmietne. Opravené, pozri 3.5. |

## 1. Vrstvy modelu

```
Projekt (.kinmo, JSON)            engine.js  validateProject, makeElement, preset
  ├─ prvky, väzby, kóty, dráhy
  ├─ parametre šablóny
  └─ nastavenie simulácie
        │
        ▼
Geometria prvkov                   engine.js  bodyPose, genericPath, camProfile
        │
        ▼
Riešič polohy pre motion q         engine.js  solve → šablóna analyticky
  │                                            → solveExtras (vlastné diely)
  │                                            → solveElastic (pružiny, piesty)
  │                                            → kontrola kolízií
  ├─ Úprava geometrie              editor.js  design (bez vynútenia väzieb)
  └─ Vzorky celého rozsahu         engine.js  sample (121 polôh)
        │
        ▼
Diagnostika                        editor.js freedom, workbench.js constraints/diagnose
Dynamika (odhadová)                physics.js prepare/step (3 režimy)
Vykreslenie                        app/scene.js sceneMarkup → patchScene
Uloženie                           app/projects.js localStorage, export .kinmo
```

### 1.1 Dátový model projektu

- **Jednotky:** dĺžky v mm, uhly v stupňoch, sila v N, hmotnosť v kg, moment zotrvačnosti v kg·m². Fyzika interne prepočíta všetko na SI.
- **Súradnice:** obrazovkové (os y nadol). Uhly sa merajú proti smeru hodinových ručičiek, ako pri osi y nahor (`along` odčítava sínus).
- **Prvky** (`K.TYPES`): rám, lineárne vedenie, rameno, kulisa, vačka, čap, uzol, sklápacie čelo, elektromotor, tlačná a ťažná pružina, tlačný a ťažný piest. Každý má polohu začiatku A, uhol, dĺžku, hrúbku, hmotnosť a voliteľne obrys (3–64 vrcholov).
- **Hierarchia:** prvok môže sedieť na nosnom telese (`parentId`, `parentPoint`). Validácia zakazuje cykly. Pevná zostava (`rigidAssemblyId`) spojí viac dielov do jedného tuhého telesa.
- **Väzby:** otočná, posuvná, čap vo vedení, kontakt vačky, pevná vzdialenosť, pevné spojenie, rovnobežnosť, pevný uhol. Otočná a posuvná môžu mať limity.
- **Pohon:** vlastný model smie mať **jeden** nezávislý pohon (otočný alebo lineárny). Viac pohonov rieši časový program (`driveProgram`) v pokročilých nástrojoch.
- **Limity:** najviac 120 prvkov a 240 väzieb; predloha do 350 kB; Bézierova kulisa 2–32 riadiacich bodov.
- **Validácia** (`validateProject`) prvky normalizuje, orezáva čísla na rozsahy a odmieta neplatné odkazy. Nástroje preto môžu predpokladať čistý vstup.

### 1.2 Riešič polohy

`K.solve(project, q)` vypočíta polohu všetkých dielov pre polohu pohonu `q`.

1. **Šablóny** (zásuvka, štvorkĺb, kľuka, dvojitý šuflík) majú **analytické riešenie**: priesečník kružníc, priesečník kružnice s krivkou kulisy. Vetva zostavy sa volí stabilne (napríklad štvorkĺb podľa strany priamky), takže pri otáčaní nepreskakuje.
2. **Vlastné diely** (`solveExtras`) rieši postupná projekcia väzieb (Gauss–Seidel):
   - poháňaný diel dostane polohu priamo z `q`;
   - v každom prechode sa každá väzba opraví posunom a natočením dielov, vážených podľa vzdialenosti bodu od ťažiska;
   - nepohyblivé sú rám, kulisa, lineárne vedenie, ukotvené a poháňané diely;
   - koniec: odchýlka pod 10⁻⁴ mm alebo uhol, prípadne po 180 prechodoch, ak sa chyba za 30 prechodov nezlepší aspoň o 1 %; strop je 1200 prechodov.
3. **Pružiny a piesty** (`solveElastic`) **nie sú väzby**. Ich dĺžka sa odvodí z montážnych bodov, voľné spoločné čapy pružín tvoria „pružné uzly“ (graf `elasticGraph`) a kontroluje sa iba pracovný rozsah dĺžky.
4. **Kolízie:** kríženie osí ramien a dosiek (bez 2,5 % pri koncoch), ložisko širšie ako drážka, pri zásuvke steny korpusu.
5. **Výsledok:** polohy, rezíduá a hlásenia. Poloha je **zablokovaná, ak existuje akékoľvek hlásenie** (`blocked: issues.length > 0`).

Tolerancia splnenia väzby je pevná: **0,05 mm** a 0,05°.

### 1.3 Úprava geometrie a vzorky pohybu

- **Úprava geometrie** (`E.design`) diely iba rozmiestni podľa ich údajov, väzby nevynucuje. Preto sa v nej dá voľne kresliť a nesúlad ukáže diagnostika.
- **Vzorky** (`K.sample`) sú 121 polôh celého rozsahu pohonu. Používajú sa pre dráhy, graf, analýzu, hranice prehrávania a dynamiku. Každá poloha začína z predchádzajúcej (pokračovanie). Pri určených mechanizmoch je výsledok totožný s riešením od nuly a výpočet je 1,5–6× rýchlejší.

### 1.4 Diagnostika

- **Stupne voľnosti** (`E.freedom`): numerický Jacobián rovníc väzieb (malé posuny x, y a uhla voľných dielov) a jeho hodnosť Gaussovou elimináciou s prahom 10⁻⁵. Výsledok je „voľné súradnice navyše oproti pohonu“ a smery, ktorými sa diel ešte môže hýbať.
- **Väzby** (`W.constraints`) majú odchýlku polohy a uhla pre každú väzbu.
- **Kontrola modelu** (`W.diagnose`) dáva odporúčania. Počas ťahania sa obnovuje najviac raz za 500 ms.

### 1.5 Pružné prvky

| Prvok | Silový zákon | Poznámka |
|---|---|---|
| Tlačná pružina | F = k · (l₀ − l) pri stlačení, inak 0 | k zo sily a zdvihu alebo priamo |
| Ťažná pružina | F = −(F₀ + k · (l − l₀)) pri natiahnutí | predpätie F₀ |
| Tlačný / ťažný piest | konštantná sila s progresiou po zdvihu | voliteľne iba tlmič |
| Tlmenie | −c · v podľa smeru (stláčanie / naťahovanie) | po pustení sa pridá „návratové tlmenie“ 200 N·s/m |

### 1.6 Dynamika (odhadová)

`P.prepare` vyberie jeden z troch režimov:

1. **Jedna zovšeobecnená súradnica** (poháňaný mechanizmus). Zo vzoriek pohybu (v aplikácii 121, inak 241) sa po krokoch vypočíta efektívna hmotnosť m(q), gravitačný člen a Jacobiány dĺžok pružných prvkov. Pohybová rovnica je m(q)·q̈ + ½·m′(q)·q̇² = Q (Lagrangeova rovnica pre jeden stupeň voľnosti) s Coulombovým trením a tlmením. Integrácia je polo-implicitný Euler, dorazy sa hľadajú bisekciou.
2. **Voľné tuhé telesá** spojené s pružinami alebo piestami. Sily sa pripočítajú k rýchlostiam a polohy sa potom premietnu na väzby riešičom (projekcia). Rýchlosti sa odvodia z premietnutých polôh.
3. **Pružné uzly:** voľné spoločné čapy pružín ako hmotné body.

Krok integrácie sa odvodí zo stability: tuhosť, hmotnosť, tlmenie. Od PR #6 má fyzika na jeden snímok časový rozpočet 9 ms.

Kontakt vačky je kinematický (trvalý dotyk). Pružný kontakt s odtrhnutím valčeka je samostatná voľba.

### 1.7 Vykreslenie a uloženie

- **Scéna** sa skladá z častí; prepíšu sa iba tie, ktoré sa zmenili (PR #5). Zoom a posun počas gesta iba transformujú hotový obraz (PR #6).
- **Uloženie:** všetky projekty sú v jednom kľúči `localStorage` (JSON pole). Automatické uloženie nastane 1,4 s po zmene. História Späť má 60 krokov a snímky zdieľajú reťazce (napríklad obrázky predlohy).

## 2. Merania

### 2.1 Riešič na šablónach a typických modeloch

| Model | Prvky / väzby | ms na riešenie | Prechody (od nuly / s pokračovaním) | 121 vzoriek | Max. odchýlka |
|---|---|---|---|---|---|
| Šablóna zásuvka | 6 / 5 | 0,04 | analyticky | 17 ms | 0 |
| Šablóna štvorkĺb | 4 / 4 | 0,01 | analyticky | 2 ms | 0 |
| Šablóna kľuka | 5 / 4 | 0,01 | analyticky | 2 ms | 0 |
| Šablóna dvojitý šuflík | 13 / 8 | 0,13 | analyticky | 58 ms | 0 |
| Kľuka ako vlastný model | 5 / 4 | 1,81 | 67 / 2 | 17 ms | 0,0001 mm |
| Zostavy z knižnice (vedenie, rameno, kulisa, čelo, piest) | 2–4 / 0–2 | 0,01–0,08 | 1 / 1 | 2–5 ms | 0 |

Pre bežné modely je riešič rýchly a presný.

### 2.2 Riešič na dlhších reťazcoch

Viacstupňový kĺbový mechanizmus: kľuka poháňa reťaz štvorkĺbov, každý stupeň pridá ojnicu a vahadlo na pevnom čape. Mechanizmus je určený (0 voľných súradníc). Kľuka sa pohne o ±5° od zostavenej polohy, kde riešenie určite existuje.

| Stupne | Telesá / väzby | Riešič aplikácie: odchýlka | Zablokované | ms | Newton (LM): odchýlka | Iterácie | ms |
|---|---|---|---|---|---|---|---|
| 4 | 15 / 13 | 0,0001 mm | nie | 23–30 | 2·10⁻⁷ mm | 3 | 3–5 |
| 8 | 27 / 25 | 0,02 mm | nie (tesne pod toleranciou) | 34–40 | 1·10⁻⁹ mm | 4 | 12–13 |
| 16 | 51 / 49 | **0,17 mm** | **áno** | 49–53 | 6·10⁻⁸ mm | 4 | 14–36 |

Postupná projekcia sa na dlhom reťazci zasekne: chyba sa šíri po jednej väzbe za prechod a po 180–320 prechodoch sa zlepšuje o menej ako 1 % za 30 prechodov, takže riešič skončí. Výpočet 61 vzoriek pri 16 stupňoch trvá 2,5 s. Newtonova metóda (Levenberg–Marquardt) s hrubým numerickým Jacobiánom a hustou elimináciou rieši ten istý stav presne a rýchlejšie.

### 2.3 Odhad stupňov voľnosti

| Model | Výsledok | Hodnotenie |
|---|---|---|
| Štvorkĺb s pohonom, kľuka 37°, 90°, 200° | 0 voľných | správne |
| Štvorkĺb s pohonom, všetky ramená na jednej priamke | 1 voľná | správne: singulárna poloha (úvrať) |
| Kľuka ako vlastný model bez pohonu | 1 voľná | správne |
| Zostava kulisy bez ukotvenia | 2 voľné | správne (čap po kulise + otáčanie ramena) |

Odhad funguje. V singulárnej polohe ukáže súradnicu navyše, aplikácia to však nepomenuje ako úvrať.

### 2.4 Dynamika

**Kyvadlo s pohonom** (jedna zovšeobecnená súradnica, tyč 200 mm, 1 kg, bez tlmenia a trenia), perióda v porovnaní s analytickým fyzikálnym kyvadlom vrátane opravy na amplitúdu:

| Amplitúda | Simulácia | Analyticky | Rozdiel |
|---|---|---|---|
| 5° | 0,7333 s | 0,7329 s | +0,06 % |
| 30° | 0,7450 s | 0,7453 s | −0,03 % |
| 60° | 0,7867 s | 0,7859 s | +0,10 % |

Celková energia počas 30 s kolíše o ±3 %, bez trvalého úbytku či nárastu.

**Rameno so ťažnou pružinou** (voľné teleso, projekcia na väzby, bez tlmenia): maximálna kinetická energia v kmitoch zostáva 6,66 J počas 4,5 s. Projekcia teda viditeľne neutlmuje.

**Kyvadlo bez pohonu, iba gravitácia:** dynamika ho **odmietne** („Zostáva 1 voľných súradníc“). Režim voľných telies sa zapne iba pre diely spojené s pružinou alebo piestom.

### 2.5 Kolízie

| Situácia | Zachytené |
|---|---|
| Osi dvoch ramien sa pretínajú v strede | áno |
| Dve ramená hrúbky 40 mm, osi 20 mm od seba (prekrytie 20 mm) | **nie** |
| Osi sa pretínajú 2 mm od konca ramena | **nie** |
| Rameno prechádza obrysom pevného rámu | **nie** |
| Dve dosky cez seba | **nie** |

### 2.6 Ťahanie poháňaného mechanizmu za teleso

| Model | Riešení na jeden pohyb myši | ms | Nájdená / skutočná poloha |
|---|---|---|---|
| Dvojitý šuflík | 79 | 13 | 111 / 111 |
| Zásuvka | 79 | 5,5 | 111 / 111 |
| Kľuka ako vlastný model | 79 | **76** | 5,99 / 111 (pozri poznámku) |
| Rameno s pohonom | 79 | 0,8 | 133,2 / 133,2 |

`K.inverseDrive` prejde 51 polôh celého rozsahu a potom 14 krokov ternárneho hľadania. Okolie aktuálnej polohy nepoužije, a keď sa ťahaný bod v rozsahu vyskytne dvakrát, môže preskočiť na druhú polohu.

**Oprava pôvodného záveru:** rozdiel 5,99 / 111 pri kľuke nebol preskok. V tomto prevedenom modeli sa ťahaný bod s pohonom vôbec nehýbe, takže každá poloha je rovnako blízko. Preskakovanie sa potvrdilo na štvorkĺbe s plnou otáčkou kľuky, kde koniec vahadla prejde každou polohou dvakrát: pri sledovaní dráhy vahadla 150 pohybmi myši doterajšie hľadanie preskočilo 61-krát.

### 2.7 Konzistencia vetiev

Štvorkĺb s plnou otáčkou kľuky (0–360°): živá poloha riešená od nuly a dráha riešená s pokračovaním sa zhodujú vo všetkých 361 polohách. Pri určených mechanizmoch vetva nepreskakuje.

## 3. Zistenia a odporúčania

### 3.1 Riešič vlastných modelov: Newtonova metóda (priorita 1)

> **Stav: implementované.** Po 20 prechodoch projekcie bez konvergencie prevezme Levenberg–Marquardt (`newton` v `solveExtras`). Reťaz 16 stupňov: odchýlka 0 namiesto 0,17 mm, 6–15 ms namiesto 35–50 ms na polohu, 61 vzoriek 0,34 s namiesto 2,6 s.

**Problém:** postupná projekcia konverguje lineárne a na dlhých alebo tuhých reťazcoch sa zastaví nad toleranciou. Výsledok je falošné zablokovanie (2.2) a pomalé vzorky (2,5 s za 61 polôh pri 51 telesách).

**Návrh:** Newton–Raphson alebo Levenberg–Marquardt nad rovnicami väzieb.

- Rovnice aj ich Jacobián už prakticky existujú v `E.freedom` (rezíduá väzieb pre x, y a uhol každého voľného telesa). Stačí ich zdieľať a namiesto hodnosti riešiť sústavu.
- Jacobián je riedky (väzba zasahuje dve telesá), takže aj pri 120 prvkoch ide o malé sústavy.
- Súčasnú projekciu ponechať ako lacný prvý krok (zahriatie) a pre limity, kulisy a kontakt vačky, kde sú rovnice nehladké.
- Prínos: presnosť 10⁻⁶ mm, konvergencia za 3–6 iterácií, spoľahlivé hlásenie „nedá sa zostaviť“ (Jacobián so zníženou hodnosťou pomenuje singularitu).

### 3.2 Závažnosť hlásení (priorita 1)

> **Stav: implementované.** Výsledok má `infeasible` a `collisionIssues`; voľba simulácie `stopOnCollision` (predvolene zapnutá) určuje, či kolízia zastaví pohyb. Doraz pružného prvku zostáva medzi tvrdými problémami.

**Problém:** `blocked = issues.length > 0`. Kolízia, pružina mimo rozsahu a nesplniteľná väzba sa správajú rovnako: zastavia prehrávanie, ťahanie aj dynamiku.

**Návrh:** rozdeliť hlásenia na:

- **nemožné:** väzba sa nedá splniť;
- **mimo dovoleného:** doraz pružiny alebo piesta, limit kĺbu;
- **varovanie:** kolízia, ložisko širšie ako drážka.

Prehrávanie zastaví iba „nemožné“ a „mimo dovoleného“, kolízia sa vyznačí a voliteľne zastaví. Používateľ si tak môže pozrieť pohyb aj s prekrytím.

### 3.3 Kolízie podľa tvaru dielov (priorita 2)

> **Stav: implementované.** `partCollisions` v `engine.js`: kapsuly, obdĺžniky a polygóny s prahom prekrytia 0,5 mm a pravidlami vynechania (kĺb, spoločný čap, nosné teleso, pevná zostava, rovina, kulisa, vedenie, čap, pružný prvok, motor, rám bez obrysu, diel s obrysom prekrytý už v nakreslenej polohe = vrstva). Všetkých 11 prípadov z 2.5 a doplnkových prípadov (dotyk bez prekrytia, kĺby, roviny) dáva očakávaný výsledok; na 19 modeloch z testov nepribudla falošná kolízia.

**Problém:** kontroluje sa iba prienik osí (2.5).

**Návrh:**

- ramená ako kapsuly (úsečka + polomer = polovica hrúbky): presná a lacná vzdialenosť úsečka–úsečka;
- dosky, rám a vlastné obrysy ako polygóny: test oddeľujúcej osi (SAT) pre konvexné časti, prípadne rozklad nekonvexných;
- vylúčiť iba dvojice dielov spojené tým istým kĺbom, nie celé konce;
- rešpektovať roviny (`plane`), ktoré už existujú.

Pri desiatkach dielov stačí hrubý filter obdĺžnikmi (AABB), cena je zanedbateľná oproti riešeniu.

### 3.4 Ťahanie za teleso: lokálne hľadanie (priorita 2)

> **Stav: implementované.** `K.inverseDrive` s `current` hľadá Gauss–Newtonovou metódou od aktuálnej polohy; celý rozsah prehľadá (zo vzoriek, bez riešení) iba pri vzdialenosti kurzora nad 40 px. Štvorkĺb, 150 pohybov po dráhe vahadla: 1 zmena smeru v úvrati namiesto 61 preskokov, 5,3 riešenia na pohyb namiesto 55–79. Šablóny: 3–6 riešení a 0,07–0,17 ms na pohyb namiesto 54–57 riešení a 0,7–3,2 ms.

**Problém:** 79 riešení na pohyb myši a preskakovanie medzi polohami (2.6).

**Návrh:** začať od aktuálnej polohy `q` a hľadať lokálne: 1D Newton s deriváciou z dvoch susedných riešení alebo zlatý rez v úzkom okne. Globálny prechod rozsahom použiť iba vtedy, keď sa lokálne nenájde nič blízko kurzora. Typicky 3–6 riešení na pohyb a žiadne skoky.

### 3.5 Dynamika voľných telies aj bez pružín (priorita 2)

> **Stav: implementované.** Voľné telesá s gravitáciou sa simulujú, ak sú uložené (kĺb, kulisa, nosné teleso, montáž). Diely hýbané iba gravitáciou sa premietajú podľa hmotnosti a momentu zotrvačnosti okolo ťažiska s krokom 0,25 ms: perióda kyvadla −0,08 % (10°) a −0,12 % (45°), numerické tlmenie asi 0,7 % amplitúdy na kmit. Pružinové zostavy ponechávajú pôvodnú projekciu, ktorá ich energiu drží.

**Problém:** `prepareBodies` vyžaduje, aby voľný diel bol prepojený s pružným prvkom. Kyvadlo, padajúca klapka alebo páka s protizávažím sa simulovať nedajú.

**Návrh:** povoliť režim voľných telies pre každý diel s kladnou hmotnosťou, keď je zapnutá gravitácia alebo je nastavená vonkajšia sila. Integrátor a projekcia už fungujú (2.4).

### 3.6 Integrácia tlmenia (priorita 3)

> **Stav: implementované pre čapy a uzly** (diely bez natočenia), kde krok obmedzovalo najviac: tlmenie sa rieši implicitne maticou c·u·uᵀ pre každý pružný prvok, krok obmedzí iba tuhosť (0,89 ms namiesto 0,20 ms). Ramená a dosky ponechávajú explicitné tlmenie s rezervou 2,5×.

Explicitné tlmenie potrebuje krok pod 2·m/c. Ľahký čap s tlmenou pružinou (0,1 kg, 200 N·s/m) dával krok 25 µs. PR #6 to zmiernil rezervou 2,5× a rozpočtom 9 ms na snímok. Trvalé riešenie je implicitné tlmenie (rýchlosť po kroku = (v + a·h) / (1 + c·h/m) v smere prvku), ktoré je stabilné pri ľubovoľnom kroku. Krok potom obmedzí iba tuhosť.

### 3.7 Menšie zistenia (priorita 3)

> **Stav: implementované** pomenovanie úvratí (`singular` v `E.freedom`), tolerancia väzieb ako nastavenie projektu (`simulation.tolerance`, `K.toleranceOf`) a IndexedDB ako záloha a pokračovanie úložiska. Viac pohonov naraz zostáva cez časový program pohonov.

- **Singulárne polohy:** odhad stupňov voľnosti v úvrati ukáže súradnicu navyše (2.3). Bolo by užitočné to pomenovať („úvrať: smer pohybu nie je určený“) a vyznačiť úvrate v grafe pohybu.
- **Pevná tolerancia 0,05 mm** sa nemení s mierkou modelu. Pri modeloch v metroch alebo pri jemnej mechanike by sa hodila relatívna tolerancia alebo voľba v nastaveniach.
- **Jeden nezávislý pohon** je zámerné obmedzenie; časový program pohonov ho obchádza. Pri prechode na Newtonovu metódu by sa dalo povoliť viac pohonov naraz, lebo každý je iba ďalšia rovnica.
- **Kapacita vs. výkon:** validácia dovolí 120 prvkov a 240 väzieb, no riešič pri 51 telesách potrebuje 35–50 ms na polohu (2.2). Bez zmeny riešiča budú najväčšie povolené modely trhané.
- **Uloženie:** všetky projekty v jednom kľúči `localStorage` (limit prehliadača býva okolo 5 MB). Pri viacerých projektoch s predlohami hrozí zaplnenie. Aplikácia to síce hlási a ponúka export, no IndexedDB (už ho používa debug režim) by tento limit odstránila.
- **Kontakt vačky** je v kinematike vždy trvalý. Odtrhnutie valčeka ukáže iba pružný kontakt v dynamike, čo treba v návode zdôrazniť pri návrhu vačiek s veľkým zrýchlením.

### 3.8 Silné stránky, ktoré treba zachovať

- Analytické šablóny: presné, rýchle a so stabilnou vetvou.
- Deterministické výsledky a čistá validácia vstupu.
- Dynamika jedného stupňa voľnosti je fyzikálne správna (perióda na 0,1 %, energia bez driftu).
- Pokračovanie vo vzorkách drží vetvu a zrýchľuje výpočet.
- Rozsiahle testy: 862 jednotkových testov a kontroly v reálnom prehliadači (výkon, dotyk, preklady, kontextové ponuky).

## 4. Navrhované poradie prác

| Krok | Obsah | Odhad prínosu |
|---|---|---|
| 1 | Závažnosť hlásení (3.2) | Malá zmena, okamžite menej falošných zastavení |
| 2 | Newtonov riešič pre vlastné modely (3.1) | Spoľahlivosť pri väčších modeloch, 3–10× rýchlejšie vzorky |
| 3 | Lokálne hľadanie pri ťahaní za teleso (3.4) | Plynulé ťahanie, žiadne skoky |
| 4 | Kolízie podľa tvaru (3.3) | Dôveryhodný stav „bez kolízií“ |
| 5 | Voľné telesá s gravitáciou a implicitné tlmenie (3.5, 3.6) | Širšie použitie dynamiky |
| 6 | Pomenovanie úvratí, relatívna tolerancia, IndexedDB (3.7) | Menšie vylepšenia |

Každý krok by mal mať vlastnú kontrolu: napríklad reťaz 16 stupňov z časti 2.2 ako test riešiča a prípady z 2.5 ako testy kolízií.

## Ako sa meralo

- **Prostredie:** Node.js 22 bez spomalenia CPU. Na zistenie počtu prechodov riešiča bola použitá dočasná kópia `engine.js` s počítadlom; repozitár sa nemenil.
- **Modely:** šablóny z `K.preset`, zostavy z `WF.kit`, šablóna štvorkĺbu a kľuky prevedená na vlastný model a reťaz štvorkĺbov generovaná skriptom. Reťaz: kľuka 40 mm, vahadlá 80 + 10·i mm na pevných čapoch po 100 mm, ojnice s dĺžkou podľa zostavenej polohy.
- **Newton (LM):** premenné x, y a uhol každého voľného ramena, rovnice otočných väzieb, numerický Jacobián (h = 10⁻⁶), tlmené normálne rovnice, hustá Gaussova eliminácia.
- **Kyvadlo:** tyč 200 mm a 1 kg na pevnom čape, gravitácia 9,81 m/s², bez tlmenia a trenia, krok volania 1/600 s. Perióda je z prechodov rýchlosti nulou. Analytická hodnota je T₀ = 2π·√(I / (m·g·d)) s I = m·L²/3, d = L/2, s opravou na amplitúdu 1 + θ²/16 + 11θ⁴/3072.
