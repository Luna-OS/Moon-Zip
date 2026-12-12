# Moon Explorer instead of Windows Explorer

When [Moon Explorer](https://github.com/Luna-OS/Moon-Explorer) is installed, Moon Zip uses it
wherever it would otherwise use Windows Explorer:

| Where | With Moon Explorer | Without it |
| --- | --- | --- |
| After extracting (archive window, **Extract to…**, **Extract here**, **Extract to new folder**) | The folder opens in a new Moon Explorer tab | Windows Explorer |
| **Show in …** after a right-click action | Moon Explorer (a new archive is selected in its folder) | Windows Explorer |
| **Open archive…** | Moon Explorer's Open dialog (filtered to archives) | The Windows dialog |
| **Browse…** for where to extract, **Add → A folder…** | Moon Explorer's folder dialog | The Windows dialog |
| **Browse…** for where to save a new archive | Moon Explorer's Save dialog (asks before replacing) | The Windows dialog |
| **Add → Files…** | The Windows dialog (it picks several files at once; Moon Explorer's dialog picks one) | The Windows dialog |

The dialogs need the Electron Moon Explorer 0.3.0–0.3.x (its Open/Save dialog). The native Moon
Explorer (0.4.0 and later) has no dialog mode, so with it Moon Zip shows files in it and keeps the
Windows dialogs, as it does with an Electron one older than 0.3.0.

## How Moon Zip finds it

`electron/moon-explorer.cjs` looks first for the native Moon Explorer (0.4.0 and later):

1. `current\moon-explorer.exe` in the folder Velopack recorded as `InstallLocation` under
   `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\moon-explorer`;
2. `%LOCALAPPDATA%\moon-explorer\current\moon-explorer.exe`, its default folder.

Its version comes from the `sq.version` file Velopack keeps beside it. Without it, Moon Zip looks
for the Electron Moon Explorer (0.3.x and older), in this order, at:

1. the folder Moon Explorer's installer recorded: `InstallLocation` under
   `HKCU\Software\74cedd07-97eb-5d75-a049-4f2e38bde0fe` (a per-user install) or the same key in
   HKLM (for all users). The GUID is electron-builder's UUID v5 of Moon Explorer's appId
   `os.luna.moon-explorer`, so it stays the same across versions and install folders;
2. `%LOCALAPPDATA%\Programs\Moon Explorer\Moon Explorer.exe`, the default per-user folder;
3. `%ProgramFiles%\Moon Explorer\Moon Explorer.exe`.

The Electron one's version comes from its own `package.json` inside its `resources\app.asar`. It is
looked up each time, so installing or removing Moon Explorer takes effect without restarting
Moon Zip. A portable Moon Explorer (from the ZIP) isn't found.

Moon Zip starts Moon Explorer with the folder (`"Moon Explorer.exe" "C:\…\Photos"`, a new tab) or a
file (its folder, with the file selected; the native one gets Explorer's `/select,<file>`), and for
the Electron one's dialogs with `--open-dialog`,
`--save-dialog` or `--pick-folder` and `--result <temp file>`, then reads the chosen path back.
