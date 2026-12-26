#!/usr/bin/env python3
"""Restore warehouse_night_shift_v11.zip from archive_parts/*.b64.partNN and verify SHA-256."""
import base64, glob, hashlib, pathlib, sys

EXPECTED = "c47581bd566b7c4fa4ef181631bfabc203551f196baef54e4b648a9b736e4c22"
root = pathlib.Path(__file__).resolve().parent
parts = sorted(glob.glob(str(root / "archive_parts" / "*.b64.part*")))
if not parts:
    sys.exit("archive_parts not found")
data = base64.b64decode("".join(pathlib.Path(p).read_text().strip() for p in parts))
digest = hashlib.sha256(data).hexdigest()
out = root / "warehouse_night_shift_v11.zip"
out.write_bytes(data)
print(f"wrote {out} ({len(data)} bytes)")
print(f"sha256 {digest}")
print("OK" if digest == EXPECTED else f"MISMATCH expected {EXPECTED}")
sys.exit(0 if digest == EXPECTED else 1)
