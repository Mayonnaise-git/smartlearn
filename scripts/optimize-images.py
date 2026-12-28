#!/usr/bin/env python3
"""
Convert large PNG images in public/images/ to crisp WebP and update literal
references in src/.

Safe by default:
- Only touches .png files >= --min-kb (default: 150 KB).
- Only converts files whose exact path ("/images/.../name.png") or filename
  ("/name.png") is literally referenced in src/, so dynamic template strings
  are never broken.
- Only replaces a PNG when WebP saves at least 15% of the file size.
- Skips any file if a matching .webp already exists.

Usage:
  py scripts/optimize-images.py            # convert & update refs
  py scripts/optimize-images.py --dry-run  # preview only
  py scripts/optimize-images.py --min-kb 100
"""

from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image


def main() -> None:
    parser = argparse.ArgumentParser(description="Optimize large PNGs to WebP.")
    parser.add_argument("--min-kb", type=int, default=150, help="Minimum PNG size in KB")
    parser.add_argument("--quality", type=int, default=85, help="WebP quality (0-100)")
    parser.add_argument("--dry-run", action="store_true", help="Report without modifying files")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    img_dir = root / "public" / "images"
    src_dir = root / "src"

    src_files = [
        p
        for p in src_dir.rglob("*")
        if p.is_file() and p.suffix in {".ts", ".tsx", ".js", ".jsx", ".mjs", ".css", ".json"}
    ]
    src_contents = {p: p.read_text(encoding="utf-8") for p in src_files}
    all_text = "\n".join(src_contents.values())

    # Map basename -> count so we only use "/name.png" matching when unique.
    name_counts: dict[str, int] = {}
    for p in img_dir.rglob("*.png"):
        name_counts[p.name] = name_counts.get(p.name, 0) + 1

    candidates: list[tuple[int, Path, str]] = []
    min_bytes = args.min_kb * 1024
    for p in img_dir.rglob("*.png"):
        sz = p.stat().st_size
        if sz < min_bytes:
            continue
        if p.with_suffix(".webp").exists():
            continue
        web_path = "/" + p.relative_to(root / "public").as_posix()
        needle = None
        if web_path in all_text:
            needle = web_path
        elif name_counts.get(p.name, 0) == 1 and f"/{p.name}" in all_text:
            needle = f"/{p.name}"
        if needle:
            candidates.append((sz, p, needle))

    candidates.sort(reverse=True)
    if not candidates:
        print(f"No literally-referenced PNGs >= {args.min_kb} KB left to optimize.")
        return

    print(
        f"Found {len(candidates)} candidate PNG(s) >= {args.min_kb} KB "
        f"({sum(s for s, _, _ in candidates) / (1024 * 1024):.2f} MB)"
    )

    if args.dry_run:
        for sz, p, needle in candidates:
            print(f"  [dry-run] {sz // 1024:5d} KB  {p.relative_to(root).as_posix()}  ({needle})")
        return

    replacements: dict[str, str] = {}
    orig_total = 0
    new_total = 0
    converted = 0

    for sz, p, needle in candidates:
        webp_p = p.with_suffix(".webp")
        im = Image.open(p)
        im.save(webp_p, format="WEBP", quality=args.quality, method=6)
        new_sz = webp_p.stat().st_size
        if new_sz < sz * 0.85:
            orig_total += sz
            new_total += new_sz
            replacements[needle] = needle[:-4] + ".webp"
            p.unlink()
            converted += 1
            print(
                f"  converted {p.relative_to(root).as_posix()}: "
                f"{sz // 1024} KB -> {new_sz // 1024} KB"
            )
        else:
            webp_p.unlink()
            print(f"  skipped   {p.relative_to(root).as_posix()} (saving < 15%)")

    updated_files = 0
    for sf, text in src_contents.items():
        new_text = text
        for old, new in replacements.items():
            if old in new_text:
                new_text = new_text.replace(old, new)
        if new_text != text:
            sf.write_text(new_text, encoding="utf-8")
            updated_files += 1

    if orig_total:
        saved = orig_total - new_total
        print(
            f"Done: {converted} converted | "
            f"{orig_total / (1024 * 1024):.2f} MB -> {new_total / (1024 * 1024):.2f} MB | "
            f"saved {saved / (1024 * 1024):.2f} MB ({saved / orig_total * 100:.1f}%) | "
            f"updated {updated_files} file(s) in src/"
        )


if __name__ == "__main__":
    main()
