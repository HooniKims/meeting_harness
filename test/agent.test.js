import assert from "node:assert/strict";
import test from "node:test";

import { buildAgentCommand } from "../src/agent.js";

test("claude command ends options with -- so --add-dir does not swallow the prompt", () => {
  const { command, args } = buildAgentCommand("claude", "/tmp/workspace", "회의록을 작성하세요.");
  assert.equal(command, "claude");
  const addDir = args.indexOf("--add-dir");
  assert.equal(args[addDir + 1], "/tmp/workspace");
  assert.equal(args.at(-2), "--");
  assert.equal(args.at(-1), "회의록을 작성하세요.");
});
