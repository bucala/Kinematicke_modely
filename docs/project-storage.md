# Potvrdené uloženie projektov

Lokálne projekty zostávajú vo formáte `kinematika.projects.v1`. Úspešný synchrónny zápis do localStorage možno potvrdiť okamžite. Pri prekročení kvóty sa zobrazí **Ukladá sa…** a potvrdenie **Uložené lokálne** príde až po `IndexedDBTransaction.oncomplete`.

Zápisy do IndexedDB prechádzajú jedným poradím. Projektový zoznam a jeho denník sú v jednej transakcii. Denník uchová posledný potvrdený obsah, predchádzajúci obsah localStorage a ID vybraného projektu. Ak prehliadač nedokáže zapísať ani malú značku fallbacku, ďalší štart vie rozpoznať starý lokálny obsah a obnoviť potvrdenú databázovú verziu. Starší zápis nesmie nahradiť novší projekt ani označiť ďalšie úpravy za uložené.

Otvorenie iného projektu počká na uloženie pôvodného a znovu skontroluje jeho ID aj obsah. Ak používateľ počas čakania pokračoval v úpravách, editor zostane otvorený. Magic Finish drží pôvodný projekt aj fotografiu až do potvrdenia zápisu. Chybná transakcia ponechá neuložené zmeny a možnosť exportu .kinmo. Pri zatváraní stránky s nepotvrdeným zápisom sa použije štandardné upozornenie prehliadača.

Štart už neprepisuje databázovú zálohu automaticky obsahom localStorage. Ak sa nájde rozdielny fallback, ktorý nemožno bezpečne priradiť k aktuálnej lokálnej verzii, oba obsahy zostanú zachované. V Projektoch možno jednotlivé obnovené verzie stiahnuť ako .kinmo pred pokračovaním v ukladaní. Nie je to synchronizácia viacerých zariadení ani automatické zlučovanie zmien medzi kartami.
