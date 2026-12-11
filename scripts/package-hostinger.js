// Gera deploy/poker-planning.zip com o código-fonte para upload no hPanel (Hostinger).
// Windows: usa o tar.exe nativo (bsdtar). Linux/macOS: usa o utilitário `zip`.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "deploy");
const outFile = path.join(outDir, "poker-planning.zip");

const excludes = ["node_modules", ".next", ".git", "deploy", ".env*", ".claude", "pr-description.txt"];

fs.mkdirSync(outDir, { recursive: true });
fs.rmSync(outFile, { force: true });

if (process.platform === "win32") {
  const args = ["-a", "-c", "-f", outFile];
  for (const e of excludes) args.push("--exclude", e);
  args.push(".");
  // Caminho explícito: em Git Bash o `tar` do PATH é o GNU tar, que não gera .zip.
  const tar = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe");
  execFileSync(tar, args, { cwd: root, stdio: "inherit" });
} else {
  const args = ["-r", "-q", outFile, "."];
  for (const e of excludes) args.push("-x", `${e}`, `${e}/*`, `*/${e}`, `*/${e}/*`);
  execFileSync("zip", args, { cwd: root, stdio: "inherit" });
}

console.log(`OK: ${path.relative(root, outFile)} (${(fs.statSync(outFile).size / 1024).toFixed(1)} KB)`);
