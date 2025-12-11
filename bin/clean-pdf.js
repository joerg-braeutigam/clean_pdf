#!/usr/bin/env node

"use strict";

const { exiftool } = require("exiftool-vendored");
const fs = require("fs");
const path = require("path");
const yargs = require("yargs/yargs");
const { hideBin } = require("yargs/helpers");

async function fileExists(p) {
  try {
    await fs.promises.access(p, fs.constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

function ensurePdfExt(p) {
  return path.extname(p).toLowerCase() === ".pdf";
}

async function listMetadata(input) {
  const tags = await exiftool.read(input);
  // Filtere nur gängige PDF/XMP Felder zur Übersicht
  const pick = (
    "Title,Author,Creator,Producer,CreateDate,ModifyDate,Keywords,Subject," +
    "Trapped,PDFVersion,PageCount,Software,DocumentID,InstanceID,XMPToolkit"
  ).split(",");
  const out = {};
  for (const k of pick) {
    if (tags[k] != null) out[k] = tags[k];
  }
  return out;
}

// Mapping von "freundlichen" Feldern zu Exif/XMP Keys
const FIELD_MAP = {
  title: "Title",
  autor: "Author",
  author: "Author",
  creator: "Creator",
  producer: "Producer",
  subject: "Subject",
  keywords: "Keywords",
  created: "CreateDate",
  modified: "ModifyDate",
};

function parseSetArgs(pairs) {
  // akzeptiert mehrfach --set key=value
  const result = {};
  for (const pair of pairs || []) {
    const idx = pair.indexOf("=");
    if (idx === -1) {
      throw new Error(`Ungültiges --set Format: ${pair}. Erwartet key=value`);
    }
    const key = pair.slice(0, idx).trim().toLowerCase();
    const value = pair.slice(idx + 1).trim();
    const exifKey = FIELD_MAP[key] || key; // erlaubt auch direkte Exif Keys
    result[exifKey] = value === "" ? undefined : value;
  }
  return result;
}

async function writeMetadata(input, output, updates, removeAll) {
  // Exiftool kann in-place schreiben; wir schreiben optional in eine Kopie
  const target = output ? output : input;

  // Wenn output gesetzt ist, kopieren wir zuerst die Datei
  if (output && input !== output) {
    await fs.promises.copyFile(input, output);
  }

  if (removeAll) {
    // Clear all XMP + PDF Info Felder
    await exiftool.write(
      target,
      {
        All: "", // leert alle bekannten Felder
      },
      ["-overwrite_original"]
    );

    // Einige Reader cachen Infos in Info-Dict; zur Sicherheit erneut leeren
    await exiftool.write(
      target,
      {
        XMPToolkit: undefined,
        Title: undefined,
        Author: undefined,
        Creator: undefined,
        Producer: undefined,
        Subject: undefined,
        Keywords: undefined,
        CreateDate: undefined,
        ModifyDate: undefined,
        DocumentID: undefined,
        InstanceID: undefined,
        Software: undefined,
      },
      ["-overwrite_original"]
    );
  }

  if (updates && Object.keys(updates).length > 0) {
    await exiftool.write(target, updates, ["-overwrite_original"]);
  }

  return target;
}

async function main() {
  const argv = yargs(hideBin(process.argv))
    .scriptName("clean-pdf")
    .usage(
      "Usage: $0 <input.pdf> [--out out.pdf] [--list] [--remove-all] [--set key=value]..."
    )
    .positional("input", { describe: "Pfad zur PDF", type: "string" })
    .option("out", {
      alias: "o",
      type: "string",
      describe: "Ausgabedatei (optional, sonst in-place)",
    })
    .option("list", {
      alias: "l",
      type: "boolean",
      describe: "Nur Metadaten auflisten",
      default: false,
    })
    .option("remove-all", {
      alias: "r",
      type: "boolean",
      describe: "Alle Metadaten löschen",
      default: false,
    })
    .option("set", {
      alias: "s",
      type: "array",
      describe: 'Metadaten setzen: z.B. --set author="" title="Neuer Titel"',
    })
    .demandCommand(1, "Bitte eine Eingabe-PDF angeben")
    .help().argv;

  const input = path.resolve(argv._[0]);
  if (!(await fileExists(input))) {
    console.error(`Datei nicht gefunden: ${input}`);
    process.exit(1);
  }
  if (!ensurePdfExt(input)) {
    console.error("Eingabe muss eine .pdf sein");
    process.exit(1);
  }

  if (argv.list) {
    const meta = await listMetadata(input);
    console.log(JSON.stringify(meta, null, 2));
    await exiftool.end();
    return;
  }

  const updates = parseSetArgs(argv.set);
  const removeAll = !!argv["remove-all"];

  if (!removeAll && Object.keys(updates).length === 0) {
    console.error(
      "Nichts zu tun: nutze --list, --remove-all und/oder --set key=value"
    );
    process.exit(1);
  }

  const out = argv.out ? path.resolve(argv.out) : undefined;
  const resultPath = await writeMetadata(input, out, updates, removeAll);

  const meta = await listMetadata(resultPath);
  console.log("Fertig. Aktuelle Metadaten:");
  console.log(JSON.stringify(meta, null, 2));

  await exiftool.end();
}

main().catch(async (err) => {
  console.error(err?.message || err);
  try {
    await exiftool.end();
  } catch {}
  process.exit(1);
});
