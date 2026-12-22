for (const name of [
  "Sales",
  "Lifecycle",
  "Copilot",
  "Floor",
  "Overview",
  "Factory",
  "Fabric",
  "Approvals",
  "ShopFloor",
  "Dispatch",
  "Rack",
]) {
  const mode = ["Fabric", "Approvals", "ShopFloor", "Dispatch"].includes(name);
  if (mode) {
    const r = Bun.spawnSync([process.execPath, "assemble.ts", name], {
      stdout: "inherit",
      stderr: "inherit",
    });
    if (r.exitCode) throw Error("Assembly " + name);
  }
  for (const commands of [
    ["finish.ts", name, mode ? "voice" : "all"],
    ["verify.ts", name, "exports", "--decode"],
  ]) {
    const r = Bun.spawnSync([process.execPath, ...commands], {
      stdout: "inherit",
      stderr: "inherit",
    });
    if (r.exitCode) throw Error("Failed " + name);
  }
}
if (
  Bun.spawnSync([process.execPath, "player.ts"], {
    stdout: "inherit",
    stderr: "inherit",
  }).exitCode
)
  throw Error("Player failed");
