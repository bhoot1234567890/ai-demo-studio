// The overview is its own cut. The three-minute tour always follows the four chapters.
const chapters = ["Fabric", "Approvals", "ShopFloor", "Dispatch"];
const whole = (
  await Promise.all(chapters.map((n) => Bun.file("data/" + n + ".json").json()))
).flat();
await Bun.write("data/Factory.json", JSON.stringify(whole, null, 2) + "\n");
