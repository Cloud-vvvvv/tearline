// Takes the four dossier screenshots with headless Chrome against the
// local static server. Each ?shot=N state is a real staged run.
import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const chrome = join(homedir(), ".cache/ms-playwright/chromium-1148/chrome-linux/chrome");
if (!existsSync(chrome)) throw new Error(`chrome not found at ${chrome}`);

const server = spawn("node", ["serve.ts"], { stdio: "ignore", env: { ...process.env, PORT: "18099" } });
await new Promise((resolve) => setTimeout(resolve, 900));

const shots = [
  ["1-cover-duel", 1],
  ["2-title", 2],
  ["3-draft", 3],
  ["4-victory", 4],
];
try {
  for (const [name, n] of shots) {
    execFileSync(chrome, [
      "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
      "--window-size=1280,720", "--virtual-time-budget=2500",
      `--screenshot=screenshots/${name}.png`,
      `http://localhost:18099/?shot=${n}`,
    ], { stdio: "pipe" });
    execFileSync("python3", ["-c",
      "from PIL import Image; import sys; " +
      "im = Image.open(sys.argv[1]).convert('RGB').resize((1280, 720), Image.LANCZOS); " +
      "im.save(sys.argv[2], quality=86)",
      `screenshots/${name}.png`, `screenshots/${name}.jpg`]);
    execFileSync("rm", [`screenshots/${name}.png`]);
    console.log("captured", `${name}.jpg`);
  }
} finally {
  server.kill();
}
