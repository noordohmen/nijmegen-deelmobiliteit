import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const required = [
  "src/index.html",
  "src/informatie.html",
  "src/styles.css",
  "src/app.js",
  "src/assets/nijmegen-luchtfoto.png",
  ".openai/hosting.json"
];

for (const file of required) await access(resolve(root, file));

const html = await readFile(resolve(root, "src/index.html"), "utf8");
const info = await readFile(resolve(root, "src/informatie.html"), "utf8");
const markers = [...html.matchAll(/class="map-marker/g)].length;
if (markers !== 6) throw new Error(`Verwacht 6 kaartpunten, vond ${markers}.`);
if (!html.includes("Deelmobiliteit<br />in Nijmegen")) throw new Error("Nieuwe hoofdtitel ontbreekt.");
if (!info.includes("Nu / Straks")) throw new Error("Nu / Straks-onderdeel ontbreekt op de informatiepagina.");
if (!html.includes("nijmegen-luchtfoto.png")) throw new Error("Hoofdbeeld ontbreekt.");

console.log("Controle geslaagd: alle kernonderdelen zijn aanwezig.");
