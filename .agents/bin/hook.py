"""Agent hook adapter for Claude Code, Codex and Antigravity. Best-effort reminders and guards.

Git hooks and CI run verification independently; a command filter cannot cover every shell spelling.
Usage: python3 .agents/bin/hook.py start|before|stop < event.json
"""
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from agentlib import load  # noqa: E402

event = json.load(sys.stdin)
phase = sys.argv[1]
agy = "hookEventName" in event
cfg = load(required=False) or {}
slug = cfg.get("slug", "project")


def deny(reason):
    if agy:
        print(json.dumps({"decision": "deny", "reason": reason}))
    else:
        print(reason, file=sys.stderr)
        sys.exit(2)


if phase == "start":
    message = f"Use a dedicated worktree. Check {slug}-usage and {slug}-task before work."
    print(json.dumps({"injectSteps": [{"systemMessage": {"systemMessage": message}}]}) if agy else message)
elif phase == "before":
    data = event.get("tool_input") or event.get("toolCall", {}).get("args", {}) or {}
    command = str(data.get("command") or data.get("cmd") or data.get("CommandLine") or "")
    for rule in cfg.get("guard", {}).get("deny", []):
        if re.search(rule["pattern"], command):
            deny(rule.get("reason", "Owner operation or shared resource. Use .agents/bin/workspace for tests."))
            break
elif phase == "stop" and not event.get("stop_hook_active"):
    status = subprocess.check_output(["git", "status", "--porcelain"])
    if status:
        reason = f"Worktree has changes. Verify the implementation or record a Handoff ({slug}-handoff) before stopping."
        if agy:
            # Antigravity has no stop_hook_active flag. Remind once per conversation.
            key = hashlib.sha256(event.get("conversationId", "").encode()).hexdigest()
            git_dir = subprocess.check_output(["git", "rev-parse", "--git-dir"], text=True).strip()
            marker = Path(git_dir) / f"agent-stop-{key}"
            if not marker.exists():
                marker.touch()
                print(json.dumps({"decision": "continue", "reason": reason}))
        else:
            print(reason, file=sys.stderr)
            sys.exit(2)
