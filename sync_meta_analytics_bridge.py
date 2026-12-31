#!/usr/bin/env python3
"""
Olven Tech — Live Meta (Facebook + Instagram) Analytics Bridge via Make.com

Reuses the ALREADY-authenticated Facebook Pages and Instagram Business OAuth
connections (__IMTCONN__) inside Make.com so the analytics dashboard gets
100% live Facebook + Instagram views, reach, likes, comments, and followers
WITHOUT requiring developers.facebook.com or manual Meta Page Access Tokens.
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request


MAKE_API_BASE = os.environ.get("MAKE_API_BASE", "https://eu1.make.com/api/v2").rstrip("/")
SOURCE_SCENARIO_ID = int(os.environ.get("MAKE_SCENARIO_ID", "9210798"))


def make_req(token: str, method: str, path: str, body: dict | None = None) -> tuple[int, dict | str]:
    url = f"{MAKE_API_BASE}{path}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {
        "Authorization": f"Token {token}",
        "Accept": "application/json",
    }
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            raw = resp.read().decode("utf-8", errors="ignore")
            try:
                return resp.status, json.loads(raw)
            except Exception:
                return resp.status, raw
    except urllib.error.HTTPError as he:
        raw = he.read().decode("utf-8", errors="ignore")
        try:
            return he.code, json.loads(raw)
        except Exception:
            return he.code, raw


def walk_modules(flow: list[dict]) -> list[dict]:
    out = []
    for m in flow or []:
        out.append(m)
        if m.get("module") == "builtin:BasicRouter":
            for r in m.get("routes") or []:
                out.extend(walk_modules(r.get("flow") or []))
    return out


def inspect_make(token: str):
    team_id = None
    org_id = None
    scenarios = []
    code_o, orgs = make_req(token, "GET", "/organizations")
    if code_o == 200 and isinstance(orgs, dict):
        for org in orgs.get("organizations") or []:
            org_id = org.get("id")
            code_t, teams = make_req(token, "GET", f"/teams?organizationId={org_id}")
            if code_t == 200 and isinstance(teams, dict):
                for team in teams.get("teams") or []:
                    team_id = team.get("id")
                    code_s, scs = make_req(token, "GET", f"/scenarios?teamId={team_id}")
                    if code_s == 200 and isinstance(scs, dict):
                        scenarios.extend(scs.get("scenarios") or [])
    print(f"[MAKE ORG/TEAM] orgId={org_id} teamId={team_id} total_scenarios={len(scenarios)}", flush=True)
    active_cnt = 0
    for s in scenarios:
        if s.get("islinked"):
            active_cnt += 1
        print(
            f"  - id={s.get('id')} active={s.get('islinked')} paused={s.get('isPaused')} "
            f"teamId={s.get('teamId')} name={s.get('name')}",
            flush=True,
        )
    print(f"[ACTIVE SCENARIOS] {active_cnt}", flush=True)

    # Also list connections on the team (safe metadata only: id, name, accountName, accountType)
    if team_id:
        code_c, conns = make_req(token, "GET", f"/connections?teamId={team_id}")
        if code_c == 200 and isinstance(conns, dict):
            print("[MAKE CONNECTIONS]", flush=True)
            for c in conns.get("connections") or []:
                print(
                    f"  - connId={c.get('id')} accountName={c.get('accountName')} "
                    f"accountType={c.get('accountType')} name={c.get('name')} scoped={c.get('scoped')}",
                    flush=True,
                )

    # Inspect source scenario blueprint for exact Meta module configs
    code_b, bp_wrap = make_req(token, "GET", f"/scenarios/{SOURCE_SCENARIO_ID}/blueprint")
    if code_b == 200 and isinstance(bp_wrap, dict):
        bp = bp_wrap.get("response", {}).get("blueprint") or bp_wrap.get("blueprint") or bp_wrap
        mods = walk_modules(bp.get("flow") or [])
        print(f"[SCENARIO {SOURCE_SCENARIO_ID} META MODULES]", flush=True)
        for m in mods:
            mod_name = str(m.get("module") or "")
            if any(k in mod_name for k in ("facebook", "instagram", "gateway")):
                params = m.get("parameters") or {}
                mapper = m.get("mapper") or {}
                safe_params = {k: v for k, v in params.items() if k in ("__IMTCONN__", "__IMTHOOK__", "page", "account", "userId")}
                safe_mapper = {k: v for k, v in mapper.items() if k in ("page", "account", "pageId", "userId", "igUserId")}
                print(
                    f"  - id={m.get('id')} module={mod_name} ver={m.get('version')} "
                    f"params={safe_params} mapper={safe_mapper}",
                    flush=True,
                )
    else:
        print(f"[WARN] Could not inspect scenario {SOURCE_SCENARIO_ID}: HTTP {code_b}", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["inspect"], default="inspect")
    args = parser.parse_args()

    token = os.environ.get("MAKE_API_TOKEN", "").strip()
    if not token:
        print("[ERROR] MAKE_API_TOKEN missing.", flush=True)
        sys.exit(1)

    if args.mode == "inspect":
        inspect_make(token)


if __name__ == "__main__":
    main()
