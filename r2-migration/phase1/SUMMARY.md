# R2 Migration Phase 1 — Media Inventory & Hash Manifest Summary

Target bucket: `tidewater-archive-media` (public base `https://media.writteninthegenome.blog`)

## Stage 0: Located Media Trees & Out-of-Scope Media

- **In-scope media trees** (relative to repo root):
  - `frontend/public/assets`
  - `frontend/public/ancestry_documents`
- **Out-of-scope media directories** (excluded from `MANIFEST.jsonl`):
  - `frontend/public`: 4 files, 7,057,423 bytes (`.png`, `.svg`, `.webp`)
  - `frontend/src/assets`: 3 files, 25,892 bytes (`.png`, `.svg`)

## Per-Tree and Combined Totals

All counts and byte totals below were recomputed directly from `r2-migration/phase1/MANIFEST.jsonl` (4,053 rows):

| Tree | File Count | Total Bytes |
| --- | ---: | ---: |
| `frontend/public/assets` | 3,648 | 567,239,531 |
| `frontend/public/ancestry_documents` | 405 | 191,755,467 |
| **Combined** | **4,053** | **758,994,998** |

## File-Extension Breakdown (Both Trees)

| Extension | File Count | Total Bytes |
| --- | ---: | ---: |
| `.jpg` | 2,871 | 750,454,433 |
| `.pdf` | 764 | 3,339,971 |
| `.png` | 2 | 3,288,070 |
| `.jpeg` | 6 | 935,954 |
| `.json` | 395 | 516,724 |
| `.gif` | 14 | 456,628 |
| `.txt` | 1 | 3,218 |
| **Total** | **4,053** | **758,994,998** |

## 20 Largest Files

| Rank | Size (bytes) | Key |
| ---: | ---: | --- |
| 1 | 10,589,326 | `frontend/public/assets/archive_media/people/Pierce_Carey_2_MR_1873_Mass.jpg` |
| 2 | 6,054,558 | `frontend/public/assets/archive_media/people/Pierce_Philip_DR_1902_Mass.jpg` |
| 3 | 4,129,552 | `frontend/public/ancestry_documents/delaware_census/41262_b139441-00303.jpg` |
| 4 | 4,129,552 | `frontend/public/assets/archive_media/documents/41262_b139441-00303.jpg` |
| 5 | 3,755,298 | `frontend/public/ancestry_documents/delaware_census/M-T0627-03706-00273.jpg` |
| 6 | 3,755,298 | `frontend/public/assets/archive_media/documents/M-T0627-03706-00273.jpg` |
| 7 | 3,166,462 | `frontend/public/ancestry_documents/delaware_census/m-t0627-02303-00331.jpg` |
| 8 | 3,166,462 | `frontend/public/assets/archive_media/documents/m-t0627-02303-00331.jpg` |
| 9 | 2,988,405 | `frontend/public/ancestry_documents/delaware_census/m-t0627-00548-00377.jpg` |
| 10 | 2,988,405 | `frontend/public/assets/archive_media/documents/m-t0627-00548-00377.jpg` |
| 11 | 2,966,540 | `frontend/public/ancestry_documents/delaware_census/m-t0627-00548-00373.jpg` |
| 12 | 2,966,540 | `frontend/public/assets/archive_media/documents/m-t0627-00548-00373.jpg` |
| 13 | 2,964,379 | `frontend/public/ancestry_documents/delaware_census/m-t0627-00548-00379.jpg` |
| 14 | 2,964,379 | `frontend/public/assets/archive_media/documents/m-t0627-00548-00379.jpg` |
| 15 | 2,878,985 | `frontend/public/ancestry_documents/delaware_census/m-t0627-00548-00378.jpg` |
| 16 | 2,878,985 | `frontend/public/assets/archive_media/documents/m-t0627-00548-00378.jpg` |
| 17 | 2,869,024 | `frontend/public/ancestry_documents/delaware_census/m-t0627-00548-00715.jpg` |
| 18 | 2,869,024 | `frontend/public/assets/archive_media/documents/m-t0627-00548-00715.jpg` |
| 19 | 2,838,394 | `frontend/public/ancestry_documents/delaware_census/m-t0627-00548-00583.jpg` |
| 20 | 2,838,394 | `frontend/public/assets/archive_media/documents/m-t0627-00548-00583.jpg` |

## Zero-Byte Files

None (0 files).

## Keys Containing Spaces or Characters Outside `[A-Za-z0-9._/-]`

None (0 keys).

## Spot Re-Hash Verification (AC-2)

Five keys were randomly sampled from `r2-migration/phase1/MANIFEST.jsonl` (Python `random.seed(20261209)`) and re-hashed directly from disk; all 5 matched:

1. `frontend/public/assets/archive_media/family_trees/Johnston_James_Wancestry.jpg` — `c9a6337324c520c3f8ed361943193c4cb519c438e106a7c9179f910f747d3fcf` (match)
2. `frontend/public/assets/archive_media/people/Wilson_Howard_And_Jo_Wedding.jpg` — `38a172bcde56f0db7b1542b8e0196d900b9d8a5a7016350b5e192546b1222e16` (match)
3. `frontend/public/assets/archive_media/people/Wilson_Howard_Cfamily_1930.jpg` — `0c55cdd77e5c55cc129c30f300648a563fa82af5af5ca414fb4f50798174acae` (match)
4. `frontend/public/assets/archive_media/people/Ridgeway_Shawn_And_Baby_Chris_James.jpg` — `aeac59163ebe6969781112051f1ac4ee5f0a7c7f5622ba2ad21bc25c0bbf03de` (match)
5. `frontend/public/assets/archive_media/people/Carney_Whittingham_Family.jpg` — `85533657fe00dcdb1541c7246c6bbf4bdd81b0d527bb398fc11cbfb6e3209a44` (match)

## Exact Command Used to Compute Hashes

```bash
mkdir -p r2-migration/phase1 && python3 -c '
import hashlib, json, os

trees = ["frontend/public/assets", "frontend/public/ancestry_documents"]
entries = []

for tree in trees:
    for root, _, files in os.walk(tree):
        for fname in files:
            fpath = os.path.join(root, fname)
            key = fpath.replace(os.sep, "/")
            size_bytes = os.path.getsize(fpath)
            h = hashlib.sha256()
            with open(fpath, "rb") as f:
                for chunk in iter(lambda: f.read(1024 * 1024), b""):
                    h.update(chunk)
            entries.append((key, size_bytes, h.hexdigest()))

entries.sort(key=lambda x: x[0])

with open("r2-migration/phase1/MANIFEST.jsonl", "w", encoding="utf-8", newline="\n") as out:
    for key, size_bytes, sha256 in entries:
        out.write(json.dumps({"key": key, "size_bytes": size_bytes, "sha256": sha256}) + "\n")
'
```
