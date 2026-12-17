"""Recover still-missing public media only when its basename uniquely identifies archive bytes."""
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
missing = [entry for entry in assets if not entry.get("local")]

def canonical(path):
    marker = "/wp-content/uploads/"
    index = path.find(marker)
    return path[index + len(marker):] if index >= 0 else None

targets = {}
for entry in missing:
    suffix = canonical(entry["path"])
    if suffix:
        targets.setdefault(pathlib.PurePosixPath(suffix).name, []).append((suffix, entry))

scratch = root / ".basename-candidates"
scratch.mkdir(mode=0o700, exist_ok=True)
found = {}
with tarfile.open(archive, mode="r|gz") as bundle:
    for member in bundle:
        name = member.name.lstrip("./")
        marker = "wp-content/uploads/"
        if not member.isfile() or marker not in name:
            continue
        relative = name.split(marker, 1)[-1]
        basename = pathlib.PurePosixPath(relative).name
        if basename not in targets or member.size > 500 * 1024 * 1024:
            continue
        source = bundle.extractfile(member)
        if source is None:
            continue
        previous = found.get(basename)
        if previous and previous["ambiguous"]:
            source.close()
            continue
        digest = hashlib.sha256()
        size = 0
        if previous:
            for chunk in iter(lambda: source.read(1024 * 1024), b""):
                digest.update(chunk)
                size += len(chunk)
            if size != previous["size"] or digest.hexdigest() != previous["sha256"]:
                previous["ambiguous"] = True
                (scratch / previous["file"]).unlink(missing_ok=True)
            else:
                previous["members"].append(member.name)
            source.close()
            continue
        temp_name = hashlib.sha256((basename + member.name).encode()).hexdigest()
        temp_path = scratch / temp_name
        with temp_path.open("wb") as output:
            while chunk := source.read(1024 * 1024):
                output.write(chunk)
                digest.update(chunk)
                size += len(chunk)
        temp_path.chmod(0o600)
        source.close()
        found[basename] = {"file": temp_name, "size": size, "sha256": digest.hexdigest(),
                           "members": [member.name], "ambiguous": False}

recovered = 0
ambiguous = []
for basename, candidate in found.items():
    entries = targets[basename]
    suffixes = {suffix for suffix, entry in entries if not entry.get("local")}
    if candidate["ambiguous"] or len(suffixes) != 1:
        ambiguous.append(basename)
        continue
    for suffix, entry in entries:
        if entry.get("local"):
            continue
        path = entry["path"]
        filename = hashlib.sha256(path.encode()).hexdigest() + pathlib.PurePosixPath(path).suffix.lower()
        target = root / filename
        shutil.copyfile(scratch / candidate["file"], target)
        target.chmod(0o600)
        entry.update({"local": filename, "bytes": candidate["size"], "sha256": candidate["sha256"],
                      "mime": mimetypes.guess_type(path)[0] or "application/octet-stream", "status": 200,
                      "recoveredFrom": "unique-basename:" + candidate["members"][0]})
        recovered += 1

shutil.rmtree(scratch)
manifest_path.write_text(json.dumps(assets, ensure_ascii=False))
manifest_path.chmod(0o600)
print(json.dumps({"recoveredByUniqueBasename": recovered, "available": sum(bool(x.get("local")) for x in assets),
                  "missing": sum(not bool(x.get("local")) for x in assets), "ambiguousBasenames": len(ambiguous),
                  "ambiguousSamples": ambiguous[:20]}))
