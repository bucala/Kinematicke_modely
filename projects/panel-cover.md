# Zakrytovanie displeja ovládacieho panelu

Samostatný pripravený projekt `panel-cover`, dostupný cez názov projektu v hlavičke vedľa dvojito sklopeného šuflíka. Každé otvorenie alebo duplikovanie vytvorí nové ID; uložené projekty sa neprepisujú.

Model vychádza z troch dodaných CAD pohľadov. Viditeľná bočnica krytu má drážku s pozdĺžnou časťou a zahnutým koncom; čap zostáva na pevnom paneli. Dĺžka panela 500 mm, krytu 340 mm, displeja 220 mm, drážka široká 12 mm a čap Ø10 mm sú **odhady**, nie kóty odmerané z CAD. Referenčné SVG je schéma tohto modelu, nie originálny CAD obrázok.

Predvolená postupnosť je **vysunúť → preklopiť o 180°**. V okne **Rozmery a pohyb krytu** možno zvoliť aj **preklopiť → zasunúť pod panel**, zmeniť geometriu a rozdeliť fázy medzi 10 a 90 %. Hlavné polohy sú Zakryté, Vysunuté/Preklopené a Odkryté. Posuvník zobrazuje percentá priebehu, nie lineárny zdvih.

Ide o ručne ovládaný diel: samotný čap v jednej drážke neurčuje poradie posuvu a rotácie. Model ich predpisuje ako postupnosť operátora, nevymýšľa skrytý motor ani západku. Krivka je pevnou súčasťou krytu a pri každej polohe sa kontroluje vzdialenosť čapu od nej. Časovanie oboch fáz je hladké. Bočná projekcia neoveruje priestorové vôľe medzi vrstvami, funkciu dorazov či pevnosť; tieto detaily z obrázkov nemožno určiť.

Rozmery a postupnosť sa ukladajú do `.kinmo`, JSON aj pri duplikovaní. SVG, PDF a DXF obsahujú skutočný obrys krytu a polohu drážky. Voľná kópia zachová aktuálnu polohu, čap a drážku pevne na kryte, ale predpísaná postupnosť sa neprenáša. Na výpočet síl treba doplniť skutočné uloženie a pohon; percentuálny postup nie je silový ani elektrický model.
