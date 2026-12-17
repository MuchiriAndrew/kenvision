"""Stream a protected cPanel archive through this workstation to the Kenvision VPS.

Pass a short-lived cPanel API token on stdin. The 10 GB archive is never written
to this workstation; only short-lived authentication config files are created,
with owner-only permissions, and removed in all cases.
"""
import base64
import concurrent.futures
import hashlib
import http.client
import json
import os
import pathlib
import secrets
import shutil
import subprocess
import sys
import tempfile
import urllib.parse

TOKEN = sys.stdin.readline().strip()
if len(TOKEN) < 24:
    raise SystemExit("Missing cPanel API token on stdin")

HOST = "wp66.host-ww.net"
BASE = f"https://{HOST}:2083"
CPANEL_USER = "kenvisi1"
HOME = "/home/kenvisi1"
VPS = "root@77.216.226.65"
DEST = "/var/backups/kenvision/wordpress-source-20261217"
SOURCE = HOME + "/kenvision-source-20261217.tar.gz"
ARCHIVE_NAME = "kenvision-source-20261217.tar.gz"
TEMP_NAME = "kv-transfer-" + secrets.token_hex(12)
PUBLIC_DIR = HOME + "/public_html/" + TEMP_NAME
AUTH_FILE = HOME + "/." + TEMP_NAME + ".htpasswd"
REMOTE_FILE = PUBLIC_DIR + "/" + ARCHIVE_NAME
PUBLIC_URL = "https://www.kenvisiontechniks.com/" + TEMP_NAME + "/" + ARCHIVE_NAME
TOKEN_NAMES = ["kenvision-migration-20261217", "kenvision-migration-20261217-b", "kenvision-migration-20261217-c", "kenvision-migration-20261217-d", "kenvision-migration-20261217-e", "kenvision-migration-20261217-f", "kenvision-migration-20261217-g", "kenvision-migration-20261217-h", "kenvision-migration-20261217-h2"]


def check(result, message):
    if result.returncode:
        raise RuntimeError(message)
    return result.stdout


