#!/usr/bin/env python3
"""Compare offline OSV-Scanner results for a pull request and its base."""

from __future__ import annotations

import json
import io
import html
import math
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path
from urllib.parse import quote


SEVERITY_RANK = {"UNKNOWN": -1, "LOW": 1, "MEDIUM": 2, "HIGH": 3, "CRITICAL": 4}
THRESHOLD_RANK = {"NONE": 99, "LOW": 1, "MEDIUM": 2, "HIGH": 3, "CRITICAL": 4}


def _roundup(value: float) -> float:
    return math.ceil(value * 10 - 1e-10) / 10


def _cvss_v3_base_score(vector: str) -> float | None:
    """Calculate a CVSS 3.x base score from an OSV vector when available."""
    if not vector.startswith(("CVSS:3.0/", "CVSS:3.1/")):
        return None
    metrics = dict(
        part.split(":", 1)
        for part in vector.split("/", 1)[1].split("/")
        if ":" in part
    )
    weights = {
        "AV": {"N": 0.85, "A": 0.62, "L": 0.55, "P": 0.20},
        "AC": {"L": 0.77, "H": 0.44},
        "UI": {"N": 0.85, "R": 0.62},
        "C": {"H": 0.56, "L": 0.22, "N": 0.0},
        "I": {"H": 0.56, "L": 0.22, "N": 0.0},
        "A": {"H": 0.56, "L": 0.22, "N": 0.0},
    }
    try:
        scope = metrics["S"]
        privilege_weights = {
            "U": {"N": 0.85, "L": 0.62, "H": 0.27},
            "C": {"N": 0.85, "L": 0.68, "H": 0.50},
        }
        exploitability = (
            8.22
            * weights["AV"][metrics["AV"]]
            * weights["AC"][metrics["AC"]]
            * privilege_weights[scope][metrics["PR"]]
            * weights["UI"][metrics["UI"]]
        )
        impact_sub = 1 - math.prod(
            1 - weights[key][metrics[key]] for key in ("C", "I", "A")
        )
        if scope == "U":
            impact = 6.42 * impact_sub
        else:
            impact = 7.52 * (impact_sub - 0.029) - 3.25 * (impact_sub - 0.02) ** 15
        if impact <= 0:
            return 0.0
        base = min(impact + exploitability, 10) if scope == "U" else min(1.08 * (impact + exploitability), 10)
        return _roundup(base)
    except (KeyError, ValueError):
        return None


def _severity(vulnerability: dict) -> str:
    database_severity = vulnerability.get("database_specific", {}).get("severity")
    if isinstance(database_severity, str):
        normalized = database_severity.strip().upper()
        if normalized == "MODERATE":
            normalized = "MEDIUM"
        if normalized in SEVERITY_RANK:
            return normalized

    scores = vulnerability.get("severity", [])
    numeric_scores: list[float] = []
    for item in scores if isinstance(scores, list) else []:
        score = item.get("score") if isinstance(item, dict) else None
        if not isinstance(score, str):
            continue
        try:
            numeric_scores.append(float(score))
            continue
        except ValueError:
            pass
        calculated = _cvss_v3_base_score(score)
        if calculated is not None:
            numeric_scores.append(calculated)

    if not numeric_scores:
        return "UNKNOWN"
    score = max(numeric_scores)
    if score >= 9:
        return "CRITICAL"
    if score >= 7:
        return "HIGH"
    if score >= 4:
        return "MEDIUM"
    return "LOW" if score > 0 else "UNKNOWN"


def _canonical_id(vulnerability: dict) -> str:
    identifiers = [vulnerability.get("id", "")]
    aliases = vulnerability.get("aliases", [])
    if isinstance(aliases, list):
        identifiers.extend(alias for alias in aliases if isinstance(alias, str))
    identifiers = [value for value in identifiers if isinstance(value, str) and value]
    for prefix in ("GHSA-", "CVE-"):
        preferred = sorted(value for value in identifiers if value.upper().startswith(prefix))
        if preferred:
            return preferred[0].upper()
    return sorted(value.upper() for value in identifiers)[0] if identifiers else "UNKNOWN"


