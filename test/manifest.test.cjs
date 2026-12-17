const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("Marketplace icon is a square PNG between 128 and 1024 pixels", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
  );
  const icon = fs.readFileSync(path.join(process.cwd(), manifest.icon));
  assert.equal(
    icon.toString("hex", 0, 8),
    "89504e470d0a1a0a",
    "Icon must be PNG",
  );
  assert.equal(icon.toString("ascii", 12, 16), "IHDR");
  const width = icon.readUInt32BE(16);
  const height = icon.readUInt32BE(20);
  assert.equal(width, height, "Icon must be square");
  assert.ok(
    width >= 128 && width <= 1024,
    `Icon dimensions ${width} × ${height} must be between 128 and 1024 pixels`,
  );
});
