"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const moonExplorer = require("../moon-explorer.cjs");

const env = { LOCALAPPDATA: "C:\\Users\\Luna\\AppData\\Local", ProgramFiles: "C:\\Program Files" };
const exe = (dir) => `${dir}\\Moon Explorer.exe`;

test("finds Moon Explorer where its installer recorded it", async () => {
  const found = await moonExplorer.find({
    platform: "win32",
    env,
    installLocation: async (hive, key) =>
      hive === "HKCU" && key === undefined ? "D:\\Apps\\Moon Explorer" : null,
    exists: (p) => p === exe("D:\\Apps\\Moon Explorer"),
    version: () => "0.3.1",
  });
  assert.deepEqual(found, {
    exe: exe("D:\\Apps\\Moon Explorer"),
    version: "0.3.1",
    picker: true,
    native: false,
  });
});

test("falls back to the default install folders", async () => {
  const perUser = exe("C:\\Users\\Luna\\AppData\\Local\\Programs\\Moon Explorer");
  const found = await moonExplorer.find({
    platform: "win32",
    env,
    installLocation: async () => null,
    exists: (p) => p === perUser,
    version: () => "0.2.1",
  });
  assert.equal(found.exe, perUser);
  assert.equal(found.picker, false, "0.2.x has no Open/Save dialog yet");
});

const nativeExe = "C:\\Users\\Luna\\AppData\\Local\\moon-explorer\\current\\moon-explorer.exe";

test("finds the native Moon Explorer (0.4.0 and later) in its Velopack folder, before the old one", async () => {
  const found = await moonExplorer.find({
    platform: "win32",
    env,
    installLocation: async () => null,
    exists: (p) => p === nativeExe || p === exe("C:\\Program Files\\Moon Explorer"),
    version: () => "0.3.1",
    nativeVersion: () => "0.5.0",
  });
  assert.deepEqual(found, { exe: nativeExe, version: "0.5.0", picker: false, native: true });
});

test("finds the native Moon Explorer where Velopack recorded it", async () => {
  const found = await moonExplorer.find({
    platform: "win32",
    env,
    installLocation: async (hive, key) =>
      hive === "HKCU" && key === moonExplorer.NATIVE_INSTALL_KEY ? "D:\\Moon" : null,
    exists: (p) => p === "D:\\Moon\\current\\moon-explorer.exe",
    version: () => null,
    nativeVersion: () => "0.5.0",
  });
  assert.equal(found.exe, "D:\\Moon\\current\\moon-explorer.exe");
  assert.equal(found.picker, false, "the native one has no dialog mode");
});

test("a file is shown selected with the form each Moon Explorer takes", () => {
  const f = "C:\\Users\\Luna\\Pictures\\Comet.7z";
  assert.deepEqual(moonExplorer.showArgs(f, { select: true, native: true }), [`/select,${f}`]);
  assert.deepEqual(moonExplorer.showArgs(f, { select: true, native: false }), [f]);
  assert.deepEqual(moonExplorer.showArgs("C:\\Users", { select: false, native: true }), [
    "C:\\Users",
  ]);
});

test("no Moon Explorer, or not on Windows: null", async () => {
  const none = {
    env,
    installLocation: async () => "C:\\Gone",
    exists: () => false,
    version: () => null,
  };
  assert.equal(await moonExplorer.find({ platform: "win32", ...none }), null);
  assert.equal(await moonExplorer.find({ platform: "linux", ...none, exists: () => true }), null);
});

test("version check for the dialog", () => {
  assert.equal(moonExplorer.atLeast("0.3.0", "0.3.0"), true);
  assert.equal(moonExplorer.atLeast("0.3.1", "0.3.0"), true);
  assert.equal(moonExplorer.atLeast("1.0.0", "0.3.0"), true);
  assert.equal(moonExplorer.atLeast("0.2.9", "0.3.0"), false);
  assert.equal(moonExplorer.atLeast(null, "0.3.0"), false);
});

test("the dialog command lines follow Moon Explorer's docs/picker.md", () => {
  assert.deepEqual(
    moonExplorer.pickerArgs(
      {
        mode: "save",
        title: "Save the archive as",
        name: "Moon trip.7z",
        startDir: "C:\\Users\\Luna",
        filters: [
          { label: "Archive", extensions: ["7z"] },
          { label: "All files", extensions: ["*"] },
        ],
      },
      "C:\\Temp\\r.txt",
    ),
    [
      "--save-dialog",
      "--picker-title",
      "Save the archive as",
      "--name",
      "Moon trip.7z",
      "--start-dir",
      "C:\\Users\\Luna",
      "--filter",
      "Archive:7z",
      "--filter",
      "All files:*",
      "--result",
      "C:\\Temp\\r.txt",
    ],
  );
  assert.deepEqual(moonExplorer.pickerArgs({ mode: "folder" }, "r.txt"), [
    "--pick-folder",
    "--result",
    "r.txt",
  ]);
  assert.throws(() => moonExplorer.pickerArgs({ mode: "print" }, "r.txt"), /Unknown dialog/);
});
