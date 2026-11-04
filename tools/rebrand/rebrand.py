#!/usr/bin/env python3
"""Rebrand BitChord -> SlickChord across a git checkout, and report every change.

Usage (run from anywhere, point --root at the checkout):
    python3 tools/rebrand/rebrand.py --root . --report-dir /path/to/reports            # dry run
    python3 tools/rebrand/rebrand.py --root . --report-dir /path/to/reports --apply    # rewrite

What it does
  1. Walks every git-tracked file (so build/, node_modules/ and ignored files are never touched).
  2. Replaces, in text files, with case preserved:
        BitChord -> <Brand>      bitchord -> <brand lower>      BITCHORD -> <BRAND UPPER>
     and rewrites the upstream repo slug  kushagrasinghx/BitChord -> <owner>/<repo>.
  3. Leaves PROTECTED references alone: hostnames of the original developer's live
     services (e.g. api.bitchord.kushagrasingh.in), which must keep pointing at BitChord.
  4. Renames files and directories whose names contain the old name (deepest first).
  5. Skips binary files (reported), and this tool's own folder.
  6. Writes report.md (human) and report.jsonl (every single replacement) to --report-dir.

Re-running on an already rebranded tree finds nothing to do (idempotent).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path

SELF_DIR = "tools/rebrand/"          # never scan or rewrite this tool itself
MAX_SNIPPET = 160


def build_regex() -> re.Pattern[bytes]:
    # Alternation order matters: protected + repo slug are tried before the generic names.
    return re.compile(
        rb"(?P<prot>[A-Za-z0-9.-]*bitchord\.kushagrasingh\.in)"
        rb"|(?P<slug>(?i:kushagrasinghx/bitchord))"
        rb"|(?P<up>BITCHORD)"
        rb"|(?P<cap>BitChord)"
        rb"|(?P<lo>bitchord)"
    )


def git_files(root: Path) -> list[str]:
    out = subprocess.run(
        ["git", "-C", str(root), "ls-files", "-z"], check=True, capture_output=True
    ).stdout
    return [p for p in out.decode("utf-8", "surrogateescape").split("\0") if p]


def is_binary(data: bytes) -> bool:
    return b"\0" in data[:8192]


def snippet(line: bytes) -> str:
    text = line.decode("utf-8", "replace").strip()
    return text if len(text) <= MAX_SNIPPET else text[: MAX_SNIPPET - 1] + "…"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", default=".", help="git checkout to rebrand")
    ap.add_argument("--report-dir", required=True, help="where report.md / report.jsonl are written")
    ap.add_argument("--brand", default="SlickChord", help="new product name (CamelCase)")
    ap.add_argument("--repo", default="shivaganesh9515/SlickChordMusic", help="owner/repo that replaces kushagrasinghx/BitChord")
    ap.add_argument("--apply", action="store_true", help="actually write changes (default is a dry run)")
    args = ap.parse_args()

    root = Path(args.root).resolve()
    report_dir = Path(args.report_dir)
    report_dir.mkdir(parents=True, exist_ok=True)

    brand = args.brand
    mapping = {
        "up": brand.upper().encode(),
        "cap": brand.encode(),
        "lo": brand.lower().encode(),
        "slug": args.repo.encode(),
    }
    rx = build_regex()

    files = [f for f in git_files(root) if not f.startswith(SELF_DIR)]

    content_changes: list[dict] = []          # one entry per replaced occurrence
    protected: list[dict] = []                # occurrences deliberately left alone
    pair_counts: Counter[tuple[str, str]] = Counter()
    per_file: Counter[str] = Counter()
    skipped_binary: list[str] = []
    skipped_undecodable: list[str] = []
    files_to_write: dict[str, bytes] = {}

    for rel in files:
        path = root / rel
        if not path.is_file() or path.is_symlink():
            continue
        data = path.read_bytes()
        if is_binary(data):
            if re.search(rb"bitchord", data, re.I):
                skipped_binary.append(rel)
            continue
        if not rx.search(data):
            continue

        lines = data.split(b"\n")
        new_lines: list[bytes] = []
        for lineno, line in enumerate(lines, 1):
            def repl(m: re.Match[bytes]) -> bytes:
                kind = m.lastgroup or ""
                old = m.group(0)
                if kind == "prot":
                    protected.append({"file": rel, "line": lineno, "text": old.decode(), "context": snippet(line)})
                    return old
                new = mapping[kind]
                content_changes.append({
                    "file": rel, "line": lineno,
                    "old": old.decode(), "new": new.decode(), "context": snippet(line),
                })
                pair_counts[(old.decode(), new.decode())] += 1
                per_file[rel] += 1
                return new

            new_lines.append(rx.sub(repl, line))
        new_data = b"\n".join(new_lines)
        if new_data != data:
            files_to_write[rel] = new_data

    # ---- path renames (computed on the ORIGINAL tracked names) ----
    name_rx = re.compile(r"BITCHORD|BitChord|bitchord")

    def rename_name(name: str) -> str:
        def r(m: re.Match[str]) -> str:
            return {"BITCHORD": brand.upper(), "BitChord": brand, "bitchord": brand.lower()}[m.group(0)]
        return name_rx.sub(r, name)

    path_renames: list[tuple[str, str]] = []
    seen_dirs: set[str] = set()
    for rel in files:
        parts = rel.split("/")
        for i in range(1, len(parts) + 1):
            prefix = "/".join(parts[:i])
            if prefix in seen_dirs or not name_rx.search(parts[i - 1]):
                continue
            seen_dirs.add(prefix)
            new_parts = parts[:i]
            new_parts[-1] = rename_name(new_parts[-1])
            # parents are renamed first, so compute the new location relative to renamed parents
            old_parent = "/".join(parts[: i - 1])
            new_parent = "/".join(rename_name(p) for p in parts[: i - 1])
            path_renames.append((prefix, (new_parent + "/" if new_parent else "") + new_parts[-1]))

    # ---- apply ----
    if args.apply:
        for rel, new_data in files_to_write.items():
            (root / rel).write_bytes(new_data)
        # deepest first so a directory is renamed after its children
        for old_rel, _ in sorted(path_renames, key=lambda t: t[0].count("/"), reverse=True):
            old_abs_parts = old_rel.split("/")
            # parents may already be renamed: rebuild current location
            cur = root
            for idx, part in enumerate(old_abs_parts):
                cur = cur / part
            # target = same parent (as it exists on disk now) + renamed last segment
            target = cur.parent / rename_name(old_abs_parts[-1])
            if cur.exists() and cur != target:
                target.parent.mkdir(parents=True, exist_ok=True)
                os.rename(cur, target)

    # ---- reports ----
    with open(report_dir / "report.jsonl", "w", encoding="utf-8") as fh:
        for c in content_changes:
            fh.write(json.dumps({"type": "replace", **c}, ensure_ascii=False) + "\n")
        for p in protected:
            fh.write(json.dumps({"type": "protected", **p}, ensure_ascii=False) + "\n")
        for old, new in path_renames:
            fh.write(json.dumps({"type": "rename", "old": old, "new": new}, ensure_ascii=False) + "\n")

    by_area: Counter[str] = Counter()
    for f, n in per_file.items():
        by_area[f.split("/")[0]] += n
    dir_renames = [(o, n) for o, n in path_renames if o in seen_dirs and any(x.startswith(o + "/") for x in files)]
    file_set = set(files)
    file_renames = [(o, n) for o, n in path_renames if o in file_set]

    md: list[str] = []
    md.append(f"# Rebrand report: BitChord -> {brand}\n")
    md.append(f"Mode: **{'APPLIED' if args.apply else 'DRY RUN'}**  ·  root: `{root}`\n")
    md.append("## Summary\n")
    md.append(f"- Occurrences replaced: **{len(content_changes)}** in **{len(per_file)}** files")
    md.append(f"- Files renamed: **{len(file_renames)}**, directories renamed: **{len(dir_renames)}**")
    md.append(f"- Protected references left unchanged (original developer's live services): **{len(protected)}**")
    md.append(f"- Binary files that mention the old name and were NOT edited: **{len(skipped_binary)}**\n")
    md.append("## Replacements by kind\n")
    md.append("| Old | New | Count |\n|---|---|---|")
    for (old, new), n in sorted(pair_counts.items(), key=lambda kv: -kv[1]):
        md.append(f"| `{old}` | `{new}` | {n} |")
    md.append("\n## Replacements by top-level folder\n")
    md.append("| Folder | Occurrences |\n|---|---|")
    for area, n in by_area.most_common():
        md.append(f"| `{area}` | {n} |")
    md.append("\n## Protected references (kept as-is)\n")
    if protected:
        md.append("| File | Line | Reference |\n|---|---|---|")
        for p in protected:
            md.append(f"| `{p['file']}` | {p['line']} | `{p['text']}` |")
    else:
        md.append("None.")
    md.append("\n## Binary files mentioning the old name (not edited)\n")
    md.extend([f"- `{f}`" for f in skipped_binary] or ["None."])
    md.append("\n## Renamed directories\n")
    md.extend([f"- `{o}` -> `{n}`" for o, n in sorted(dir_renames)] or ["None."])
    md.append("\n## Renamed files\n")
    md.extend([f"- `{o}` -> `{n}`" for o, n in sorted(file_renames)] or ["None."])
    md.append("\n## Every file with replacements (count)\n")
    md.extend([f"- `{f}`: {n}" for f, n in sorted(per_file.items())])
    md.append("\nFull line-by-line detail: `report.jsonl` (one JSON object per replacement).\n")
    (report_dir / "report.md").write_text("\n".join(md), encoding="utf-8")

    print(f"{'APPLIED' if args.apply else 'DRY RUN'}: {len(content_changes)} replacements in {len(per_file)} files, "
          f"{len(file_renames)} files + {len(dir_renames)} dirs renamed, {len(protected)} protected kept, "
          f"{len(skipped_binary)} binaries skipped")
    print(f"report: {report_dir / 'report.md'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