def _fixed_versions(vulnerability: dict) -> list[str]:
    fixed: set[str] = set()
    for affected in vulnerability.get("affected", []) or []:
        if not isinstance(affected, dict):
            continue
        for version_range in affected.get("ranges", []) or []:
            if not isinstance(version_range, dict):
                continue
            for event in version_range.get("events", []) or []:
                if isinstance(event, dict) and isinstance(event.get("fixed"), str):
                    fixed.add(event["fixed"])
    return sorted(fixed)


def _relative_source(source_path: str, root: Path) -> str:
    try:
        source = Path(source_path)
        if not source.is_absolute():
            source = root / source
        return source.resolve().relative_to(root.resolve()).as_posix()
    except (OSError, ValueError):
        return Path(source_path).name


def _collect_findings(data: dict, root: Path) -> dict[tuple[str, str, str, str], dict]:
    findings: dict[tuple[str, str, str, str], dict] = {}
    for result in data.get("results", []) or []:
        if not isinstance(result, dict):
            continue
        source = result.get("source", {})
        source_file = _relative_source(str(source.get("path", "unknown")), root)
        for package_result in result.get("packages", []) or []:
            if not isinstance(package_result, dict):
                continue
            package = package_result.get("package", {})
            if not isinstance(package, dict):
                continue
            name = str(package.get("name", "unknown"))
            version = str(package.get("version", "unknown"))
            ecosystem = str(package.get("ecosystem", "unknown"))
            for vulnerability in package_result.get("vulnerabilities", []) or []:
                if not isinstance(vulnerability, dict):
                    continue
                vuln_id = _canonical_id(vulnerability)
                key = (source_file, ecosystem.casefold(), name.casefold(), vuln_id)
                findings[key] = {
                    "source": source_file,
                    "ecosystem": ecosystem,
                    "package": name,
                    "version": version,
                    "id": vuln_id,
                    "summary": str(vulnerability.get("summary") or "Advisory details unavailable."),
                    "severity": _severity(vulnerability),
                    "fixed": _fixed_versions(vulnerability),
                }
    return findings


