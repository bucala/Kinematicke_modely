# Spoločná mechanická kontrola

Od verzie 2.8.0 používa diagnostika a analýza pohybu rovnaký geometrický graf pre vlastné modely aj päť pripravených šablón. HTML a PDF report preberajú rovnaké výsledky.

## Čo sa vyhodnocuje

- **Telesá:** body a obrysy si zachovávajú lokálnu geometriu; pevné členy zostávajú v svetových súradniciach.
- **Pevné montáže:** nesené diely zachovávajú polohu a orientáciu voči vlastníkovi. Bodový čap nemá samostatnú orientačnú väzbu.
- **Spoje:** otočný kĺb, posuvný kĺb, čap v kulise, vačkový kontakt, vzdialenosť a relatívny uhol používajú rovnaké vyhodnotenie ako vo voľnej kópii. Symbolické spojenie rámu s poháňaným výsuvom sa označuje ako predpísané, nepredstiera nulové rezíduum.
- **Voľné súradnice:** numerická hodnosť Jacobiho matice fyzických väzieb, po zadaní existujúcich pohonov. Nie je to počet posuvníkov prehrávania. Platí pre zobrazenú polohu; úvrate môžu zmeniť miestnu hodnosť.

Základná topológia šablóny sa normalizuje rovnakým prevodom ako voľná kópia. Referenčné rozmery sú z návrhovej polohy, nikdy z práve kontrolovanej vzorky. Natiahnutie dielu sa preto nestratí ani vtedy, keď oba jeho konce zostanú spojené s okolitými dielmi. Odchýlka alebo chýbajúca poloha sa počíta ako neúspešná vzorka aj bez chybového príznaku analytického solvera.

## Výsledky pripravených modelov

| Model | Voľné súradnice po zadaní pohonu |
|---|---:|
| Štvorkĺbový mechanizmus | 0 v bežnej nesingulárnej polohe |
| Kľukový mechanizmus | 0 |
| Výsuv s vyklápacím čelom | 0 |
| Dvojito sklápateľný šuflík | 1; chýba fyzický model zachytenia/uvolnenia zadnej opory |
| Kryt displeja | 2 bez pohonu: posuv čapu a otočenie krytu |

Prehrávanie šuflíka predpisuje uvoľnenie opory. Skutočnú západku alebo doraz nemožno doložiť z referenčného náčrtu. Kryt displeja predpisuje poradie dvoch ručných súradníc; jeden čap v kulise sám toto poradie nevynucuje. Tieto predpoklady ostávajú viditeľné aj vo voľnej kópii a exportovanom reporte.

## Rozsah kontroly

Geometria, väzby, kolízie v modelovaných rovinách a neoverené priestorové vôle sú oddelené. Platné vzorky nedokazujú neprerušenú priechodnosť medzi nimi. Numerický odhad mobility nie je dôkazom funkčnosti západky, pevnosti, trenia ani 3D montáže.
