const SIGNATURES = {
  centralDirectory: 0x02014b50,
  endOfCentralDirectory: 0x06054b50,
  localFile: 0x04034b50,
};

const decoder = new TextDecoder("utf-8");

function findEndOfCentralDirectory(view) {
  const minimumOffset = Math.max(0, view.byteLength - 65_557);
  for (let offset = view.byteLength - 22; offset >= minimumOffset; offset -= 1) {
    if (view.getUint32(offset, true) === SIGNATURES.endOfCentralDirectory) return offset;
  }
  throw new Error("Dit Word-bestand kon niet worden gelezen.");
}

function findEntry(bytes, targetName) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const endOffset = findEndOfCentralDirectory(view);
  const entryCount = view.getUint16(endOffset + 10, true);
  let offset = view.getUint32(endOffset + 16, true);

  for (let index = 0; index < entryCount; index += 1) {
    if (view.getUint32(offset, true) !== SIGNATURES.centralDirectory) break;
    const compressionMethod = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));

    if (name === targetName) return { compressionMethod, compressedSize, localHeaderOffset };
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error("De tekst in dit Word-bestand ontbreekt.");
}

async function inflate(bytes) {
  if (typeof DecompressionStream !== "function") {
    throw new Error("Deze browser ondersteunt de documentlezer niet. Probeer Chrome, Edge of Safari.");
  }
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    throw new Error("De documenttekst kon niet worden uitgepakt.");
  }
}

export async function extractDocumentXml(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entry = findEntry(bytes, "word/document.xml");
  const offset = entry.localHeaderOffset;

  if (view.getUint32(offset, true) !== SIGNATURES.localFile) {
    throw new Error("Dit Word-bestand heeft een onbekende indeling.");
  }

  const nameLength = view.getUint16(offset + 26, true);
  const extraLength = view.getUint16(offset + 28, true);
  const dataOffset = offset + 30 + nameLength + extraLength;
  const compressed = bytes.subarray(dataOffset, dataOffset + entry.compressedSize);
  let documentBytes;

  if (entry.compressionMethod === 0) documentBytes = compressed;
  else if (entry.compressionMethod === 8) documentBytes = await inflate(compressed);
  else throw new Error("De compressie van dit Word-bestand wordt niet ondersteund.");

  return decoder.decode(documentBytes);
}

function childByName(element, localName) {
  return [...element.children].find((child) => child.localName === localName) || null;
}

function descendantsByName(element, localName) {
  return [...element.getElementsByTagNameNS("*", localName)];
}

function wordValue(element) {
  return element?.getAttributeNS("http://schemas.openxmlformats.org/wordprocessingml/2006/main", "val")
    || element?.getAttribute("w:val")
    || element?.getAttribute("val")
    || "";
}

function appendRun(target, run) {
  const properties = childByName(run, "rPr");
  const fragment = document.createDocumentFragment();

  for (const child of run.children) {
    if (child.localName === "t" || child.localName === "delText" || child.localName === "instrText") {
      fragment.append(document.createTextNode(child.textContent || ""));
    } else if (child.localName === "tab") {
      fragment.append(document.createTextNode("\t"));
    } else if (child.localName === "br" || child.localName === "cr") {
      fragment.append(document.createElement("br"));
    }
  }

  let wrapper = fragment;
  if (properties && childByName(properties, "u")) {
    const underline = document.createElement("u");
    underline.append(wrapper);
    wrapper = underline;
  }
  if (properties && childByName(properties, "i")) {
    const italic = document.createElement("em");
    italic.append(wrapper);
    wrapper = italic;
  }
  if (properties && childByName(properties, "b")) {
    const bold = document.createElement("strong");
    bold.append(wrapper);
    wrapper = bold;
  }
  target.append(wrapper);
}

function paragraphTag(paragraph) {
  const properties = childByName(paragraph, "pPr");
  const style = wordValue(properties && childByName(properties, "pStyle")).toLowerCase();
  if (style.includes("title") || style.includes("titel")) return "h2";
  const heading = style.match(/(?:heading|kop)([1-3])/);
  if (heading) return `h${Math.min(Number(heading[1]) + 1, 4)}`;
  return "p";
}

function renderParagraph(paragraph) {
  const target = document.createElement(paragraphTag(paragraph));
  const runs = descendantsByName(paragraph, "r");
  for (const run of runs) appendRun(target, run);
  if (!target.textContent.trim() && !target.querySelector("br")) target.append(document.createElement("br"));
  return target;
}

function renderTable(table) {
  const target = document.createElement("table");
  const body = document.createElement("tbody");
  for (const row of [...table.children].filter((child) => child.localName === "tr")) {
    const targetRow = document.createElement("tr");
    for (const cell of [...row.children].filter((child) => child.localName === "tc")) {
      const targetCell = document.createElement("td");
      const paragraphs = [...cell.children].filter((child) => child.localName === "p");
      for (const paragraph of paragraphs) targetCell.append(renderParagraph(paragraph));
      targetRow.append(targetCell);
    }
    body.append(targetRow);
  }
  target.append(body);
  return target;
}

export function renderDocumentXml(xmlText, target) {
  const xml = new DOMParser().parseFromString(xmlText, "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("De documenttekst is beschadigd.");
  const body = descendantsByName(xml.documentElement, "body")[0];
  if (!body) throw new Error("De documenttekst kon niet worden gevonden.");

  const fragment = document.createDocumentFragment();
  for (const child of body.children) {
    if (child.localName === "p") fragment.append(renderParagraph(child));
    else if (child.localName === "tbl") fragment.append(renderTable(child));
  }
  target.replaceChildren(fragment);
}

export async function renderDocx(arrayBuffer, target) {
  const xml = await extractDocumentXml(arrayBuffer);
  renderDocumentXml(xml, target);
}
