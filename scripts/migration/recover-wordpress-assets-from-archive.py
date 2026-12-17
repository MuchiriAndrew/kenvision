"""Recover only public assets named in the reviewed WordPress asset manifest."""
import hashlib
import json
import mimetypes
import pathlib
import shutil
import tarfile
import sys

root = pathlib.Path(sys.argv[1])
archive = pathlib.Path(sys.argv[2])
manifest_path = root / "assets.json"
assets = json.loads(manifest_path.read_text())
missing = {entry["path"]: entry for entry in assets if not entry.get("local")}

def suffix_for(path):
    # Strip the source's legacy install folders while keeping the uploads-relative path.
    marker = "/wp-content/uploads/"
    index = path.find(marker)
    return path[index + len(marker):] if index >= 0 else None

needed = {}
for path, entry in missing.items():
    suffix = suffix_for(path)
    if suffix:
        needed.setdefault(suffix, []).append(entry)

recovered = set()
with tarfile.open(archive, mode="r|gz") as bundle:
    for member in bundle:
        member_name = member.name.lstrip("./")
        marker = "wp-content/uploads/"
        if not member.isfile() or marker not in member_name:
            continue
        relative = member_name.split(marker, 1)[-1]
        candidates = needed.get(relative, [])
        candidates = [entry for entry in candidates if entry["path"] not in recovered]
        if not candidates:
            continue
        source = bundle.extractfile(member)
        if source is None:
            continue
        entry = candidates[0]
        path = entry["path"]
        filename = hashlib.sha256(path.encode()).hexdigest() + pathlib.PurePosixPath(path).suffix.lower()
        target = root / filename
        digest = hashlib.sha256()
        size = 0
        with target.open("wb") as output:
            while chunk := source.read(1024 * 1024):
                output.write(chunk)
                digest.update(chunk)
                size += len(chunk)
        target.chmod(0o600)
        entry.update({"local": filename, "bytes": size, "sha256": digest.hexdigest(),
                      "mime": mimetypes.guess_type(path)[0] or "application/octet-stream",
                      "status": 200, "recoveredFrom": "archive:" + member.name})
        recovered.add(path)
        for entry in candidates[1:]:
            path = entry["path"]
            filename = hashlib.sha256(path.encode()).hexdigest() + pathlib.PurePosixPath(path).suffix.lower()
            target = root / filename
            shutil.copyfile(root / (hashlib.sha256(candidates[0]["path"].encode()).hexdigest() + pathlib.PurePosixPath(candidates[0]["path"]).suffix.lower()), target)
            target.chmod(0o600)
            entry.update({"local": filename, "bytes": size, "sha256": entry.get("sha256"),
                          "mime": mimetypes.guess_type(path)[0] or "application/octet-stream",
                          "status": 200, "recoveredFrom": "archive:" + member.name})
            recovered.add(path)
        source.close()

manifest_path.write_text(json.dumps(assets, ensure_ascii=False))
manifest_path.chmod(0o600)
print(json.dumps({"total": len(assets), "available": sum(bool(x.get("local")) for x in assets),
                  "missing": len(assets) - sum(bool(x.get("local")) for x in assets),
                  "recoveredFromArchive": len(recovered),
                  "stillMissing": [x["path"] for x in assets if not x.get("local")][:30]}))
