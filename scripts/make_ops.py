#!/usr/bin/env python3
"""
Olven Tech — Make.com Scenario Audit & Operations Utility (Sanitized, Zero-Secret Logging)

Reads MAKE_API_TOKEN from environment (GitHub Actions Secret) and interacts with Make.com API v2.
NEVER logs tokens, authorization headers, connection IDs/secrets, or webhook secrets.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

ZONES = ["eu1.make.com", "eu2.make.com", "us1.make.com", "us2.make.com"]
SENSITIVE_KEY_RE = re.compile(r"(token|secret|password|passwd|auth|apikey|api_key|cookie|credential|private)", re.I)
SLACK_WEBHOOK_RE = re.compile(r"https://hooks\.slack\.com/services/[A-Za-z0-9/_-]+")


def sanitize(obj, key_hint=""):
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if SENSITIVE_KEY_RE.search(str(k)):
                out[k] = "<REDACTED>"
            elif str(k) == "headers" and isinstance(v, (list, dict)):
                out[k] = "<HEADERS_REDACTED>"
            else:
                out[k] = sanitize(v, str(k))
        return out
    if isinstance(obj, list):
        return [sanitize(x, key_hint) for x in obj]
    if isinstance(obj, str):
        s = SLACK_WEBHOOK_RE.sub("https://hooks.slack.com/services/<REDACTED>", obj)
        if re.search(r"(Bearer |Token |sk_|ghp_|gho_|xox[bpas]-)", s):
            return "<REDACTED_SECRET_STRING>"
        return s
    return obj


def make_req(zone: str, token: str, path: str, method: str = "GET", body=None):
    url = f"https://{zone}/api/v2{path}"
    headers = {
        "Authorization": f"Token {token}",
        "Accept": "application/json",
    }
    data = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=25) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, json.loads(raw) if raw.strip() else {}


def detect_zone(token: str):
    probes = ["/scenarios/8619522", "/organizations", "/users/me"]
    for z in ZONES:
        for p in probes:
            try:
                st, data = make_req(z, token, p)
                if st == 200 and data:
                    print(f"[zone ok] {z}{p} -> HTTP 200")
                    return z, p, data
            except urllib.error.HTTPError as e:
                body = ""
                try:
                    body = e.read().decode("utf-8", errors="replace")[:180]
                except Exception:
                    pass
                print(f"[zone probe] {z}{p} -> HTTP {e.code} {sanitize(body)}")
            except Exception as e:
                print(f"[zone probe] {z}{p} -> {type(e).__name__}: {e}")
    raise RuntimeError("Could not authenticate MAKE_API_TOKEN on any Make.com zone (eu1/eu2/us1/us2).")


def dump_flow(flow, depth=0):
    for mod in flow or []:
        mid = mod.get("id")
        mtype = mod.get("module")
        name = (mod.get("metadata") or {}).get("designer", {}).get("name", "")
        filt = mod.get("filter")
        print(f"{'  '*depth}- [{mid}] {mtype} | name={name!r}")
        if filt:
            print(f"{'  '*depth}    filter: {json.dumps(sanitize(filt))}")
        mapper = mod.get("mapper")
        if mapper:
            print(f"{'  '*depth}    mapper: {json.dumps(sanitize(mapper), ensure_ascii=False)}")
        params = mod.get("parameters")
        if params:
            safe_p = {k: v for k, v in params.items() if not str(k).startswith("__IMTCONN__")}
            if safe_p:
                print(f"{'  '*depth}    params: {json.dumps(sanitize(safe_p), ensure_ascii=False)}")
        for r_idx, route in enumerate(mod.get("routes") or []):
            print(f"{'  '*depth}  >> Route {r_idx + 1}:")
            dump_flow(route.get("flow") or [], depth + 2)


def cmd_audit(token: str):
    zone, probe_path, probe_data = detect_zone(token)
    print(f"=== MAKE ZONE: {zone} (via {probe_path}) ===")

    team_ids = set()
    scenarios = []
    seen = set()

    if probe_path == "/scenarios/8619522":
        sc = probe_data.get("scenario") or probe_data
        if sc.get("id"):
            seen.add(sc["id"])
            scenarios.append(sc)
        if sc.get("teamId"):
            team_ids.add(sc["teamId"])

    try:
        _, orgs_data = make_req(zone, token, "/organizations")
        for org in orgs_data.get("organizations") or []:
            oid = org.get("id")
            print(f"Org: {oid} ({org.get('name')})")
            try:
                _, t_data = make_req(zone, token, f"/teams?organizationId={oid}")
                for t in t_data.get("teams") or []:
                    tid = t.get("id")
                    team_ids.add(tid)
                    print(f"  Team: {tid} ({t.get('name')})")
            except Exception as e:
                print(f"  Teams fetch err: {e}")
    except Exception as e:
        print(f"[orgs skipped] {e}")

    for tid in sorted(team_ids):
        try:
            _, s_data = make_req(zone, token, f"/scenarios?teamId={tid}&pg[limit]=50")
            for s in s_data.get("scenarios") or []:
                if s.get("id") not in seen:
                    seen.add(s.get("id"))
                    scenarios.append(s)
        except Exception as e:
            print(f"  Scenarios fetch err (team {tid}): {e}")

    print(f"\n=== FOUND {len(scenarios)} SCENARIOS ===")
    for s in scenarios:
        sid = s.get("id")
        print(f"\n##################################################")
        print(f"SCENARIO {sid}: {s.get('name')} | active={s.get('isEnabled') or s.get('isActive')} | scheduling={json.dumps(s.get('scheduling'))}")
        try:
            _, bp_resp = make_req(zone, token, f"/scenarios/{sid}/blueprint")
            bp = (bp_resp.get("response") or {}).get("blueprint") or bp_resp.get("blueprint") or bp_resp
            dump_flow(bp.get("flow") or [])
        except Exception as e:
            print(f"  [blueprint err] {e}")

        try:
            _, logs_resp = make_req(zone, token, f"/scenarios/{sid}/logs?pg[limit]=5")
            logs = logs_resp.get("scenarioLogs") or logs_resp.get("logs") or []
            print(f"  --- Last {len(logs)} executions ---")
            for lg in logs[:5]:
                print(f"    exec={lg.get('id')} status={lg.get('status')} ts={lg.get('timestamp')} dur={lg.get('duration')} ops={lg.get('operations')} detail={sanitize(lg.get('detail'))}")
        except Exception as e:
            print(f"  [logs err] {e}")


def cmd_run_scenario(token: str, scenario_id: str):
    zone, _, _ = detect_zone(token)
    st, data = make_req(zone, token, f"/scenarios/{scenario_id}/run", method="POST", body={"responsive": False})
    print(f"Triggered scenario {scenario_id} on {zone}: HTTP {st} -> {json.dumps(sanitize(data))}")


def main():
    token = os.environ.get("MAKE_API_TOKEN", "").strip()
    if not token:
        raise RuntimeError("MAKE_API_TOKEN not set in environment.")
    action = sys.argv[1] if len(sys.argv) > 1 else "audit"
    if action == "audit":
        cmd_audit(token)
    elif action == "run":
        if len(sys.argv) < 3:
            raise RuntimeError("Usage: make_ops.py run <scenario_id>")
        cmd_run_scenario(token, sys.argv[2].strip())
    else:
        raise RuntimeError(f"Unknown action: {action}")


if __name__ == "__main__":
    main()
