#!/usr/bin/env python3
"""
Olven Tech — Make.com Scenario Audit, Slack Link Repair & Publish Ops (Zero-Secret Logging)
NEVER logs tokens, substrings of tokens, Authorization headers, or connection/webhook secrets.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request

ZONES = [
    "eu1.make.com",
    "eu2.make.com",
    "us1.make.com",
    "us2.make.com",
    "ap1.make.com",
    "ap2.make.com",
    "eu1.make.celonis.com",
    "us1.make.celonis.com",
]
SENSITIVE_KEY_RE = re.compile(r"(token|secret|password|passwd|auth|apikey|api_key|cookie|credential|private)", re.I)
SLACK_WEBHOOK_RE = re.compile(r"https://hooks\.slack\.com/services/[A-Za-z0-9/_-]+")
MAKE_HOOK_RE = re.compile(r"https://hook\.[a-z0-9.-]+\.make\.com/[A-Za-z0-9_-]+")


def sanitize(obj):
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if SENSITIVE_KEY_RE.search(str(k)):
                out[k] = "<REDACTED>"
            elif str(k) == "headers" and isinstance(v, (list, dict)):
                out[k] = "<HEADERS_REDACTED>"
            else:
                out[k] = sanitize(v)
        return out
    if isinstance(obj, list):
        return [sanitize(x) for x in obj]
    if isinstance(obj, str):
        s = SLACK_WEBHOOK_RE.sub("https://hooks.slack.com/services/<REDACTED>", obj)
        s = MAKE_HOOK_RE.sub("https://hook.<zone>.make.com/<REDACTED>", s)
        if re.search(r"(Bearer |Token |sk_|ghp_|gho_|xox[bpas]-)", s):
            return "<REDACTED_SECRET_STRING>"
        return s
    return obj


def normalize_token(raw: str):
    """Strip accidental quotes, whitespace, or duplicate Token/Bearer prefixes without logging the token."""
    t = raw.strip()
    meta = {
        "len": len(t),
        "had_quotes": (len(t) >= 2 and t[0] == t[-1] and t[0] in ('"', "'")),
        "had_token_prefix": t.lower().startswith("token "),
        "had_bearer_prefix": t.lower().startswith("bearer "),
        "is_url": t.lower().startswith("http://") or t.lower().startswith("https://"),
        "has_newline": ("\n" in raw.strip("\r\n")),
        "has_space": (" " in t),
    }
    if meta["had_quotes"]:
        t = t[1:-1].strip()
    if t.lower().startswith("token "):
        t = t[6:].strip()
    elif t.lower().startswith("bearer "):
        t = t[7:].strip()
    meta["clean_len"] = len(t)
    meta["is_uuid"] = bool(re.fullmatch(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}", t))
    meta["is_hex"] = bool(re.fullmatch(r"[0-9a-fA-F]+", t))
    return t, meta


def make_req(zone: str, auth_header: str, path: str, method: str = "GET", body=None):
    url = f"https://{zone}/api/v2{path}"
    headers = {
        "Authorization": auth_header,
        "Accept": "application/json",
        "User-Agent": "OlvenSocialEngine/10.3",
    }
    data = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return resp.status, json.loads(raw) if raw.strip() else {}


def probe_mcp(zone: str, clean_token: str):
    """Test Make hosted MCP server (https://<zone>/mcp/v2) using JSON-RPC initialize + tools/list."""
    url = f"https://{zone}/mcp/v2"
    payload = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/list",
        "params": {},
    }
    for scheme in ("Bearer", "Token"):
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"{scheme} {clean_token}",
                "Content-Type": "application/json",
                "Accept": "application/json, text/event-stream",
                "User-Agent": "OlvenSocialEngine/10.3",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
                print(f"[MCP OK] {zone}/mcp/v2 ({scheme}) -> HTTP {resp.status} len={len(raw)}")
                print(sanitize(raw)[:2000])
                return True
        except urllib.error.HTTPError as e:
            body = ""
            try:
                body = e.read().decode("utf-8", errors="replace")[:160]
            except Exception:
                pass
            print(f"[mcp probe] {zone}/mcp/v2 ({scheme}) -> HTTP {e.code} {sanitize(body)}")
        except Exception as e:
            print(f"[mcp probe] {zone}/mcp/v2 ({scheme}) -> {type(e).__name__}: {e}")
    return False


