import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const required = [
  "src/index.html",
  "src/informatie.html",
  "src/styles.css",
  "src/app.js",
  "src/assets/nijmegen-luchtfoto.png",
  "src/assets/nijmegen-luchtfoto-metterswane.png",
  ".openai/hosting.json"
];

for (const file of required) await access(resolve(root, file));

const html = await readFile(resolve(root, "src/index.html"), "utf8");
const info = await readFile(resolve(root, "src/informatie.html"), "utf8");
const markers = [...html.matchAll(/data-point="/g)].length;
const carMarkers = [...html.matchAll(/data-car-point="/g)].length;
if (markers !== 5) throw new Error(`Verwacht 5 kaartpunten, vond ${markers}.`);
if (carMarkers < 2) throw new Error(`Verwacht minimaal 2 deelautolocaties, vond ${carMarkers}.`);
if (!html.includes("data-car-toggle")) throw new Error("Knop voor deelautolocaties ontbreekt.");
if (html.includes('data-point="station"')) throw new Error("Kaartpunt Station moet verwijderd zijn.");
if (!html.includes("Aanbieders deelauto’s")) throw new Error("Naam Aanbieders deelauto’s ontbreekt.");
if (!html.includes("Deelmobiliteit<br />in Nijmegen")) throw new Error("Nieuwe hoofdtitel ontbreekt.");
if (!info.includes("Nu / Straks")) throw new Error("Nu / Straks-onderdeel ontbreekt op de informatiepagina.");
if (!html.includes("nijmegen-luchtfoto-metterswane.png")) throw new Error("Hoofdbeeld met Metterswane ontbreekt.");

console.log("Controle geslaagd: alle kernonderdelen zijn aanwezig.");