def _scan(scanner: str, root: Path, output: Path, cache: Path, download_db: bool) -> dict:
    output.unlink(missing_ok=True)
    command = [scanner, "--offline"]
    if download_db:
        command.append("--download-offline-databases")
    command.extend(["--format", "json", "--output-file", str(output), "--recursive", str(root)])
    environment = os.environ.copy()
    environment["OSV_SCANNER_LOCAL_DB_CACHE_DIRECTORY"] = str(cache)
    completed = subprocess.run(command, capture_output=True, text=True, env=environment, check=False)
    if completed.returncode == 128:
        return {"results": []}
    if completed.returncode not in (0, 1):
        message = completed.stderr.strip() or completed.stdout.strip() or f"OSV-Scanner exited with code {completed.returncode}."
        raise RuntimeError(message)
    if not output.is_file():
        raise RuntimeError("OSV-Scanner did not create a JSON result file.")
    try:
        result = json.loads(output.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise RuntimeError("OSV-Scanner produced invalid JSON output.") from error
    if not isinstance(result, dict) or not isinstance(result.get("results"), list):
        raise RuntimeError("OSV-Scanner returned an unexpected result structure.")
    return result


def _markdown(value: str) -> str:
    cleaned = re.sub(r"[\x00-\x1f\x7f]", " ", value).replace("|", "\\|")
    cleaned = cleaned.replace("`", "'").replace("[", "\\[").replace("]", "\\]")
    return html.escape(cleaned, quote=True).strip()


def main() -> int:
    threshold_name = os.environ.get("DEPGUARD_FAIL_ON_SEVERITY", "HIGH").strip().upper()
    if threshold_name not in THRESHOLD_RANK:
        print("DepGuard CI: fail-on-severity must be none, low, medium, high or critical.", file=sys.stderr)
        return 2
    base_sha = os.environ.get("DEPGUARD_BASE_SHA", "").strip()
    if not re.fullmatch(r"[0-9a-fA-F]{40,64}", base_sha):
        print("DepGuard CI: the pull request base commit is unavailable.", file=sys.stderr)
        return 2

    workspace = Path(os.environ.get("GITHUB_WORKSPACE", os.getcwd())).resolve()
    runner_temp = Path(os.environ.get("RUNNER_TEMP", tempfile.gettempdir())).resolve()
    scanner = shutil.which("osv-scanner")
    if not scanner:
        print("DepGuard CI: OSV-Scanner is not installed on PATH.", file=sys.stderr)
        return 2

    try:
        with tempfile.TemporaryDirectory(prefix="depguard-pr-", dir=runner_temp) as temp_name:
            temp = Path(temp_name)
            base_root = temp / "base"
            base_root.mkdir()
            archive = subprocess.run(
                ["git", "archive", "--format=tar", base_sha],
                cwd=workspace,
                capture_output=True,
                check=False,
            )
            if archive.returncode != 0:
                raise RuntimeError("Could not read the pull request base commit.")
            with tarfile.open(fileobj=io.BytesIO(archive.stdout), mode="r:") as tar:
                # git archive is generated from the repository tree. Validate each
                # member anyway so a malicious path cannot escape the temp folder.
                for member in tar.getmembers():
                    target = (base_root / member.name).resolve()
                    if target != base_root and base_root not in target.parents:
                        raise RuntimeError("Base commit contains an unsafe archive path.")
                    if member.issym() or member.islnk():
                        raise RuntimeError("Base commit contains a link that cannot be scanned safely.")
                tar.extractall(base_root)

            cache = temp / "osv-db"
            # Warm the local cache for ecosystems used on either side before
            # producing results. This covers a PR that adds or removes an
            # ecosystem and ensures both trees are matched against one cache.
            _scan(scanner, workspace, temp / "head-cache-warmup.json", cache, download_db=True)
            _scan(scanner, base_root, temp / "base-cache-warmup.json", cache, download_db=True)
            base_json = temp / "base-results.json"
            head_json = temp / "head-results.json"
            base_data = _scan(scanner, base_root, base_json, cache, download_db=False)
            head_data = _scan(scanner, workspace, head_json, cache, download_db=False)

            base_findings = _collect_findings(base_data, base_root)
            head_findings = _collect_findings(head_data, workspace)
            introduced = [head_findings[key] for key in sorted(head_findings.keys() - base_findings.keys())]
            still_present = len(head_findings) - len(introduced)
            failing = [
                finding
                for finding in introduced
                if threshold_name != "NONE"
                and SEVERITY_RANK.get(finding["severity"], -1) >= THRESHOLD_RANK[threshold_name]
            ]

            summary_path = os.environ.get("GITHUB_STEP_SUMMARY")
            if summary_path:
                with open(summary_path, "a", encoding="utf-8") as summary:
                    summary.write("## DepGuard dependency scan\n\n")
                    summary.write(f"Compared the proposed pull request with `{base_sha[:12]}` using a local OSV vulnerability database. Dependency names and versions were not sent to OSV.\n\n")
                    summary.write(f"- New findings: **{len(introduced)}**\n- Existing findings still present: **{still_present}**\n- Fail threshold: **{threshold_name}**\n\n")
                    if introduced:
                        summary.write("| Severity | Package | Scanned version | Advisory | Fixed version(s) | File |\n|---|---|---:|---|---|---|\n")
                        for finding in introduced:
                            fixed = ", ".join(finding["fixed"]) if finding["fixed"] else "No fix listed"
                            summary.write(
                                f"| {_markdown(finding['severity'])} | {_markdown(finding['ecosystem'] + ':' + finding['package'])} | "
                                f"{_markdown(finding['version'])} | [{_markdown(finding['id'])}](https://osv.dev/vulnerability/{quote(finding['id'], safe='-._')}) | "
                                f"{_markdown(fixed)} | {_markdown(finding['source'])} |\n"
                            )
                    else:
                        summary.write("No new vulnerable dependencies were found.\n")
                    summary.write("\nThe check fails only when a new finding meets the selected threshold. Existing findings are reported but do not block this pull request.\n")

            print(f"DepGuard CI: {len(introduced)} new finding(s); {still_present} existing finding(s) remain.")
            if failing:
                print(f"DepGuard CI: {len(failing)} new finding(s) meet the {threshold_name} threshold.", file=sys.stderr)
                return 1
            return 0
    except (OSError, RuntimeError, subprocess.SubprocessError, tarfile.TarError) as error:
        print(f"DepGuard CI scan failed: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
