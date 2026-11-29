import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

import { resolvePythonCommand } from "../src/processes.js";

const projectRoot = path.resolve(import.meta.dirname, "..");

test("verify accepts numbered headings and sections that only hold subsections", async (t) => {
  const workdir = await mkdtemp(path.join(os.tmpdir(), "meeting-harness-verify-"));
  t.after(() => rm(workdir, { recursive: true, force: true }));
  await mkdir(path.join(workdir, "output"), { recursive: true });
  const sections = ["회의 개요", "전체 요약", "회의 흐름", "주요 안건별 논의", "공통 의견", "이견 및 쟁점", "결정 사항", "후속 조치"];
  const markdown = ["# 교과협의회 회의록", ""];
  sections.forEach((name, index) => {
    markdown.push(`## ${index + 1}. ${name}`);
    if (name === "주요 안건별 논의") {
      markdown.push("", "### 4.1 수행평가", "- 논설문 쓰기로 정하였다.", "");
    } else {
      markdown.push(`${name} 내용`, "");
    }
  });
  await writeFile(path.join(workdir, "output", "meeting.md"), markdown.join("\n"), "utf8");

  const script = [
    "import json, sys",
    "from pathlib import Path",
    "sys.path.insert(0, str(Path(sys.argv[1]) / 'workers'))",
    "from verify_report import Verification, check_markdown",
    "result = Verification()",
    "check_markdown(Path(sys.argv[2]), result)",
    "print(json.dumps({'failed': result.failed, 'passed': result.passed}, ensure_ascii=True))"
  ].join("\n");
  const python = resolvePythonCommand();
  const run = spawnSync(python.command, [...python.prefixArgs, "-c", script, projectRoot, workdir], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  const outcome = JSON.parse(run.stdout);
  assert.deepEqual(outcome.failed, []);
  assert.equal(outcome.passed.length, sections.length);
});
