# Generátor promptov a formát KINMO-MAGIC 1

Generátor je dostupný v **Magic importe po nahratí obrázka**. Pripravuje lokálny textový prompt s pôvodnými rozmermi obrázka, potvrdenou kalibráciou, poznámkami používateľa a prípadnými kandidátmi lokálnej detekcie. Sám nerozpoznáva skryté mechanické uloženie a nevolá externú AI.

## Postup

1. Nahrajte obrázok PNG/JPG/WebP do Magic importu. Ak poznáte rozmer, definujte mierku.
2. Otvorte **Generátor promptov · AI import**. Doplňte známe pevné časti, čapy a očakávaný pohyb.
3. Vygenerujte a skopírujte prompt alebo ho stiahnite ako `.txt`. Do vybranej AI priložte prompt **aj rovnaký pôvodný obrázok**; tlačidlo na stiahnutie obrázka poskytuje pôvodné rozlíšenie, nie zmenšený podklad projektu.
4. JSON odpoveď vložte alebo načítajte zo súboru. Podporovaný je aj jeden Markdown blok `json`.
5. Skontrolujte náhľad nad obrázkom, mierku a pevné/pohyblivé funkčné celky. Všetky navrhnuté väzby aj pohon sú spočiatku vypnuté. Zapnite iba tie, ktorým rozumiete.
6. **Overiť vybrané väzby a pohyb** skúsi 31 polôh navrhnutého pohonu. Bez pohonu kontroluje iba vstupnú polohu. Počet voľných súradníc a chyby sú viditeľné.
7. Potvrďte kontrolu a vložte návrh do kroku Členy a väzby. Ak už sprievodca obsahuje geometriu, návrh ju nahradí; pred vložením na to upozorní. Jeden krok Späť obnoví aj predchádzajúcu mierku. Zrušenie Magic importu obnoví pôvodný projekt. Dokončený projekt uchová označenie AI pôvodu aj všetky nejasnosti z `unknowns`; zobrazia sa v Analýze a zachovajú v `.kinmo`.

## Kontrakt dát

- [JSON Schema](../magic-ai.schema.json) definuje štruktúru; [platný príklad ramena](../examples/magic-ai-arm.json) možno použiť pri integrácii. Príklad nie je rozpoznaním ľubovoľného obrázka.
- `format: "KINMO-MAGIC"`, `version: 1`. Tento formát je návrh pre sprievodcu, nie natívny `.kinmo`. Na samostatný natívny projekt ho prevedie až potvrdený import.
- `image.width/height` sú rozmery pôvodného rastra. **Všetky geometrické súradnice sú absolútne pixely**, X doprava, Y nadol; strednice a obrysy sú z jednej polohy mechanizmu. Import zachová spoločnú mierku X/Y.
- `calibration` je známa úsečka A–B, hodnota `distance` v mm a `axis`: `distance`, `horizontal` alebo `vertical`. Hodnota `null` je prípustná iba vtedy, keď bola mierka už potvrdená v sprievodcovi. Import nesmie zmeniť existujúcu kalibráciu ani začiatok A.
- `bodies` obsahujú tuhé celky: `ground`, `link`, `panel`, `slot`, `rail`. `fixed` znamená pevné voči svetu. `points` určujú os alebo strednicu drážky, `outline` voliteľný uzavretý obrys, `width` šírku v pixeloch.
- `anchors` sú pomenované body telesa s `id`, `x`, `y`, `radius`. Aplikácia ich vytvorí ako pripojené uzly; po pohybe zostávajú pevne na vlastníkovi.
- `attachedTo` je voliteľný vlastník drážky alebo vedenia. Jeho body sú stále v absolútnych pixeloch; aplikácia ich prevedie do lokálneho systému vlastníka. Pohyblivá drážka bez vlastníka sa odmietne.
- `joints` odkazujú na `{body, anchor}`. `revolute` je otočný spoj; `fixed` pevný spoj. `point-path` spája bod s `anchor: "curve"` na drážke alebo vedení. `prismatic` vyžaduje `rail`. Každý spoj má odôvodnenie `evidence`, ktoré vidí používateľ.
- `driver` je `null` alebo jeden navrhnutý pohon. `rotary` používa stupne a pomenovanú kotvu ako stred otáčania; `linear` milimetre a smer `axisDeg`. Pohon sa zapne iba výslovným výberom v kontrole.
- `unknowns` obsahuje nejasné spoje, chýbajúce rozmery a otázky. AI nesmie chýbajúce uloženie nahradiť vymysleným pevným čapom alebo motorom.

## Overenie a hranice

Limit odpovede je 2 MB; najviac 40 telies, 12 kotiev na teleso, 64 vrcholov, 120 navrhnutých väzieb a 24 nejasností. Výsledný projekt podlieha aj natívnemu limitu 120 prvkov/240 väzieb. Kontrolujú sa duplicity ID, odkazy, vlastníctvo, typy spojov, rozmery, neplatné obrysy a zmena zdrojového obrázka. HTML ani JavaScript sa nevykonávajú; texty v náhľade sa escapujú. Parsovanie a generovanie neodosielajú obrázok ani projekt na sieť.

Test vzoriek nie je dôkazom celého spojitého pohybu, výrobnej realizovateľnosti alebo správneho rozpoznania z perspektívy. Platný JSON môže stále opisovať nesprávny mechanizmus; preto zostáva kontrola funkčných celkov a jednotlivých väzieb súčasťou importu.
