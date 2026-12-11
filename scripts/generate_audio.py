#!/usr/bin/env python3
"""
Generador idempotente de audio MP3 offline para EasyEnglish usando edge-tts.
Voz por defecto: en-US-AndrewNeural (monolingüe en-US) | Velocidad: -15%

Uso:
  python scripts/generate_audio.py
  python scripts/generate_audio.py --preview
  python scripts/generate_audio.py --voice en-US-GuyNeural --force
  python scripts/generate_audio.py --dry-run
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any, Dict, List, Tuple

DEFAULT_VOICE = "en-US-AndrewNeural"
DEFAULT_RATE = "-15%"
MAX_CONCURRENCY = 3
MAX_RETRIES = 6
MIN_VALID_MP3_BYTES = 2000

PREVIEW_TEXT = (
    "Go. Went. Gone. Read. Red. Stopped. "
    "She didn't go to the supermarket yesterday afternoon."
)
PREVIEW_VOICES = [
    ("andrew", "en-US-AndrewNeural"),
    ("andrew-multi", "en-US-AndrewMultilingualNeural"),
    ("guy", "en-US-GuyNeural"),
    ("christopher", "en-US-ChristopherNeural"),
]

# Nombres fonéticos inequívocos para que el TTS pronuncie cada letra en inglés americano
ALPHABET_TTS_NAMES: Dict[str, str] = {
    "A": "A.",
    "B": "Bee.",
    "C": "See.",
    "D": "Dee.",
    "E": "Ee.",
    "F": "Ef.",
    "G": "Gee.",
    "H": "Aitch.",
    "I": "Eye.",
    "J": "Jay.",
    "K": "Kay.",
    "L": "El.",
    "M": "Em.",
    "N": "En.",
    "O": "Oh.",
    "P": "Pee.",
    "Q": "Cue.",
    "R": "Are.",
    "S": "Ess.",
    "T": "Tee.",
    "U": "You.",
    "V": "Vee.",
    "W": "Double you.",
    "X": "Ex.",
    "Y": "Why.",
    "Z": "Zee.",
}

ROOT_DIR = Path(__file__).resolve().parent.parent
UNITS_DIR = ROOT_DIR / "src" / "data" / "units"
OUTPUT_DIR = ROOT_DIR / "public" / "audio"
PREVIEW_DIR = OUTPUT_DIR / "preview"
MANIFEST_PATH = OUTPUT_DIR / ".manifest.json"


def fnv1a32(value: str) -> str:
    h = 0x811C9DC5
    for byte in value.encode("utf-8"):
        h ^= byte
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def slugify_audio_text(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text.strip())
    ascii_only = "".join(ch for ch in normalized if not unicodedata.combining(ch)).lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_only).strip("-")
    if not slug:
        slug = "audio"
    if len(slug) > 80:
        prefix = slug[:64].rstrip("-")
        return f"{prefix}-{fnv1a32(slug)}"
    return slug


def clean_speech_form(raw: str) -> str:
    cleaned = re.sub(r"\s*\([^)]*\)", "", raw)
    cleaned = re.sub(r"\s*/\s*", ", ", cleaned)
    return cleaned.strip()


def unescape_ts_string(raw: str) -> str:
    return (
        raw.replace("\\'", "'")
        .replace('\\"', '"')
        .replace("\\n", " ")
        .replace("\\t", " ")
        .strip()
    )


def extract_string_tuples(content: str, array_name: str) -> List[List[str]]:
    pattern = re.compile(rf"const\s+{re.escape(array_name)}[^=]*=\s*\[(.*?)\];", re.DOTALL)
    match = pattern.search(content)
    if not match:
        return []
    block = match.group(1)
    rows: List[List[str]] = []
    row_re = re.compile(r"\[\s*((?:(?:'(?:\\.|[^'])*'|\"(?:\\.|[^\"])*\")\s*,?\s*)+)\]")
    str_re = re.compile(r"'((?:\\.|[^'])*)'|\"((?:\\.|[^\"])*)\"")
    for row_match in row_re.finditer(block):
        items: List[str] = []
        for s_match in str_re.finditer(row_match.group(1)):
            val = s_match.group(1) if s_match.group(1) is not None else s_match.group(2)
            items.append(unescape_ts_string(val))
        if items:
            rows.append(items)
    return rows


def extract_field_values(content: str, field_name: str) -> List[str]:
    pattern = re.compile(
        rf"\b{re.escape(field_name)}\s*:\s*(?:'((?:\\.|[^'])*)'|\"((?:\\.|[^\"])*)\")"
    )
    results: List[str] = []
    for match in pattern.finditer(content):
        val = match.group(1) if match.group(1) is not None else match.group(2)
        cleaned = unescape_ts_string(val)
        if cleaned:
            results.append(cleaned)
    return results


def extract_pronoun_rows(content: str) -> List[Tuple[str, str]]:
    """Extrae clips individuales y combinados de la matriz de pronombres."""
    clips: List[Tuple[str, str]] = []
    row_blocks = re.split(r"\{\s*id:\s*'p-[^']+'", content)
    for block in row_blocks[1:]:
        forms = extract_field_values(block, "form")
        sentences = extract_field_values(block, "sentence")
        for f in forms:
            clips.append((slugify_audio_text(f), f))
        for s in sentences:
            clips.append((slugify_audio_text(s), s))
        if len(forms) >= 4:
            combined_slug = slugify_audio_text(", ".join(forms))
            combined_tts = (
                ", ".join(forms) + "."
                if combined_slug == "you-you-your-yours-yourself"
                else ". ".join(forms) + "."
            )
            clips.append((combined_slug, combined_tts))
    return clips


def collect_clips_from_units(units_dir: Path) -> Dict[str, str]:
    """
    Retorna un diccionario {slug: texto_tts} con todos los audios necesarios
    para todas las unidades en src/data/units/*.ts.
    """
    clips: Dict[str, str] = {}

    def register(text: str, slug_override: str | None = None, tts_override: str | None = None) -> None:
        clean = text.strip()
        if not clean:
            return
        slug = slug_override or slugify_audio_text(clean)
        tts_text = (tts_override or clean).strip()
        if slug not in clips:
            clips[slug] = tts_text

    ts_files = sorted(units_dir.glob("*.ts"))
    for path in ts_files:
        if path.name == "index.ts":
            continue
        content = path.read_text(encoding="utf-8")

        # 1. Verbos Irregulares (tuplas [base, past, participle, spanish])
        for row in extract_string_tuples(content, "RAW_IRREGULAR_VERBS"):
            if len(row) < 3:
                continue
            base_raw, past_raw, part_raw = row[0], row[1], row[2]
            base_lower = base_raw.strip().lower()
            if base_lower == "read":
                # Excepción obligatoria de pronunciación:
                # infinitivo -> read.mp3 (/riːd/)
                # pasado simple y participio -> read-past.mp3 sintetizado desde "red" (/rɛd/)
                register("read", slug_override="read", tts_override="read")
                register("red", slug_override="read-past", tts_override="red")
                register("read, red, red", slug_override="read-read-read", tts_override="read. red. red.")
            elif base_lower == "tear":
                # Heterónimo: verbo tear (rasgar /tɛər/) vs tear (lágrima /tɪər/)
                past = clean_speech_form(past_raw)
                part = clean_speech_form(part_raw)
                register("Tear", slug_override="tear", tts_override="tare")
                register(past)
                register(part)
                register(f"Tear, {past}, {part}", tts_override=f"tare. {past}. {part}.")
            else:
                base = clean_speech_form(base_raw)
                past = clean_speech_form(past_raw)
                part = clean_speech_form(part_raw)
                register(base)
                register(past)
                register(part)
                register(f"{base}, {past}, {part}", tts_override=f"{base}. {past}. {part}.")

        # 2. Verbos Regulares (tuplas [base, past, participle, edSound, spanish, note?])
        for row in extract_string_tuples(content, "RAW_REGULAR_VERBS"):
            if len(row) < 3:
                continue
            base = clean_speech_form(row[0])
            past = clean_speech_form(row[1])
            part = clean_speech_form(row[2])
            register(base)
            register(past)
            register(part)
            register(f"{base}, {past}", tts_override=f"{base}. {past}.")

        # 3. Verbos en objetos literales futuros ({ base, past, participle })
        verb_obj_re = re.compile(
            r"base\s*:\s*['\"]([^'\"]+)['\"].*?past\s*:\s*['\"]([^'\"]+)['\"].*?participle\s*:\s*['\"]([^'\"]+)['\"]",
            re.DOTALL,
        )
        for m in verb_obj_re.finditer(content):
            b, p, pp = clean_speech_form(m.group(1)), clean_speech_form(m.group(2)), clean_speech_form(m.group(3))
            if b.lower() == "read":
                register("read", slug_override="read", tts_override="read")
                register("red", slug_override="read-past", tts_override="red")
                register("read, red, red", slug_override="read-read-read", tts_override="read. red. red.")
            elif b.lower() == "tear":
                register("Tear", slug_override="tear", tts_override="tare")
                register(p)
                register(pp)
                register(f"Tear, {p}", tts_override=f"tare. {p}.")
                register(f"Tear, {p}, {pp}", tts_override=f"tare. {p}. {pp}.")
            else:
                register(b)
                register(p)
                register(pp)
                register(f"{b}, {p}", tts_override=f"{b}. {p}.")
                register(f"{b}, {p}, {pp}", tts_override=f"{b}. {p}. {pp}.")

        # 4. Abecedario (letter) con nombres fonéticos en inglés
        for letter in extract_field_values(content, "letter"):
            upper = letter.strip().upper()
            tts_name = ALPHABET_TTS_NAMES.get(upper, letter)
            register(letter, tts_override=tts_name)

        # 5. Símbolos y Vocabulario ({ symbol, en } o { en, es })
        symbol_en_re = re.compile(
            r"symbol\s*:\s*['\"][^'\"]+['\"]\s*,\s*en\s*:\s*['\"]([^'\"]+)['\"]"
        )
        symbol_vals = {m.group(1).strip() for m in symbol_en_re.finditer(content)}
        for s_en in symbol_vals:
            register(s_en.split(" / ")[0].strip())

        for en_val in extract_field_values(content, "en"):
            if en_val in symbol_vals:
                continue
            cleaned = clean_speech_form(en_val)
            register(cleaned)
            if cleaned != en_val:
                register(en_val)

        # 6. Matriz de pronombres
        for slug, tts_text in extract_pronoun_rows(content):
            register(tts_text, slug_override=slug, tts_override=tts_text)

        # 7. Ejercicios y Flashcards
        for field in (
            "audioText",
            "fullSentence",
            "correctedSentence",
            "correctSentence",
            "audioFront",
            "audioBack",
        ):
            for val in extract_field_values(content, field):
                if val.strip().lower() == "read":
                    register("read", slug_override="read", tts_override="read")
                elif val.strip().lower() == "tear":
                    register("Tear", slug_override="tear", tts_override="tare")
                else:
                    register(val)

        # 8. Lecturas de comprensión (paragraphs de strings directos) y modelo Penfriend
        penfriend_re = re.compile(
            r"salutation\s*:\s*(?:'((?:\\.|[^'])*)'|\"((?:\\.|[^\"])*)\")\s*,\s*paragraphs\s*:\s*\[(.*?)\]",
            re.DOTALL,
        )
        str_re = re.compile(r"'((?:\\.|[^'])*)'|\"((?:\\.|[^\"])*)\"")
        for m in penfriend_re.finditer(content):
            sal = unescape_ts_string(m.group(1) if m.group(1) is not None else m.group(2))
            paras = [
                unescape_ts_string(s.group(1) if s.group(1) is not None else s.group(2))
                for s in str_re.finditer(m.group(3))
            ]
            if sal and paras:
                register(f"{sal} {' '.join(paras)}")

        direct_para_re = re.compile(r"\bparagraphs\s*:\s*\[\s*(?:'|\")(.*?)\]", re.DOTALL)
        for m in direct_para_re.finditer(content):
            full_match = m.group(0)
            paras = [
                unescape_ts_string(s.group(1) if s.group(1) is not None else s.group(2))
                for s in str_re.finditer(full_match)
            ]
            joined = " ".join(paras).strip()
            if joined:
                register(joined)

    return clips


def load_manifest() -> Dict[str, Any]:
    if not MANIFEST_PATH.exists():
        return {}
    try:
        data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:  # noqa: BLE001
        return {}


def save_manifest(manifest: Dict[str, Any]) -> None:
    tmp_manifest = MANIFEST_PATH.with_suffix(".json.tmp")
    tmp_manifest.write_text(json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True), encoding="utf-8")
    os.replace(tmp_manifest, MANIFEST_PATH)


async def synthesize_one(
    semaphore: asyncio.Semaphore,
    edge_tts_module,
    slug: str,
    text: str,
    output_dir: Path,
    voice: str,
    rate: str,
) -> Tuple[str, str, bool, str | None]:
    target = output_dir / f"{slug}.mp3"
    tmp_target = output_dir / f".{slug}.mp3.tmp"

    async with semaphore:
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                communicate = edge_tts_module.Communicate(text, voice, rate=rate)
                await communicate.save(str(tmp_target))
                size = tmp_target.stat().st_size if tmp_target.exists() else 0
                if size < MIN_VALID_MP3_BYTES:
                    raise ValueError(f"Archivo MP3 demasiado pequeño ({size}B)")
                os.replace(tmp_target, target)
                return slug, text, True, None
            except Exception as exc:  # noqa: BLE001
                if tmp_target.exists():
                    tmp_target.unlink(missing_ok=True)
                if attempt == MAX_RETRIES:
                    return slug, text, False, str(exc)
                await asyncio.sleep(1.0 * attempt)

    return slug, text, False, "Error desconocido"


async def synthesize_pending(
    edge_tts_module,
    pending: List[Tuple[str, str]],
    skipped: int,
    output_dir: Path,
    voice: str,
    rate: str,
    manifest: Dict[str, Any],
) -> int:
    semaphore = asyncio.Semaphore(MAX_CONCURRENCY)
    tasks = [
        synthesize_one(semaphore, edge_tts_module, slug, text, output_dir, voice, rate)
        for slug, text in pending
    ]

    generated = 0
    failed: List[Tuple[str, str]] = []
    total = len(tasks)

    for coro in asyncio.as_completed(tasks):
        slug, text, ok, err = await coro
        if ok:
            generated += 1
            manifest[slug] = {"voice": voice, "rate": rate, "text": text}
            if generated % 25 == 0 or generated == total:
                save_manifest(manifest)
                print(f"Progreso: {generated}/{total} generados...")
        else:
            failed.append((slug, err or "Error desconocido"))

    save_manifest(manifest)
    print(f"Finalizado: {generated} generados, {skipped} omitidos, {len(failed)} errores.")
    if generated:
        print(
            "AVISO: sube AUDIO_CACHE_VERSION en src/offline/config.ts antes de desplegar.\n"
            "  Los navegadores guardan un año los 404 de /audio/ (Cache-Control immutable),\n"
            "  así que sin cambiar la versión seguirán usando la voz del sistema."
        )
    if failed:
        for slug, err in failed[:15]:
            print(f"  [ERROR] {slug}.mp3: {err}", file=sys.stderr)
        return 1

    return 0


async def synthesize_previews(edge_tts_module, rate: str) -> int:
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    semaphore = asyncio.Semaphore(len(PREVIEW_VOICES))
    tasks = [
        synthesize_one(semaphore, edge_tts_module, name, PREVIEW_TEXT, PREVIEW_DIR, voice_id, rate)
        for name, voice_id in PREVIEW_VOICES
    ]
    results = await asyncio.gather(*tasks)
    failed = [(slug, err) for slug, _text, ok, err in results if not ok]
    if failed:
        for slug, err in failed:
            print(f"  [ERROR] {slug}.mp3: {err}", file=sys.stderr)
        return 1

    print(f"Muestras comparativas generadas en: {PREVIEW_DIR}")
    for name, voice_id in PREVIEW_VOICES:
        print(f"  - {PREVIEW_DIR / f'{name}.mp3'} ({voice_id})")
    return 0


def run_preview(rate: str, dry_run: bool) -> int:
    print(f"EasyEnglish — Muestras comparativas de voz (rate={rate})")
    print(f"Texto de prueba: {PREVIEW_TEXT!r}")
    if dry_run:
        for name, voice_id in PREVIEW_VOICES:
            print(f"  - {PREVIEW_DIR / f'{name}.mp3'} <= {voice_id}")
        return 0

    try:
        import edge_tts  # type: ignore
    except ImportError:
        print(
            "Error: falta la librería 'edge-tts'. Instálala con:\n  pip install edge-tts",
            file=sys.stderr,
        )
        return 1

    return asyncio.run(synthesize_previews(edge_tts, rate))


def run_generation(voice: str, rate: str, force: bool, dry_run: bool) -> int:
    if not UNITS_DIR.exists():
        print(f"Error: no existe el directorio {UNITS_DIR}", file=sys.stderr)
        return 1

    clips = collect_clips_from_units(UNITS_DIR)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest = load_manifest()

    pending: List[Tuple[str, str]] = []
    skipped = 0
    for slug, text in sorted(clips.items()):
        mp3_path = OUTPUT_DIR / f"{slug}.mp3"
        entry = manifest.get(slug)
        is_valid_existing = (
            not force
            and mp3_path.exists()
            and mp3_path.stat().st_size >= MIN_VALID_MP3_BYTES
            and isinstance(entry, dict)
            and entry.get("voice") == voice
            and entry.get("rate") == rate
            and entry.get("text") == text
        )
        if is_valid_existing:
            skipped += 1
        else:
            pending.append((slug, text))

    print(f"EasyEnglish — Pipeline edge-tts ({voice}, rate={rate}, force={force})")
    print(f"Clips totales detectados: {len(clips)}")
    print(f"Ya existentes (omitidos): {skipped}")
    print(f"Pendientes por generar:   {len(pending)}")

    if "read" in clips and "read-past" in clips:
        print(
            f"Verificación excepción 'read': read.mp3 -> '{clips['read']}' | read-past.mp3 -> '{clips['read-past']}'"
        )
    if "tear" in clips:
        print(
            f"Verificación excepción 'tear': tear.mp3 -> '{clips['tear']}' | tear-tore-torn.mp3 -> '{clips.get('tear-tore-torn', '')}'"
        )

    if dry_run:
        preview = pending[:10]
        if preview:
            print("Muestra de pendientes:")
            for slug, text in preview:
                print(f"  - {slug}.mp3 <= {text!r}")
        return 0

    if not pending:
        print("Todo al día. No hay audios nuevos por generar (usa --force para regenerar todo).")
        return 0

    try:
        import edge_tts  # type: ignore
    except ImportError:
        print(
            "Error: falta la librería 'edge-tts'. Instálala con:\n  pip install edge-tts",
            file=sys.stderr,
        )
        return 1

    return asyncio.run(synthesize_pending(edge_tts, pending, skipped, OUTPUT_DIR, voice, rate, manifest))


def main() -> int:
    parser = argparse.ArgumentParser(description="Genera MP3 offline con edge-tts para EasyEnglish")
    parser.add_argument(
        "--voice",
        default=DEFAULT_VOICE,
        help=f"Voz neuronal de edge-tts (por defecto: {DEFAULT_VOICE})",
    )
    parser.add_argument(
        "--rate",
        default=DEFAULT_RATE,
        help=f"Velocidad de habla (por defecto: {DEFAULT_RATE.replace('%', '%%')})",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Regenera y sobrescribe todos los MP3 existentes",
    )
    parser.add_argument(
        "--preview",
        action="store_true",
        help="Genera muestras cortas en public/audio/preview/ para comparar voces",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Lista los clips extraídos sin llamar a edge-tts",
    )
    args = parser.parse_args()

    if args.preview:
        return run_preview(rate=args.rate, dry_run=args.dry_run)
    return run_generation(voice=args.voice, rate=args.rate, force=args.force, dry_run=args.dry_run)


if __name__ == "__main__":
    raise SystemExit(main())
