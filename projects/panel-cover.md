# Zakrytovanie displeja ovládacieho panelu · opravené funkčné celky

Pripravený projekt `panel-cover`, dostupný v Projektoch vedľa dvojito sklopeného šuflíka. Verzia modelu 2 nahrádza nesprávne priradenie dielov z 2.6.0.

## Mechanické uloženie

- **Pevný rám, displej, stojan a ovládacie prvky** zostávajú v svetových súradniciach.
- **Samostatné pevné plechové krytovanie** nesie nepohyblivú drážku J.
- **Pohyblivý kryt displeja** je tuhé teleso s pevným miestom vodiaceho čapu.
- **Čap je pevne na kryte** a jeho stred sa pohybuje po strednici pevnej kulisy. Pomer čapu Ø10 mm a šírky drážky 12 mm je kontrolovaný.

Plech a kryt už netvoria jeden nesprávne pohybujúci sa diel. Pri každej polohe sa kontroluje čap v kulise aj jeho tuhé pripojenie ku krytu. Voľná kópia obsahuje skutočné pripojenia: drážka k pevnému plechu, čap ku krytu a väzba bod–dráha. Jej nezávislé vyhodnotenie dáva **dve fyzické voľnosti**: posuv po J a otočenie krytu okolo čapu.

## Ovládanie

Prehrávanie a časová os 0–100 % skladajú ručnú postupnosť **vysunúť → preklopiť o 180°**. V nastaveniach možno zmeniť poradie na **preklopiť → zasunúť pod panel**, rozmery a hranicu fáz.

V Simulácii môžete čap ťahať po pevnej kulise; ťahanie krytu ho otáča okolo čapu. Vo vlastnostiach sú aj samostatné posuvníky pre oba pohyby a tlačidlo **Späť k postupnosti**. Ručná skúška je dočasná poloha, podobne ako iné skúšky v simulácii; prehrávanie obnoví pripravený cyklus. Voľná kópia zachová práve zobrazenú polohu vrátane ručnej skúšky. Uloženie pripraveného projektu zachováva jeho rozmery a postupnosť, nie dočasné ručné vychýlenie.

Predvolené odhady: panel 500 mm, kryt 340 mm, displej 220 mm, drážka 12 mm a čap Ø10 mm. Základné rozmery sú oddelené od rozbaliteľných podrobností displeja a vedenia. Každá zmena má jeden krok Späť. Staré pripravené projekty sa pri otvorení prevedú na opravenú topológiu; ich ID, nastavené rozmery a pridané vlastné prvky zostávajú zachované.

## Čo je odhad

Vychádzame z požiadavky, že plech s kulisou je pevný a čap patrí pohyblivému krytu. Dodané tri CAD pohľady neurčujú presné rozmery, počet skrytých čapov, uloženie na opačnej strane, západku alebo priestorové vôľe. Jeden čap v drážke sám mechanicky neurčuje poradie posuvu a rotácie; model preto jasne zobrazuje dva ručné vstupy a nevymýšľa skrytý motor ani druhý vodiaci prvok.

Analýza kontroluje geometriu čapu a tuhosť krytu, nenahrádza overenie priestorových kolízií. Výpočet síl vyžaduje skutočné uloženie a spôsob ručného ovládania. SVG predlohy je nová schéma tohto modelu, nie pôvodný CAD obrázok.
