# Bearly Friends • eerste versie

De portfolio houdt zijn eigen navigatie. Open `/games` rechtstreeks. Kies NL, EN of AR rechtsboven. Speel met een bijnaam. De maker heeft geen account nodig.

## Lokaal zonder npm of database

Draai vanuit de projectmap met Node 22 of nieuwer

```sh
node preview.mjs
```

Open http://127.0.0.1:4173/games en probeer de uitnodiging op dezelfde computer in een privévenster. De lokale demo schrijft naar ~/.bearly-local. Stop met Ctrl+C. De uitnodiging werkt lokaal alleen op dezelfde computer. Gebruik voor andere telefoons de gehoste versie.

Automatische controles

```sh
node --test server/bears.test.mjs
```

## Op Render

Gebruik de bestaande frontend en API. Test deze branch eerst op een aparte preview met een eigen database. Controleer vóór publicatie de bestaande portfolio, de API en de spelroutes.

1. Stel op de API-service de geheime DATABASE_URL in op de interne URL van een blijvende PostgreSQL-database. Gebruik de bestaande PG_SSL-configuratie voor die verbinding. De bestaande portfolio initialiseert ook zijn eigen tabellen bij het activeren van DATABASE_URL. Bewaar bestaande JSON-gegevens voordat je omschakelt. De games maken bij het eerste gebruik bear_games aan. De databaserol moet tabellen mogen maken.
2. Alternatief zonder SQL voor één serverproces is BEAR_DATA_DIR op een gemounte persistente schijf. Gebruik geen tijdelijke map. Op Render weigeren de games opslag zonder DATABASE_URL of BEAR_DATA_DIR.
3. Behoud de bestaande API-instellingen uit render.yaml, inclusief CORS_ORIGIN met de precieze frontend-origin. API root is server, build met npm install en start met npm start.
4. De statische site bouwt vanuit de projectroot met npm install && npm run build en publiceert dist. Zet VITE_API_BASE_URL op de HTTPS-URL van de API vóór de build. Controleer of de SPA-rewrite /* naar /index.html actief is. Een losse rewrite van /games naar /index.html werkt ook.
5. Test een verjaardag twee minuten vooruit. Stuur in een tweede browser een foto en wens. Controleer vóór het openen dat alleen het aantal verschijnt. Controleer na het openen de foto. Herstart de API en controleer opnieuw. Test daarna de quiz, audio en Arabische weergave op een telefoon.

## Links en gegevens

De speellink mag naar vrienden. Bij een brief krijgt iedereen met die link na de openingsdatum toegang tot de inhoud. Gebruik de knop voor de privélink om de beheerlink apart te bewaren. Wie die heeft, kan alle reacties na vrijgave bekijken en het spel wissen. Zonder link en zonder lokale browseropslag is er geen herstel. De eigenaar kan reacties pauzeren en verwijderen. Gegevens blijven tot verwijdering in de opslag. Een tijdslot wordt op de server gecontroleerd en is geen versleuteling voor databasebeheerders.

Deze versie is voor kleine groepen. Per spel maximaal 100 inzendingen met elk één gecomprimeerde foto. Scores meten overeenkomsten. De namen zijn niet geverifieerd. De beer telt één invoer per browser per UTC-dag. De maker kiest vaste antwoorden. Spellen met 5, 10 of 20 vragen bewaren de volgorde voor alle deelnemers. De maker stemt zelf mee in de groepsronde. Eigen tekst blijft in de originele taal. Spraak gebruikt beschikbare apparaatstemmen. De video’s zijn stil en de app speelt muziek en korte geluiden. Met ♫ kies je een soundtrack per spel, een vaste track of stilte. De speler kan een YouTube-link bij het antwoord zetten. De maker kan bij het maken van een spel een liedje kiezen dat verschijnt na inzending. De ontvanger opent YouTube zelf. De privépagina bevat een album en een mixtape zodra er reacties met liedjes zijn. Tijdsloten gelden ook voor de ontvangen muziek.

Vóór een brede publieke lancering zijn een bewaarbeleid, misbruikmeldingen, uploadmoderatie, opslagquota en belastingtests aan te raden. Geen beheerconsole voor het hele platform, audio- of video-uploads, pushmeldingen of automatische vertaling van eigen tekst in deze versie.

## Wintereditie

Het winterthema volgt standaard de automatische kalender. Sneeuw en pakjes blijven zichtbaar tijdens het typen. Bij een nieuwe paginalaad begint de grond leeg. Vlokken blijven op de grond en op de deksels van gelande cadeaus liggen. De sneeuw blijft bij het wisselen van vraag of spel. Vier grote cadeaus landen in ongeveer 26 seconden. Kleinere pakjes zijn decoratie. De twee stille winterfilms duren negen seconden en hebben een stilstaand alternatief bij minder beweging. Tik op een pakje voor een deelbare opdracht. De geopende pakjes worden per dag en per browser bijgehouden. De winterquiz blijft bereikbaar via /games#new/winter, ook wanneer het thema uit staat. Met minder beweging in je systeeminstellingen staan de vier cadeaus meteen klaar.

## Fotoduel en Onze dag

Open /games#new/duel voor een fotospel met 4, 6 of 8 paren. Kies solo of speel met twee personen op hetzelfde apparaat. Solo kun je na afloop een link met hetzelfde bord en de doelpogingen delen. Records staan alleen in deze browser en zijn per thema en bordgrootte gescheiden. Het is een vriendschappelijke uitdaging zonder geverifieerde scores. Lokale links werken alleen op de computer die de preview draait.

Bij /games#new/day kiest ieder vijf activiteiten. Bij verschillen komt eerst de genodigde aan bod, daarna de maker, en zo verder. De ontvanger ziet het plan meteen en de maker vindt het bij de betreffende reactie. De deelknop deelt alleen het programma en een link om zelf een dag te plannen.

De quiz, winterquiz, match en vlaggen hebben een terugwedstrijd met dezelfde vragen. Alleen de naam van de speler en de vraagvolgorde gaan mee. Antwoorden en bijlagen blijven bij de oorspronkelijke reactie.

Test alle regels met node --test src/snow.test.mjs src/duel.test.mjs server/bears.test.mjs.

## Welkom, knuffels en deelkaarten

De startpagina gebruikt de lokale tijd bij het openen. Het automatische thema volgt de seizoenen op het noordelijk halfrond met voorrang voor Ramadan en beide Eid-feesten waar de browser de Umm al-Qura-kalender ondersteunt. De lokale datum kan verschillen. De kalender wordt elke minuut opnieuw gecontroleerd. De lichte of donkere weergave volgt de systeeminstelling. Muziek en omgevingsgeluid starten na interactie.

Open /games#new/hug en vul afzender, ontvanger en bericht in. Iedereen met de gedeelde link kan het bericht zien en reageren. Alleen de beheerlink geeft toegang tot reacties. Onder Mijn links kun je antwoorden bekijken, de knuffellink uitschakelen of het bericht wissen. Bewaar de beheerlink apart.

Deelkaarten gebruiken GET /api/bears/card/{taal}/{id} op de API. Zet APP_BASE_URL op de publieke frontend-origin en VITE_API_BASE_URL op de publieke API-origin. Publiceer de frontend inclusief /bear/letter.jpg en de API samen. De kaart toont de afzender, zonder de ontvanger of berichttekst. De gedeelde URL met id is zichtbaar voor de dienst die de kaart opvraagt. Kaarten kunnen na uitschakeling nog in de cache van een chatdienst staan. De bestaande #play-links blijven bruikbaar.

Tests uitvoeren met node --test src/*.test.mjs server/*.test.mjs

Een hart voor Lucia start op de startpagina met geluid als de browser dat toestaat en het geluid aan staat. Bij blokkering probeert de speler het stil met een knop voor geluid. Met minder beweging start je zelf. Bekijk spellen brengt je direct naar het overzicht.
