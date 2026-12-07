# Talis Deelmobiliteit Nijmegen

Deelmobiliteit Van Schaeck Mathonsingel: een interactieve projectwebsite rond Talis en station Nijmegen.

## Snel starten

1. Installeer Node.js 20 of nieuwer.
2. Controleer de site met `npm run check`.
3. Bouw de publicatiemap met `npm run build`.
4. Open `dist/index.html` of start lokaal een eenvoudige webserver in de map `dist`.

De website heeft geen externe JavaScript-pakketten nodig. De broncode staat in `src/`; `dist/` wordt automatisch opnieuw opgebouwd.

## Samenwerken via GitHub

1. Maak één gezamenlijke repository aan op GitHub.
2. Nodig je groepsgenoot uit via **Settings → Collaborators**.
3. Upload of push deze volledige map naar de repository.
4. Werk ieder op een eigen branch en voeg wijzigingen samen via een pull request.
5. Activeer onder **Settings → Pages** de bron **GitHub Actions**.

Bij iedere wijziging op de `main`-branch controleert en publiceert `.github/workflows/deploy-pages.yml` automatisch de website via GitHub Pages.

De praktische afspraken voor branches en pull requests staan in `CONTRIBUTING.md`. GitHub toont bij ieder nieuw pull request automatisch de controlelijst uit `.github/pull_request_template.md`.

## Inhoud aanpassen

- Schermvullende kaart-home: `src/index.html`
- Uitgebreide informatiepagina: `src/informatie.html`
- Kleuren, lettertypes en responsive ontwerp: `src/styles.css`
- Kaartpunten en interactie: `src/app.js`
- Hoofdbeeld: `src/assets/nijmegen-luchtfoto.png`

De posities van de kaartpunten staan als percentages in `src/index.html` (`--x` en `--y`). De punten zijn inhoudelijke aanduidingen en geen officiële locaties.

## Nu / Straks aanvullen

De huidige versie bevat bewust alleen een gereserveerde plek voor het toekomstbeeld. Voeg een definitief aangeleverd beeld toe onder `src/assets/` en vervang daarna de placeholder in de sectie `#nu-straks`.

## Publiceren buiten GitHub

De volledige statische website staat na `npm run build` in `dist/`. Die map kan ook worden gepubliceerd via Netlify, Cloudflare Pages of een andere statische host.
