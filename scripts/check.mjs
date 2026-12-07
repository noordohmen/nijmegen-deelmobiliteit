import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const required = [
  "src/index.html",
  "src/styles.css",
  "src/app.js",
  "src/assets/nijmegen-luchtfoto.png",
  ".openai/hosting.json"
];

for (const file of required) await access(resolve(root, file));

const html = await readFile(resolve(root, "src/index.html"), "utf8");
const markers = [...html.matchAll(/class="map-marker/g)].length;
if (markers !== 6) throw new Error(`Verwacht 6 kaartpunten, vond ${markers}.`);
if (!html.includes("Nu / Straks")) throw new Error("Nu / Straks-onderdeel ontbreekt.");
if (!html.includes("nijmegen-luchtfoto.png")) throw new Error("Hoofdbeeld ontbreekt.");

console.log("Controle geslaagd: alle kernonderdelen zijn aanwezig.");
