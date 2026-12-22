#!/usr/bin/env python3
"""
Olven Tech — Safe Live Make.com Scenario Inspector & Instagram-Toggle Upgrader

Reads the LIVE Make.com scenario directly via MAKE_API_TOKEN (eu1.make.com/api/v2),
preserving EVERY live connection (__IMTCONN__ for YouTube, Facebook, Instagram, Slack)
and Webhook hook ID untouched, and upgrades Router [2] from 2 routes to 4 routes:
  1. Video Wave (Instagram ON)      -> FB UploadVideo -> IG Reel -> Sleep -> IG GetUserMedia -> Slack
  2. Video Wave (Instagram PAUSED)  -> FB UploadVideo -> Slack (saves 3 ops/wave!)
  3. Image Wave (Instagram ON)      -> IG Photo -> FB Photo -> Sleep -> IG GetUserMedia -> Slack
  4. Image Wave (Instagram PAUSED)  -> FB Photo -> Slack (saves 3 ops/wave!)

Toggle Instagram ON/OFF anytime solely from config/platform_toggles.json in GitHub
(zero Make.com edits needed afterward!).
"""
import argparse
import copy
import json
import os
import sys
import urllib.error
import urllib.request


MAKE_API_BASE = os.environ.get("MAKE_API_BASE", "https://eu1.make.com/api/v2").rstrip("/")
DEFAULT_SCENARIO_ID = int(os.environ.get("MAKE_SCENARIO_ID", "9210798"))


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


def discover_target_scenario(token: str, preferred_id: int) -> tuple[int, dict]:
    """Finds the active 7-Platform Webhook Publisher scenario (prefers preferred_id if it has youtube + router)."""
    # First list organizations & teams to inspect all scenarios cleanly
    scenarios_found: list[dict] = []
    code_o, orgs = make_req(token, "GET", "/organizations")
    if code_o == 200 and isinstance(orgs, dict):
        for org in orgs.get("organizations") or []:
            oid = org.get("id")
            code_t, teams = make_req(token, "GET", f"/teams?organizationId={oid}")
            if code_t == 200 and isinstance(teams, dict):
                for team in teams.get("teams") or []:
                    tid = team.get("id")
                    code_s, scs = make_req(token, "GET", f"/scenarios?teamId={tid}")
                    if code_s == 200 and isinstance(scs, dict):
                        scenarios_found.extend(scs.get("scenarios") or [])
    else:
        print(f"  [INFO] /organizations returned HTTP {code_o}; trying direct scenario lookup for {preferred_id}", flush=True)

    if scenarios_found:
        print(f"[SCENARIOS FOUND] ({len(scenarios_found)} total):", flush=True)
        for s in scenarios_found:
            print(
                f"  - id={s.get('id')} | active={s.get('islinked')} | paused={s.get('isPaused')} | name={s.get('name')}",
                flush=True,
            )

    # Check candidates: active webhook+youtube scenario first, then preferred_id
    candidate_ids: list[int] = []
    for s in scenarios_found:
        sid = int(s["id"])
        name = str(s.get("name") or "").lower()
        if s.get("islinked") and ("7-platform" in name or "webhook publisher" in name or "youtube" in name):
            candidate_ids.append(sid)
    if preferred_id not in candidate_ids:
        candidate_ids.append(preferred_id)
    for s in scenarios_found:
        sid = int(s["id"])
        if sid not in candidate_ids and s.get("islinked"):
            candidate_ids.append(sid)

    for sid in candidate_ids:
        code_b, bp_wrap = make_req(token, "GET", f"/scenarios/{sid}/blueprint")
        if code_b != 200 or not isinstance(bp_wrap, dict):
            print(f"  [CHECK] Scenario {sid} blueprint HTTP {code_b}: {str(bp_wrap)[:180]}", flush=True)
            continue
        bp = bp_wrap.get("response", {}).get("blueprint") or bp_wrap.get("blueprint") or bp_wrap
        flow = bp.get("flow") or []
        mods = [m.get("module") for m in flow]
        has_hook = "gateway:CustomWebHook" in mods
        has_router = "builtin:BasicRouter" in mods
        print(f"  [CHECK] Scenario {sid}: top_modules={mods}", flush=True)
        if has_hook and has_router:
            return sid, bp

    raise RuntimeError("Could not locate active Make.com Webhook+Router scenario via MAKE_API_TOKEN.")


