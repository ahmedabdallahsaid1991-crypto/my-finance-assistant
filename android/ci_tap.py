#!/usr/bin/env python3
"""Tap a UI node by its visible text on the connected emulator (uiautomator dump)."""
import re
import subprocess
import sys
import time


def dump_xml():
    subprocess.run(["adb", "shell", "uiautomator", "dump", "/sdcard/ui.xml"],
                   capture_output=True)
    subprocess.run(["adb", "pull", "/sdcard/ui.xml", "/tmp/ui.xml"], capture_output=True)
    try:
        with open("/tmp/ui.xml", encoding="utf-8", errors="replace") as f:
            return f.read()
    except OSError:
        return ""


def nodes(xml):
    for m in re.finditer(r"<node[^>]*>", xml):
        tag = m.group(0)
        text = re.search(r'\btext="([^"]*)"', tag)
        desc = re.search(r'\bcontent-desc="([^"]*)"', tag)
        bounds = re.search(r'\bbounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', tag)
        if not bounds:
            continue
        label = ((text.group(1) if text else "") + " " + (desc.group(1) if desc else "")).strip()
        yield label, tuple(int(v) for v in bounds.groups())


def main():
    want = sys.argv[1]
    tries = int(sys.argv[2]) if len(sys.argv) > 2 else 12
    delay = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
    for _ in range(tries):
        xml = dump_xml()
        found = [(lbl, b) for lbl, b in nodes(xml) if lbl.strip() == want]
        if not found:
            found = [(lbl, b) for lbl, b in nodes(xml) if want.lower() in lbl.lower()]
        if found:
            _, (x1, y1, x2, y2) = found[0]
            cx, cy = (x1 + x2) // 2, (y1 + y2) // 2
            subprocess.run(["adb", "shell", "input", "tap", str(cx), str(cy)], capture_output=True)
            print("tapped %r at %d,%d" % (want, cx, cy))
            return 0
        time.sleep(delay)
    print("NOT FOUND: %r" % want)
    return 1


if __name__ == "__main__":
    sys.exit(main())