def detect_zone_and_auth(raw_token: str):
    clean, meta = normalize_token(raw_token)
    print(f"[token shape] {json.dumps(meta)}")
    if meta["is_url"]:
        raise RuntimeError("MAKE_API_TOKEN appears to be a URL (webhook/MCP URL), not a Make REST API token.")

    core_zones = ["eu1.make.com", "eu2.make.com", "us1.make.com", "us2.make.com"]
    # 1. Probe Make REST API v2 across multiple scopes (Make returns 401 both for bad token AND missing scope!)
    probes = [
        "/users/me",
        "/organizations",
        "/scenarios/8619522",
        "/scenarios/8619522/blueprint",
        "/scenarios/8619522/logs?pg[limit]=1",
        "/hooks",
        "/connections",
    ]
    auth_val = f"Token {clean}"
    for z in core_zones:
        for p in probes:
            try:
                st, data = make_req(z, auth_val, p)
                if st == 200 and data:
                    print(f"[AUTH OK] zone={z} scheme=Token probe={p}")
                    return z, auth_val, p, data
            except urllib.error.HTTPError as e:
                body = ""
                try:
                    body = e.read().decode("utf-8", errors="replace")[:160]
                except Exception:
                    pass
                print(f"[rest probe] {z}{p} -> HTTP {e.code} {sanitize(body)}")
                if e.code == 400 and "teamId" in body:
                    print(f"[AUTH CONFIRMED via 400] zone={z} probe={p}")
                    return z, auth_val, p, {}
            except Exception as e:
                print(f"[rest probe] {z}{p} -> {type(e).__name__}")

    # 2. Probe Make MCP v2 endpoints (works on Free & Paid plans with mcp:use / MCP key)
    for z in core_zones:
        if probe_mcp(z, clean):
            return z, f"Bearer {clean}", "/mcp/v2", {}

    raise RuntimeError("MAKE_API_TOKEN rejected across all Make REST v2 endpoints and MCP v2 zones.")


def dump_flow(flow, depth=0):
    for mod in flow or []:
        mid = mod.get("id")
        mtype = mod.get("module")
        name = (mod.get("metadata") or {}).get("designer", {}).get("name", "")
        filt = mod.get("filter")
        print(f"{'  '*depth}- [{mid}] {mtype} | name={name!r}")
        if filt:
            print(f"{'  '*depth}    filter: {json.dumps(sanitize(filt), ensure_ascii=False)}")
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


def cmd_audit(raw_token: str):
    zone, auth_val, probe_path, probe_data = detect_zone_and_auth(raw_token)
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
        _, orgs_data = make_req(zone, auth_val, "/organizations")
        for org in orgs_data.get("organizations") or []:
            oid = org.get("id")
            print(f"Org: {oid} ({org.get('name')})")
            try:
                _, t_data = make_req(zone, auth_val, f"/teams?organizationId={oid}")
                for t in t_data.get("teams") or []:
                    tid = t.get("id")
                    team_ids.add(tid)
                    print(f"  Team: {tid} ({t.get('name')})")
            except Exception as e:
                print(f"  Teams err: {e}")
    except Exception as e:
        print(f"[orgs err] {e}")

    for tid in sorted(team_ids):
        try:
            _, s_data = make_req(zone, auth_val, f"/scenarios?teamId={tid}&pg[limit]=50")
            for s in s_data.get("scenarios") or []:
                if s.get("id") not in seen:
                    seen.add(s.get("id"))
                    scenarios.append(s)
        except Exception as e:
            print(f"  Scenarios err (team {tid}): {e}")

    print(f"\n=== FOUND {len(scenarios)} SCENARIOS ON {zone} ===")
    for s in scenarios:
        sid = s.get("id")
        print(f"\n##################################################")
        print(f"SCENARIO {sid}: {s.get('name')} | active={s.get('isEnabled') or s.get('isActive')} | scheduling={json.dumps(s.get('scheduling'))}")
        try:
            _, bp_resp = make_req(zone, auth_val, f"/scenarios/{sid}/blueprint")
            bp = (bp_resp.get("response") or {}).get("blueprint") or bp_resp.get("blueprint") or bp_resp
            dump_flow(bp.get("flow") or [])
        except Exception as e:
            print(f"  [blueprint err] {e}")
        try:
            _, logs_resp = make_req(zone, auth_val, f"/scenarios/{sid}/logs?pg[limit]=5")
            logs = logs_resp.get("scenarioLogs") or logs_resp.get("logs") or []
            print(f"  --- Last {len(logs)} executions ---")
            for lg in logs[:5]:
                print(f"    exec={lg.get('id')} status={lg.get('status')} ts={lg.get('timestamp')} dur={lg.get('duration')} ops={lg.get('operations')} detail={sanitize(lg.get('detail'))}")
        except Exception as e:
            print(f"  [logs err] {e}")


def main():
    token = os.environ.get("MAKE_API_TOKEN", "")
    if not token.strip():
        raise RuntimeError("MAKE_API_TOKEN is empty in GitHub Secrets.")
    action = sys.argv[1] if len(sys.argv) > 1 else "audit"
    if action == "audit":
        cmd_audit(token)
    elif action == "run":
        zone, auth_val, _, _ = detect_zone_and_auth(token)
        sid = sys.argv[2].strip()
        st, data = make_req(zone, auth_val, f"/scenarios/{sid}/run", method="POST", body={"responsive": False})
        print(f"Triggered scenario {sid} on {zone}: HTTP {st} -> {json.dumps(sanitize(data))}")
    else:
        raise RuntimeError(f"Unknown action: {action}")


if __name__ == "__main__":
    main()