def _find_mod(flow: list[dict], module_name: str) -> dict | None:
    for m in flow:
        if m.get("module") == module_name:
            return m
    return None


def _rebind_onerror(mod: dict, new_err_id: int):
    if mod.get("onerror"):
        for idx, err in enumerate(mod["onerror"]):
            err["id"] = new_err_id + idx
            if "metadata" in err and "designer" in err["metadata"]:
                err["metadata"]["designer"]["x"] = mod.get("metadata", {}).get("designer", {}).get("x", 1200)
                err["metadata"]["designer"]["y"] = mod.get("metadata", {}).get("designer", {}).get("y", 100) + 140


def _collect_ids(flow: list[dict]) -> set[int]:
    ids: set[int] = set()
    for m in flow:
        if "id" in m:
            ids.add(int(m["id"]))
        for err in m.get("onerror") or []:
            if "id" in err:
                ids.add(int(err["id"]))
        if m.get("module") == "builtin:BasicRouter":
            for r in m.get("routes") or []:
                ids |= _collect_ids(r.get("flow") or [])
    return ids


def upgrade_blueprint_with_ig_toggle(bp: dict) -> tuple[dict, bool]:
    """
    Upgrades the live 2-route Make.com blueprint into a 4-route Instagram-toggle-aware blueprint,
    cloning live FB and Slack modules so ALL live connections (__IMTCONN__) are 100% preserved.
    Returns (new_blueprint, changed).
    """
    new_bp = copy.deepcopy(bp)
    flow = new_bp.get("flow") or []

    # 1. Ensure Webhook [1] interface exposes publish_instagram, publish_linkedin, slack_footer
    wh = _find_mod(flow, "gateway:CustomWebHook")
    if wh:
        iface = wh.setdefault("metadata", {}).setdefault("interface", [])
        existing_names = {item.get("name") for item in iface if isinstance(item, dict)}
        for extra_field in ("publish_instagram", "publish_linkedin", "publish_facebook", "publish_youtube", "slack_footer"):
            if extra_field not in existing_names:
                iface.append({"name": extra_field, "type": "text"})

    router = _find_mod(flow, "builtin:BasicRouter")
    if not router:
        raise RuntimeError("Blueprint has no builtin:BasicRouter")

    routes = router.get("routes") or []
    # Check if already upgraded to 4 routes with publish_instagram filter
    if len(routes) == 4 and "publish_instagram" in json.dumps(routes):
        print("[SKIP] Make.com blueprint is already upgraded with 4-route Instagram toggle.", flush=True)
        return new_bp, False

    if len(routes) != 2:
        raise RuntimeError(f"Expected 2 routes in Router before upgrade, found {len(routes)}")

    # Identify Video route (has facebook-pages:UploadVideo) and Image route (has facebook-pages:CreatePostWithPhotos)
    video_route = None
    image_route = None
    for r in routes:
        rflow = r.get("flow") or []
        if _find_mod(rflow, "facebook-pages:UploadVideo"):
            video_route = r
        elif _find_mod(rflow, "facebook-pages:CreatePostWithPhotos"):
            image_route = r

    if not video_route or not image_route:
        raise RuntimeError("Could not identify both Video and Image routes in existing Make.com Router.")

    used_ids = _collect_ids(flow)

    def alloc_id(preferred: int) -> int:
        cand = preferred
        while cand in used_ids:
            cand += 1
        used_ids.add(cand)
        return cand

    yt_mod = _find_mod(flow, "youtube:uploadVideo")
    yt_id = int(yt_mod["id"]) if yt_mod and "id" in yt_mod else 4
    yt_line = (
        f'{{{{if(ifempty({yt_id}.id; {yt_id}.videoId); replace("https://www.youtube.com/shorts/__ID__"; "__ID__"; '
        f'trim(toString(ifempty({yt_id}.id; {yt_id}.videoId)))); emptystring)}}}}'
    )

    ig_on_cond = {"a": '{{ifempty(1.publish_instagram; "true")}}', "b": "false", "o": "text:notequal:ci"}
    ig_off_cond = {"a": '{{ifempty(1.publish_instagram; "true")}}', "b": "false", "o": "text:equal:ci"}
    is_video_cond = {"a": "{{1.media_type}}", "b": "video", "o": "text:equal:ci"}
    is_image_cond = {"a": "{{1.media_type}}", "b": "video", "o": "text:notequal:ci"}

    # --- Update Route 1: Video Wave (Instagram ON) ---
    v_flow = video_route["flow"]
    v_fb = _find_mod(v_flow, "facebook-pages:UploadVideo")
    v_slack = _find_mod(v_flow, "slack:CreateMessage")
    v_flow[0]["filter"] = {
        "name": "Video Wave (Instagram ON)",
        "conditions": [[is_video_cond, ig_on_cond]],
    }
    if v_slack and "mapper" in v_slack and "text" in v_slack["mapper"]:
        v_slack["mapper"]["text"] = v_slack["mapper"]["text"].replace(
            "Like, repost. (Published across all 7 platforms)",
            '{{ifempty(1.slack_footer; "Like, repost. (Published across all 7 platforms)")}}',
        )

    # --- Build Route 2: Video Wave (Instagram PAUSED) -> FB UploadVideo + Slack (saves 3 ops!) ---
    v_fb_paused = copy.deepcopy(v_fb)
    v_fb_paused_id = alloc_id(30)
    v_fb_paused["id"] = v_fb_paused_id
    v_fb_paused.setdefault("metadata", {}).setdefault("designer", {}).update({"x": 1200, "y": 110})
    _rebind_onerror(v_fb_paused, alloc_id(130))
    v_fb_paused["filter"] = {
        "name": "Video Wave (Instagram PAUSED)",
        "conditions": [[is_video_cond, ig_off_cond]],
    }

    v_slack_paused = copy.deepcopy(v_slack)
    v_slack_paused["id"] = alloc_id(34)
    v_slack_paused.setdefault("metadata", {}).setdefault("designer", {}).update({"x": 1500, "y": 110})
    _rebind_onerror(v_slack_paused, alloc_id(134))
    v_slack_paused["mapper"]["text"] = (
        f'{{{{if({v_fb_paused_id}.id; replace("https://www.facebook.com/1464101316780171/videos/__ID__"; "__ID__"; '
        f'trim(toString({v_fb_paused_id}.id))); "https://www.facebook.com/1464101316780171/videos/")}}}}\n'
        '{{ifempty(1.linkedin_url; "LinkedIn: Paused (manual posting)")}}\n'
        'Instagram: Paused (manual posting)\n'
        '{{ifempty(1.threads_url; "https://www.threads.com/@olven_tech")}}\n'
        '{{ifempty(1.x_url; "https://x.com/olventech")}}\n'
        f'{yt_line}\n\n'
        '{{ifempty(1.slack_footer; "Like, repost. (Instagram paused for manual posting)")}}'
    )
    video_paused_route = {"flow": [v_fb_paused, v_slack_paused]}

    # --- Update Route 3: Image Wave (Instagram ON) ---
    i_flow = image_route["flow"]
    i_fb = _find_mod(i_flow, "facebook-pages:CreatePostWithPhotos")
    i_slack = _find_mod(i_flow, "slack:CreateMessage")
    i_flow[0]["filter"] = {
        "name": "Image Wave (Instagram ON)",
        "conditions": [[is_image_cond, ig_on_cond]],
    }
    if i_slack and "mapper" in i_slack and "text" in i_slack["mapper"]:
        i_slack["mapper"]["text"] = i_slack["mapper"]["text"].replace(
            "Like, repost. (Published across all 7 platforms)",
            '{{ifempty(1.slack_footer; "Like, repost. (Published across all 7 platforms)")}}',
        )

    # --- Build Route 4: Image Wave (Instagram PAUSED) -> FB Photo + Slack (saves 3 ops!) ---
    i_fb_paused = copy.deepcopy(i_fb)
    i_fb_paused_id = alloc_id(41)
    i_fb_paused["id"] = i_fb_paused_id
    i_fb_paused.setdefault("metadata", {}).setdefault("designer", {}).update({"x": 1200, "y": 540})
    _rebind_onerror(i_fb_paused, alloc_id(141))
    i_fb_paused["filter"] = {
        "name": "Image Wave (Instagram PAUSED)",
        "conditions": [[is_image_cond, ig_off_cond]],
    }

    i_slack_paused = copy.deepcopy(i_slack)
    i_slack_paused["id"] = alloc_id(44)
    i_slack_paused.setdefault("metadata", {}).setdefault("designer", {}).update({"x": 1500, "y": 540})
    _rebind_onerror(i_slack_paused, alloc_id(144))
    i_slack_paused["mapper"]["text"] = (
        f'https://www.facebook.com/{{{{if({i_fb_paused_id}.post_id; trim(toString(ifempty({i_fb_paused_id}.post_id; emptystring))); '
        f'if({i_fb_paused_id}.id; if(contains(toString(ifempty({i_fb_paused_id}.id; emptystring)); "_"); '
        f'trim(toString(ifempty({i_fb_paused_id}.id; emptystring))); replace("photo/?fbid=__ID__"; "__ID__"; '
        f'trim(toString(ifempty({i_fb_paused_id}.id; emptystring))))); "1464101316780171"))}}}}\n'
        '{{ifempty(1.linkedin_url; "LinkedIn: Paused (manual posting)")}}\n'
        'Instagram: Paused (manual posting)\n'
        '{{ifempty(1.threads_url; "https://www.threads.com/@olven_tech")}}\n'
        '{{ifempty(1.x_url; "https://x.com/olventech")}}\n'
        f'{yt_line}\n\n'
        '{{ifempty(1.slack_footer; "Like, repost. (Instagram paused for manual posting)")}}'
    )
    image_paused_route = {"flow": [i_fb_paused, i_slack_paused]}

    router["routes"] = [video_route, video_paused_route, image_route, image_paused_route]
    router.setdefault("metadata", {}).setdefault("designer", {})["name"] = "Route Video/Image x Instagram Toggle"

    return new_bp, True