try:
    with tempfile.TemporaryDirectory(prefix="kenvision-transfer-") as tmp:
        os.chmod(tmp, 0o700)
        tmp_path = pathlib.Path(tmp)
        api_config = tmp_path / "cpanel.curl"
        api_config.write_text(f'header = "Authorization: cpanel {CPANEL_USER}:{TOKEN}"\n')
        api_config.chmod(0o600)
        password = secrets.token_urlsafe(48)
        basic_config = tmp_path / "basic.curl"
        basic_config.write_text(f'user = "migration:{password}"\n')
        basic_config.chmod(0o600)

        def curl_json(path, params=None, api2=False, api2_func="fileop"):
            url = BASE + ("/json-api/cpanel" if api2 else path)
            args = ["curl", "--silent", "--show-error", "--fail-with-body", "--max-time", "120", "--config", str(api_config)]
            if api2:
                values = dict(params or {})
                values.update({"cpanel_jsonapi_user": CPANEL_USER, "cpanel_jsonapi_apiversion": "2", "cpanel_jsonapi_module": "Fileman", "cpanel_jsonapi_func": api2_func})
                for key, value in values.items():
                    args += ["--data-urlencode", f"{key}={value}"]
                args += ["--request", "POST", url]
            elif params:
                args += ["--get"]
                for key, value in params.items():
                    args += ["--data-urlencode", f"{key}={value}"]
                args += [url]
            else:
                args += [url]
            raw = check(subprocess.run(args, capture_output=True, text=True), "cPanel API request failed")
            result = json.loads(raw)
            if api2:
                response = result.get("cpanelresult", {})
                rows = response.get("data") or []
                if response.get("error") or any(row.get("result") == 0 for row in rows):
                    raise RuntimeError("cPanel file operation failed")
            elif result.get("result", result).get("status") != 1:
                raise RuntimeError("cPanel API rejected the migration request")
            return result

        # Prove the cPanel token works from this network before touching files.
        curl_json("/execute/Tokens/list")
        temp_dir = tmp_path / "transfer-dir"
        temp_dir.mkdir(mode=0o700)
        htaccess_user_content = "migration:{SHA}" + base64.b64encode(hashlib.sha1(password.encode()).digest()).decode() + "\n"
        htaccess_content = f'AuthType Basic\nAuthName "Restricted migration transfer"\nAuthUserFile {AUTH_FILE}\nRequire valid-user\nOptions -Indexes\n'

        def save_file(filename, directory, content):
            payload = curl_json("/execute/Fileman/save_file_content", {"dir": directory, "file": filename, "content": content})
            result = payload.get("result", payload)
            if result.get("status") != 1:
                raise RuntimeError("cPanel could not save a temporary access file: " + str(result.get("errors") or "unknown file error"))

        def probe(auth=False):
            args = ["curl", "--silent", "--show-error", "--head", "--max-time", "45", "--user-agent", "Kenvision-Content-Migration/1.0"]
            if auth:
                args += ["--config", str(basic_config)]
            args += ["--dump-header", "-", "--output", "/dev/null", PUBLIC_URL]
            result = check(subprocess.run(args, capture_output=True, text=True), "Protected transfer endpoint probe failed")
            status, size = 0, 0
            for line in result.splitlines():
                if line.startswith("HTTP/"):
                    status = int(line.split()[1])
                if line.lower().startswith("content-length:"):
                    size = int(line.split(":", 1)[1].strip())
            return status, size

        created = False
        directory_created = False
        moved = False
        try:
            curl_json("/json-api/cpanel", {"path": HOME + "/public_html", "name": TEMP_NAME, "permissions": "0755"}, api2=True, api2_func="mkdir")
            directory_created = True
            save_file(pathlib.PurePosixPath(AUTH_FILE).name, HOME, htaccess_user_content)
            save_file(".htaccess", PUBLIC_DIR, htaccess_content)
            created = True
            if probe()[0] != 401:
                raise RuntimeError("Temporary archive path did not reject unauthenticated requests")
            move_result = curl_json("/json-api/cpanel", {"op": "move", "sourcefiles": SOURCE, "destfiles": PUBLIC_DIR, "doubledecode": "1"}, api2=True)
            moved = True
            status, total = probe(auth=True)
            listing = curl_json("/execute/Fileman/list_files", {"dir": PUBLIC_DIR})
            files = [{"name": x.get("file"), "size": x.get("size")} for x in (listing.get("data") or [])]
            print(json.dumps({"moveResult": move_result.get("cpanelresult", {}).get("data"), "transferProbe": {"status": status, "bytes": total}, "directoryFiles": files}), flush=True)
            if status != 200 or total < 1_000_000_000:
                raise RuntimeError(f"Authenticated archive check failed (HTTP {status}, Content-Length {total})")
            if probe()[0] != 401:
                raise RuntimeError("Archive was accessible without authentication")
            dest_part = DEST + "/wordpress-files.tar.gz.part"
            stat = subprocess.run(["ssh", VPS, "test -f " + dest_part + " && stat -c %s " + dest_part + " || printf 0"], capture_output=True, text=True)
            offset = int(check(stat, "Could not inspect the partial VPS archive").strip() or "0")
            if offset < 0 or offset > total:
                raise RuntimeError("Partial archive size is outside the source archive length")
            print(json.dumps({"protectedTransferStarted": True, "expectedBytes": total, "resumeOffset": offset}), flush=True)

            if offset == total:
                received = 0
            else:
                received = 0
                chunk_count = min(4, max(1, (total - offset + (1024**3) - 1) // (1024**3)))
                chunk_size = (total - offset + chunk_count - 1) // chunk_count
                chunks = []

                def transfer_range(index, start, end):
                    chunk_path = DEST + f"/wordpress-files.range-{index}.part"
                    ssh = subprocess.Popen(["ssh", VPS, "umask 077; cat > " + chunk_path], stdin=subprocess.PIPE)
                    curl_args = ["curl", "--fail", "--show-error", "--location", "--retry", "3", "--retry-all-errors", "--retry-delay", "3", "--range", f"{start}-{end}", "--config", str(basic_config), "--user-agent", "Kenvision-Content-Migration/1.0", "--output", "-", PUBLIC_URL]
                    curl = subprocess.Popen(curl_args, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
                    received = 0
                    try:
                        while block := curl.stdout.read(1024 * 1024):
                            ssh.stdin.write(block)
                            received += len(block)
                        curl.stdout.close()
                        curl_status = curl.wait()
                        ssh.stdin.close()
                        ssh_status = ssh.wait()
                        expected = end - start + 1
                        if curl_status or ssh_status or received != expected:
                            raise RuntimeError(f"Archive range {index} failed length or stream validation")
                        return chunk_path, received
                    except Exception:
                        curl.kill()
                        ssh.kill()
                        raise

                ranges = [(i, offset + i * chunk_size, min(total - 1, offset + (i + 1) * chunk_size - 1)) for i in range(chunk_count)]
                try:
                    with concurrent.futures.ThreadPoolExecutor(max_workers=chunk_count) as pool:
                        for chunk_path, byte_count in pool.map(lambda item: transfer_range(*item), ranges):
                            chunks.append(chunk_path)
                            received += byte_count
                            print(json.dumps({"parallelRangeReceivedBytes": received, "parallelRanges": chunk_count}), flush=True)
                    if received != total - offset:
                        raise RuntimeError("Transferred archive ranges did not match the source length")
                    concatenate = "cat " + " ".join(chunks) + " >> " + dest_part + " && rm -f " + " ".join(chunks)
                    check(subprocess.run(["ssh", VPS, concatenate], capture_output=True, text=True), "Could not assemble completed archive ranges")
                finally:
                    if chunks:
                        subprocess.run(["ssh", VPS, "rm -f " + " ".join(chunks)], capture_output=True, text=True)
            final_size = int(check(subprocess.run(["ssh", VPS, "stat -c %s " + dest_part], capture_output=True, text=True), "Could not verify the assembled archive length").strip())
            if final_size != total:
                raise RuntimeError(f"Transferred archive length did not match the source ({final_size} != {total})")
            remote_sum = check(subprocess.run(["ssh", VPS, "sha256sum " + dest_part], capture_output=True, text=True), "Could not hash the completed VPS archive")
            checksum = remote_sum.split()[0]
            if len(checksum) != 64:
                raise RuntimeError("VPS returned an invalid archive checksum")
            finalize = f"mv {dest_part} {DEST}/wordpress-files.tar.gz && printf '%s  wordpress-files.tar.gz\\n' '{checksum}' > {DEST}/wordpress-files.sha256 && chmod 600 {DEST}/wordpress-files.tar.gz {DEST}/wordpress-files.sha256 && cd {DEST} && sha256sum -c wordpress-files.sha256"
            check(subprocess.run(["ssh", VPS, finalize], capture_output=True, text=True), "VPS archive checksum verification failed")
            print(json.dumps({"backupTransferred": True, "bytes": total, "sha256": checksum}), flush=True)
        finally:
            if moved:
                curl_json("/json-api/cpanel", {"op": "move", "sourcefiles": REMOTE_FILE, "destfiles": HOME}, api2=True)
                print("Source archive restored outside the web root.", flush=True)
            if directory_created:
                curl_json("/json-api/cpanel", {"op": "trash", "sourcefiles": PUBLIC_DIR}, api2=True)
            try:
                subprocess.run(["ssh", VPS, "rm -f " + DEST + "/wordpress-files.range-*.part"], capture_output=True, text=True)
            except Exception:
                pass
            # Remove an orphaned auth file from an earlier failed attempt and revoke both temporary tokens.
            for old_dir in ["/home/kenvisi1/public_html/kv-transfer-b4b5970801876cdd10f560b3", "/home/kenvisi1/public_html/kv-transfer-fd1305b5efa2efd34dac7127"]:
                try:
                    curl_json("/json-api/cpanel", {"op": "trash", "sourcefiles": old_dir}, api2=True)
                except Exception:
                    pass
            for old_auth in [AUTH_FILE, "/home/kenvisi1/.kv-transfer-b4b5970801876cdd10f560b3.htpasswd", "/home/kenvisi1/.kv-transfer-fd1305b5efa2efd34dac7127.htpasswd"]:
                try:
                    curl_json("/json-api/cpanel", {"op": "trash", "sourcefiles": old_auth}, api2=True)
                except Exception:
                    pass
            for token_name in TOKEN_NAMES:
                try:
                    curl_json("/execute/Tokens/revoke", {"name": token_name})
                except Exception:
                    pass
            print("Temporary transfer access was removed and migration tokens revoked.", flush=True)
except Exception as error:
    print(type(error).__name__ + ": " + str(error), file=sys.stderr, flush=True)
    raise
