// Runs Vitest with Windows drive letters in upper case. With "c:\..." (as VS Code
// terminals open), Vitest loads itself twice ("c:" and "C:") and every test file
// fails with "Vitest failed to find the current suite".
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const upperDrive = (path) => path.replace(/^[a-z]:/, (drive) => drive.toUpperCase());

const cwd = upperDrive(process.cwd());
const vitest = upperDrive(
  join(dirname(createRequire(import.meta.url).resolve("vitest/package.json")), "vitest.mjs"),
);
const result = spawnSync(process.execPath, [vitest, ...process.argv.slice(2)], {
  cwd,
  stdio: "inherit",
});
process.exit(result.status ?? 1);