def main():
    parser = argparse.ArgumentParser(description="Inspect or upgrade live Make.com 7-platform scenario with Instagram toggle")
    parser.add_argument("--mode", choices=["inspect", "apply", "local-test"], default="inspect")
    parser.add_argument("--local-in", default="", help="Local blueprint JSON path for --mode local-test")
    parser.add_argument("--local-out", default="", help="Output path for --mode local-test")
    parser.add_argument("--scenario-id", type=int, default=DEFAULT_SCENARIO_ID)
    args = parser.parse_args()

    if args.mode == "local-test":
        bp = json.loads(open(args.local_in, encoding="utf-8").read())
        upgraded, changed = upgrade_blueprint_with_ig_toggle(bp)
        router = _find_mod(upgraded["flow"], "builtin:BasicRouter")
        print(f"[LOCAL-TEST] changed={changed} | routes={len(router['routes'])}", flush=True)
        for idx, r in enumerate(router["routes"], 1):
            mods = [(m["id"], m["module"], (m.get("filter") or {}).get("name")) for m in r["flow"]]
            print(f"  Route {idx}: {mods}", flush=True)
        if args.local_out:
            open(args.local_out, "w", encoding="utf-8").write(json.dumps(upgraded, indent=2) + "\n")
            print(f"[LOCAL-TEST] Wrote {args.local_out}", flush=True)
        # Verify idempotency on second pass
        _, changed2 = upgrade_blueprint_with_ig_toggle(upgraded)
        assert not changed2, "Second pass should be idempotent!"
        print("[LOCAL-TEST PASS] Idempotency verified.", flush=True)
        return

    token = os.environ.get("MAKE_API_TOKEN", "").strip()
    if not token:
        print("[ERROR] MAKE_API_TOKEN is not set in environment.", flush=True)
        sys.exit(1)

    sid, live_bp = discover_target_scenario(token, args.scenario_id)
    router = _find_mod(live_bp.get("flow") or [], "builtin:BasicRouter")
    print(f"[LIVE SCENARIO] id={sid} | name={live_bp.get('name')} | current_routes={len(router.get('routes') or [])}", flush=True)
    for idx, r in enumerate(router.get("routes") or [], 1):
        mods = [(m.get("id"), m.get("module"), (m.get("filter") or {}).get("name")) for m in r.get("flow") or []]
        print(f"  Route {idx}: {mods}", flush=True)

    # Confirm YouTube connection exists on live blueprint (never print credentials, just presence bool)
    yt = _find_mod(live_bp.get("flow") or [], "youtube:uploadVideo")
    print(f"  YouTube module present={bool(yt)} | has_conn={bool((yt or {}).get('parameters', {}).get('__IMTCONN__'))}", flush=True)

    if args.mode == "inspect":
        return

    upgraded_bp, changed = upgrade_blueprint_with_ig_toggle(live_bp)
    if not changed:
        return

    # Verify YouTube connection ID was preserved identically
    yt_after = _find_mod(upgraded_bp.get("flow") or [], "youtube:uploadVideo")
    assert (yt or {}).get("parameters") == (yt_after or {}).get("parameters"), "YouTube module parameters changed!"

    # Patch live scenario on Make.com (confirm=true auto-confirms route additions cleanly)
    code_p, resp_p = make_req(
        token,
        "PATCH",
        f"/scenarios/{sid}?confirmed=true",
        {"blueprint": json.dumps(upgraded_bp)},
    )
    if code_p >= 400:
        print(f"[MAKE PATCH FAILED] HTTP {code_p}: {str(resp_p)[:400]}", flush=True)
        sys.exit(2)

    print(f"[MAKE PATCH OK] Scenario {sid} upgraded cleanly (HTTP {code_p})!", flush=True)

    # Re-fetch and verify live blueprint has 4 routes and preserved YouTube connection
    code_v, ver_wrap = make_req(token, "GET", f"/scenarios/{sid}/blueprint")
    if code_v == 200 and isinstance(ver_wrap, dict):
        ver_bp = ver_wrap.get("response", {}).get("blueprint") or ver_wrap.get("blueprint") or ver_wrap
        ver_router = _find_mod(ver_bp.get("flow") or [], "builtin:BasicRouter")
        ver_yt = _find_mod(ver_bp.get("flow") or [], "youtube:uploadVideo")
        print(
            f"[VERIFIED LIVE] routes={len((ver_router or {}).get('routes') or [])} | "
            f"youtube_conn_preserved={((yt or {}).get('parameters') == (ver_yt or {}).get('parameters'))}",
            flush=True,
        )
        for idx, r in enumerate((ver_router or {}).get("routes") or [], 1):
            mods = [(m.get("id"), m.get("module"), (m.get("filter") or {}).get("name")) for m in r.get("flow") or []]
            print(f"  Live Route {idx}: {mods}", flush=True)


if __name__ == "__main__":
    main()
