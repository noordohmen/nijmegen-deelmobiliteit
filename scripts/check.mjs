import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const required = [
  "src/index.html",
  "src/beheer.html",
  "src/beheer.css",
  "src/beheer.js",
  "src/bronnen.html",
  "src/bronnen.css",
  "src/bronnen.js",
  "src/docx-viewer.js",
  "src/cms.js",
  "src/cms-auto.js",
  "src/supabase-config.js",
  "src/advies.html",
  "src/informatie.html",
  "src/vormen.html",
  "src/onderzoek.html",
  "src/deelautos.html",
  "src/deelautos.js",
  "src/aanbieders.html",
  "src/buurtcooperaties.html",
  "src/styles.css",
  "src/app.js",
  "src/assets/nijmegen-luchtfoto.png",
  "src/assets/nijmegen-luchtfoto-metterswane.png",
  "src/assets/talis-maquette-straks.png",
  ".openai/hosting.json"
];

for (const file of required) await access(resolve(root, file));

const html = await readFile(resolve(root, "src/index.html"), "utf8");
const info = await readFile(resolve(root, "src/informatie.html"), "utf8");
const types = await readFile(resolve(root, "src/vormen.html"), "utf8");
const research = await readFile(resolve(root, "src/onderzoek.html"), "utf8");
const advice = await readFile(resolve(root, "src/advies.html"), "utf8");
const admin = await readFile(resolve(root, "src/beheer.html"), "utf8");
const adminScript = await readFile(resolve(root, "src/beheer.js"), "utf8");
const sourcesPage = await readFile(resolve(root, "src/bronnen.html"), "utf8");
const sourcesScript = await readFile(resolve(root, "src/bronnen.js"), "utf8");
const docxViewerScript = await readFile(resolve(root, "src/docx-viewer.js"), "utf8");
const cmsScript = await readFile(resolve(root, "src/cms.js"), "utf8");
const appScript = await readFile(resolve(root, "src/app.js"), "utf8");
const cmsAutoScript = await readFile(resolve(root, "src/cms-auto.js"), "utf8");
const supabaseConfig = await readFile(resolve(root, "src/supabase-config.js"), "utf8");
const carMap = await readFile(resolve(root, "src/deelautos.html"), "utf8");
const carMapScript = await readFile(resolve(root, "src/deelautos.js"), "utf8");
const providers = await readFile(resolve(root, "src/aanbieders.html"), "utf8");
const cooperatives = await readFile(resolve(root, "src/buurtcooperaties.html"), "utf8");
const styles = await readFile(resolve(root, "src/styles.css"), "utf8");
const markers = [...html.matchAll(/data-point="/g)].length;
const carMarkers = [...carMap.matchAll(/data-provider="/g)].length;
if (markers !== 5) throw new Error(`Verwacht 5 kaartpunten, vond ${markers}.`);
if (carMarkers !== 24) throw new Error(`Verwacht 24 getekende deelautolocaties, vond ${carMarkers}.`);
if (!html.includes('href="./deelautos.html"')) throw new Error("Link naar de deelautokaart ontbreekt.");
if (html.includes('data-point="station"')) throw new Error("Kaartpunt Station moet verwijderd zijn.");
for (const markerLabel of ["Bewoners", "Deelmobiliteit vormen", "Metterswane", "Gemeente", "Nieuwbouw"]) {
  if (!html.includes(`>${markerLabel}</span>`)) throw new Error(`Kaartpunt ${markerLabel} ontbreekt.`);
}
if (!html.includes('data-cms-key="home_point_talis_v2_title"') || !html.includes('data-cms-key="home_point_aanbieders_title"')) throw new Error("De zichtbare kaartpuntnamen zijn niet aan Beheer gekoppeld.");
if (!appScript.includes('marker.addEventListener("mouseenter"') || !appScript.includes('marker.addEventListener("focus"')) throw new Error("Het informatievenster opent niet meer bij aanwijzen of toetsenbordfocus.");
if (!styles.includes('background:color-mix(in srgb,var(--marker-color) 1%,transparent)')) throw new Error("De kaartpunten hebben geen lichte, transparante kleurvulling.");
if (!html.includes('href="./onderzoek.html#enquete-antwoorden"') || !html.includes('href="./onderzoek.html#metterswane"') || !html.includes('href="./vormen.html"')) throw new Error("Een bestemming van de vernieuwde kaartpunten ontbreekt.");
if (!html.includes("Deelmobiliteit<br />in Nijmegen")) throw new Error("Nieuwe hoofdtitel ontbreekt.");
if (!html.includes('<a class="primary-button" href="./informatie.html">Project uitleg</a>')) throw new Error("De rode knop Project uitleg ontbreekt onder de hoofdtekst.");
if (html.includes('class="info-shortcut"')) throw new Error("De onderste dubbele knop Meer informatie staat nog op de homepage.");
if (!html.includes("Illustratief beeld: Deze kaart is geen officiële") || !html.includes("weergave van de toekomstige en huidige situatie.")) throw new Error("De nieuwe illustratieve kaartmelding ontbreekt op de homepage.");
if (!html.includes('data-cms-key="home_background_image_v3"') || !carMap.includes('data-cms-key="car_map_background_image_v3"') || !carMap.includes("deelautos-kaart-uitgezoomd.png")) throw new Error("De uitgezoomde achtergrondkaart ontbreekt op de homepage of deelautokaart.");
if (html.includes('class="project-name"')) throw new Error("De projectnaam linksboven staat nog op de homepage.");
if (html.includes("Verken de kaart")) throw new Error("De knop Verken de kaart staat nog op de homepage.");
if (!html.includes('href="./advies.html"')) throw new Error("De Advies-knop ontbreekt op de homepage.");
if (!advice.includes("3 mogelijke oplossingen") || !advice.includes("Vergelijking van oplossingen") || !advice.includes('id="cost-explanation"') || !advice.includes('id="group-support-explanation"') || advice.includes("Eigen deelauto van het complex")) throw new Error("De vergelijking op de Advies-pagina ontbreekt.");
if (!advice.includes("Eindadvies onderzoek") || !advice.includes('href="#eindadvies"') || !advice.includes("Belangrijkste punten eindadvies") || advice.includes("Voorlopige voorkeursrichting")) throw new Error("Het eindadvies op de Advies-pagina ontbreekt of de voorlopige samenvatting staat er nog.");
if (!advice.includes("Implementatie plan") || !advice.includes('id="implementatieplan"') || !advice.includes('href="#patroon-start"')) throw new Error("Het implementatieplan of de links naar de patronen ontbreken op de Advies-pagina.");
if (!html.includes('nav-forms-link') || !html.includes('nav-research-link')) throw new Error("De gekleurde homepageknoppen voor Vormen en Onderzoek ontbreken.");
if (!admin.includes("Beveiligd beheer") || !admin.includes("noindex, nofollow")) throw new Error("De beveiligde beheerpagina ontbreekt.");
if (admin.includes("Volledige transcripties komen later")) throw new Error("Beheer vermeldt nog dat de beveiligde transcripties later komen.");
if (!adminScript.includes("ALLOWED_EMAILS") || !adminScript.includes("site-assets")) throw new Error("De beheerfuncties voor toegang en bestanden ontbreken.");
if (!admin.includes("data-page-tabs") || !adminScript.includes("EDITOR_PAGES") || !adminScript.includes("editorPageFor")) throw new Error("De indeling van Beheer per websitepagina ontbreekt.");
if (!adminScript.includes('page.startsWith("Meer informatie")') || !adminScript.includes('page.startsWith("Nu / Straks")')) throw new Error("Oudere projectblokken worden niet bij Het project ingedeeld.");
if (!sourcesPage.includes("noindex, nofollow, noarchive") || !sourcesPage.includes("Volledige transcripten")) throw new Error("De afgeschermde bronnenpagina ontbreekt.");
if (!sourcesPage.includes('data-cms-key="sources_login_title"') || !sourcesPage.includes("./cms.js")) throw new Error("De teksten van de bronnenpagina zijn niet aan Beheer gekoppeld.");
if (!sourcesScript.includes('const BUCKET = "transcripten"') || !sourcesScript.includes("expiresIn: 120")) throw new Error("De beveiligde transcriptlinks ontbreken.");
if (!sourcesPage.includes("data-transcript-modal") || !sourcesScript.includes("renderDocx") || !docxViewerScript.includes('word/document.xml')) throw new Error("De ingebouwde transcriptlezer ontbreekt.");
if (!sourcesScript.includes("n.dohmen@student.han.nl") || !sourcesScript.includes("fi.heijneman@student.han.nl")) throw new Error("De toegestane projectleden ontbreken.");
if (!advice.includes('href="./bronnen.html"')) throw new Error("De Advies-pagina verwijst niet naar de beveiligde transcripten.");
if (!cmsScript.includes("De vaste HTML-inhoud blijft zichtbaar")) throw new Error("De terugval voor een gepauzeerd Supabase-project ontbreekt.");
if (!cmsAutoScript.includes("collectAutomaticFields") || !cmsAutoScript.includes("Overige teksten")) throw new Error("De automatische koppeling van alle zichtbare teksten aan Beheer ontbreekt.");
if (!cmsAutoScript.includes('{ slug: "aanbieders", url: "./aanbieders.html", label: "Commerciële deelauto’s" }')) throw new Error("De uitgebreide aanbiederspagina ontbreekt nog in Beheer.");
for (const page of [html, info, types, research, advice, carMap, cooperatives, sourcesPage]) {
  if (!page.includes("./cms.js")) throw new Error("Niet alle openbare pagina’s zijn aan Beheer gekoppeld.");
}
if (!supabaseConfig.includes("sb_publishable_") || supabaseConfig.includes("sb_secret_")) throw new Error("De Supabase-configuratie bevat geen veilige publishable key of bevat een geheime key.");
if (html.includes("Bekijk de kaartpunten")) throw new Error("De oude homepageknop is nog aanwezig.");
if (!info.includes("Nu / Straks")) throw new Error("Nu / Straks-onderdeel ontbreekt op de informatiepagina.");
if (!types.includes("Verschillende vormen van autodelen") || !types.includes("Onderling autodelen")) throw new Error("De inhoud van de pagina Vormen van deelmobiliteit ontbreekt.");
for (const provider of ["Greenwheels", "MyWheels", "SnappCar"]) {
  if (!types.includes(provider)) throw new Error(`${provider} ontbreekt op de pagina Vormen van deelmobiliteit.`);
}
if (!types.includes('href="./aanbieders.html"') || !types.includes('href="./buurtcooperaties.html"')) throw new Error("De Vormen-pagina verwijst niet naar beide verdiepende pagina’s.");
if (!types.includes("Twee manieren om een deelauto te organiseren") || !types.includes("mobility-route-grid")) throw new Error("De korte toelichting op commerciële auto’s en buurtcoöperaties ontbreekt.");
if (!providers.includes("Commerciële aanbieders") || providers.includes("http-equiv=\"refresh\"")) throw new Error("De uitgebreide pagina voor commerciële deelauto’s ontbreekt.");
for (const page of [providers, cooperatives]) {
  if (!page.includes('class="page-back-link" href="./vormen.html"') || !page.includes("Terug naar vormen van deelmobiliteit")) throw new Error("De terugknop naar het algemene vormenoverzicht ontbreekt.");
}
if (!cooperatives.includes('href="#bottendaal-cooperatie"') || !cooperatives.includes('id="bottendaal-cooperatie"')) throw new Error("De interne link naar de Bottendaalse coöperatie ontbreekt.");
if (!cooperatives.includes('href="mailto:redactie@bottendaal.nl"') || !cooperatives.includes('data-cms-key="coop_bottendaal_intro_body"') || !cooperatives.includes('data-cms-key="coop_bottendaal_body"')) throw new Error("Het contactblok voor een Bottendaalse coöperatie ontbreekt of is niet aan Beheer gekoppeld.");
if (!cooperatives.includes(">Neem contact op</a>") || cooperatives.includes("Neem contact op met redactie@bottendaal.nl")) throw new Error("De mailknop bevat nog het e-mailadres.");
if (!providers.includes("./cms.js")) throw new Error("De aanbiederspagina is niet aan Beheer gekoppeld.");
if (![carMap, carMapScript, cooperatives].every((source) => source.includes("aanbieders.html"))) throw new Error("Niet alle routes verwijzen naar de uitgebreide aanbiederspagina.");
if (types.includes("Ons onderzoek en de resultaten") || types.includes("Wordt als volgende pagina toegevoegd")) throw new Error("Het verwijderde vervolgblok staat nog op de Vormen-pagina.");
if (!research.includes("4 onderzoekstechnieken gecombineerd") || !research.includes("Metterswane")) throw new Error("De kerninhoud van de onderzoekspagina ontbreekt.");
if (!research.includes('id="metterswane"') || !research.includes('data-cms-key="research_metterswane_body_v2"') || !research.includes("grote gebiedsontwikkeling aan de overkant")) throw new Error("Het onderzoeksblok over Metterswane ontbreekt of is niet aan Beheer gekoppeld.");
if (!research.includes('id="enquete-antwoorden"')) throw new Error("De kaartlink naar de enquête-antwoorden ontbreekt.");
if (!info.includes("onderzoek-deelauto-eenvoudig.png") || !info.includes('data-cms-key="project_hero_image"')) throw new Error("De eenvoudige deelauto-afbeelding ontbreekt naast de hoofdtitel op de projectpagina of is niet aan Beheer gekoppeld.");
if (research.includes('class="research-visual"')) throw new Error("De losse deelauto-afbeelding staat nog op de onderzoekspagina.");
for (const page of [research, advice]) {
  if (page.includes("later beschikbaar na inloggen") || page.includes("worden later alleen na inloggen beschikbaar gesteld")) throw new Error("Een pagina vermeldt nog dat de transcripten later beschikbaar komen.");
}
if ((research.match(/class="survey-result-card"/g) || []).length !== 4 || !research.includes("Stellingen in gebouwen van Talis") || !research.includes("survey-slice-label")) throw new Error("De vier stellinggrafieken of de toelichting ontbreken.");
if (!research.includes("2 december 2026")) throw new Error("De datum van het bewonersgesprek ontbreekt.");
if (!info.includes("data-comparison-range")) throw new Error("De interactieve Nu/Straks-schuifregelaar ontbreekt.");
if (!info.includes('data-cms-key="comparison_now_image_v4"') || !info.includes("talis-maquette-nu-isometrisch.png")) throw new Error("Het Nu-beeld gebruikt niet de nieuwe isometrische stadsweergave.");
if (!info.includes("talis-maquette-straks-nieuw.png")) throw new Error("Het maquettebeeld ontbreekt in de Nu/Straks-vergelijking.");
if (!styles.includes("--comparison-position")) throw new Error("De visuele Nu/Straks-schuifregelaar ontbreekt.");
if (!html.includes("deelautos-kaart-uitgezoomd.png")) throw new Error("Het nieuwe hoofdbeeld ontbreekt.");
if (!html.includes('style="--x:35.5%;--y:66%"')) throw new Error("Nieuwbouw staat niet op de afgesproken plek.");
if (!html.includes('style="--x:52.5%;--y:37%"')) throw new Error("Gemeente staat niet op de afgesproken plek.");
if (!styles.includes("--talis-red:#e30613")) throw new Error("De helderrode Talis-accentkleur ontbreekt.");
if (styles.includes("#ee3b75")) throw new Error("De oude roze accentkleur is nog aanwezig.");
for (const provider of ["Greenwheels", "MyWheels", "SnappCar"]) {
  if (!providers.includes(provider)) throw new Error(`${provider} ontbreekt op de aanbiederspagina.`);
}
for (const cooperative of ["DEEL Nijmegen-West", "OnzeAuto Nijmegen", "ZoOost"]) {
  if (!cooperatives.includes(cooperative)) throw new Error(`${cooperative} ontbreekt op de buurtcoöperatiepagina.`);
}
if (!styles.includes("linear-gradient(120deg,rgba(32,166,83,.5),rgba(7,133,193,.5))")) throw new Error("De duidelijk doorzichtige groen-blauwe navigatieknoppen ontbreken.");
for (const page of [html, info, types, research, advice, carMap, providers, cooperatives]) {
  for (const linkClass of ["nav-forms-link", "nav-research-link", "nav-car-link", "nav-advice-link", "nav-cta"]) {
    if (!page.includes(linkClass)) throw new Error(`De vaste navigatieknop ${linkClass} ontbreekt op een openbare pagina.`);
  }
}
if (html.includes('class="nav-home-link"')) throw new Error("De Homepage-knop hoort niet op de homepage zelf te staan.");
for (const page of [info, types, research, advice, carMap, providers, cooperatives]) {
  if (!page.includes('class="nav-home-link" href="./index.html">Home</a>')) throw new Error("De Home-knop ontbreekt op een vervolgpagina.");
}
if (!styles.includes(".site-header>.project-name { display:none; }") || !styles.includes(".site-header.is-scrolled,.info-header { background:transparent; }")) throw new Error("De zwarte navigatiebalk is niet van alle openbare pagina’s verwijderd.");
if (!styles.includes(".eyebrow>span:first-child")) throw new Error("De uitlijning van Van Schaeck Mathonsingel is niet hersteld.");
if (!styles.includes("car-map-zoom-out")) throw new Error("De uitzoomanimatie van de deelautokaart ontbreekt.");

console.log("Controle geslaagd: alle kernonderdelen zijn aanwezig.");
