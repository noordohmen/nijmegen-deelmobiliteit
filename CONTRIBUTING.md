# Samenwerken aan de Talis-website

Iedereen werkt vanuit dezelfde GitHub-repository. Zo blijven ontwerp, teksten en techniek bij elkaar.

## Werkwijze

1. Haal de nieuwste versie van `main` op.
2. Maak een eigen branch, bijvoorbeeld `tekst-bewoners` of `mobiele-kaart`.
3. Pas de bestanden onder `src/` aan.
4. Voer `npm run check` en `npm run build` uit.
5. Push je branch en open een pull request naar `main`.
6. Laat de ander kort meekijken en voeg daarna samen.

Werk niet rechtstreeks op `main` wanneer meerdere mensen tegelijk aan de site werken.

## Waar staat wat?

- `src/index.html` — teksten en onderdelen van de pagina
- `src/styles.css` — kleuren, indeling en mobiele weergave
- `src/app.js` — kaartpunten en interactie
- `src/assets/` — afbeeldingen
- `README.md` — installatie en publicatie

## Afspraken voor afbeeldingen

- Gebruik beschrijvende bestandsnamen zonder spaties.
- Comprimeer grote afbeeldingen voordat ze worden toegevoegd.
- Voeg een toekomstbeeld alleen toe wanneer dit definitief is aangeleverd.
- Geef iedere inhoudelijke afbeelding een duidelijke alternatieve tekst in `index.html`.

## Voor het samenvoegen

- Controleer de site op desktop én mobiel.
- Controleer of alle kaartpunten openen en sluiten.
- Verzin geen nieuwe projectfeiten; markeer nog onbevestigde inhoud als concept.
- Los conflicten samen op wanneer twee mensen hetzelfde bestand hebben aangepast.
