import { spawnSync } from "node:child_process";

const onWorkersCi = process.env.WORKERS_CI === "1";
// OpenNext sets this before it calls `npm run build`, so the inner build stays `next build`.
const insideOpenNext = process.env.NEXT_PRIVATE_STANDALONE === "true";

if (!onWorkersCi || insideOpenNext) {
  const nextBuild = spawnSync("next", ["build"], { stdio: "inherit", env: process.env });
  if (nextBuild.error) {
    console.error(nextBuild.error);
    process.exit(1);
  }
  process.exit(nextBuild.status ?? 1);
}

const openNextBuild = spawnSync("opennextjs-cloudflare", ["build"], {
  stdio: "inherit",
  env: process.env,
});
if (openNextBuild.error) {
  console.error(openNextBuild.error);
  process.exit(1);
}
process.exit(openNextBuild.status ?? 1);
