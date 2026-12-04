# Publishing Code Typing

Publishing makes the extension show up when people search **"Code Typing"** inside the
Extensions panel. There are two stores:

| Store | Used by | Command |
| :--- | :--- | :--- |
| VS Code Marketplace | Microsoft VS Code | `npm run publish:vscode` |
| Open VSX | Cursor, Windsurf, VSCodium, Gitpod | `npm run publish:openvsx` |

## One-time setup

### 1. VS Code Marketplace
1. Sign in at <https://dev.azure.com> with a Microsoft account (create a free organization if asked).
2. Create a Personal Access Token: avatar menu → **Personal access tokens** → **New Token**
   - Organization: **All accessible organizations**
   - Scopes: **Custom defined** → **Marketplace** → **Manage**
   - Copy the token (shown only once).
3. Create the publisher at <https://marketplace.visualstudio.com/manage/createpublisher>
   - **ID must be `virajverse`** (it must match `"publisher"` in `package.json`).
4. Log in once from this folder:
   ```bash
   npx @vscode/vsce login virajverse
   ```
   Paste the token when asked.

### 2. Open VSX
1. Sign in at <https://open-vsx.org> with GitHub.
2. Sign the Publisher Agreement (Profile page) — needs a free Eclipse account linked.
3. Profile → **Access Tokens** → generate a token.
4. Create the namespace once:
   ```bash
   npx ovsx create-namespace virajverse -p <OPEN_VSX_TOKEN>
   ```
5. Save the token for publishing (PowerShell): `$env:OVSX_PAT = "<OPEN_VSX_TOKEN>"`

## Releasing a new version

1. Bump `"version"` in `package.json` and add a line to `CHANGELOG.md`.
2. Run checks: `npm test` and `npm run typecheck`.
3. Publish:
   ```bash
   npm run publish:vscode
   npm run publish:openvsx
   ```
4. Commit, tag and push:
   ```bash
   git commit -am "Released version X.Y.Z"
   git tag vX.Y.Z
   git push --follow-tags
   ```
5. Optional: run `npm run package` and attach the `.vsix` to a GitHub Release.

The listing usually appears in search within a few minutes (Marketplace may take up to an hour
for the first verification).
