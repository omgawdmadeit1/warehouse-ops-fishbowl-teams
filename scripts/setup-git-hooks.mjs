#!/usr/bin/env node
/**
 * Point this repo's Git at .githooks/ (core.hooksPath).
 * Idempotent — safe from npm prepare / manual re-runs.
 *
 *   npm run hooks:install
 *   node scripts/setup-git-hooks.mjs
 *   node scripts/setup-git-hooks.mjs --uninstall
 */
import { execSync } from "node:child_process";
import { chmodSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const HOOKS_DIR = join(ROOT, ".githooks");
const uninstall = process.argv.includes("--uninstall");

function run(cmd) {
  return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function isGitRepo() {
  try {
    run("git rev-parse --is-inside-work-tree");
    return true;
  } catch {
    return false;
  }
}

if (!isGitRepo()) {
  console.log("setup-git-hooks: not a git work tree — skip");
  process.exit(0);
}

if (uninstall) {
  try {
    execSync("git config --unset core.hooksPath", { stdio: "inherit" });
  } catch {
    /* already unset */
  }
  console.log("setup-git-hooks: core.hooksPath cleared (using default .git/hooks)");
  process.exit(0);
}

if (!existsSync(HOOKS_DIR)) {
  console.error(`setup-git-hooks: missing ${HOOKS_DIR}`);
  process.exit(1);
}

// Ensure hook scripts are executable
for (const name of readdirSync(HOOKS_DIR)) {
  if (name.startsWith(".")) continue;
  const p = join(HOOKS_DIR, name);
  if (!statSync(p).isFile()) continue;
  try {
    chmodSync(p, 0o755);
  } catch {
    /* Windows may ignore mode */
  }
}

execSync("git config core.hooksPath .githooks", { stdio: "inherit" });
const path = run("git config --get core.hooksPath");
console.log(`setup-git-hooks: core.hooksPath → ${path}`);
console.log("  hooks: pre-commit, commit-msg, pre-push");
