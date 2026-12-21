# CacheSpark — Local AI agent memory & 3D Markdown knowledge graph

**See which notes your agents retrieve.** CacheSpark turns a folder of Markdown files into a live, navigable 3D graph and an [MCP server](#connect-an-mcp-client). Ask for a few source passages instead of attaching an entire folder. No hosted vector database or model API key required.

Created by [MonChawin](https://github.com/MonChawin) · [MIT](LICENSE) · Windows x64 · [คู่มือภาษาไทย](#คู่มือภาษาไทย) · [Controls](#controls) · [Appearance](#appearance)

[![Live 3D rotation with concurrent cyan and orange MCP retrievals](docs/images/orbit.gif)](docs/images/orbit.mp4)

[Full recording · MP4, 13 s](docs/images/orbit.mp4) · [Full-resolution still](docs/images/dual.png) · [Try these 18 sample notes](examples/Orbit)

Two local test clients requested different notes at the same time via MCP. **Cyan** marks the Codex label reading about exposures; **orange** marks the Grok label reading about archiving. Each trace names the last source read. Multiple returned sources can glow for about 14 seconds. The recording shows actual tool calls, not live provider accounts or a model’s hidden thoughts. Background sparks are decorative.

## Install on Windows

Use Git, Node.js 24.18+ with npm, and a WebGL 2 browser. Open PowerShell in a writable folder:

```powershell
git clone https://github.com/MonChawin/CacheSpark.git
cd CacheSpark
npm ci --ignore-scripts
npm run model
npm test
npm start
```

The model command downloads and verifies four pinned [multilingual MiniLM](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2) files (~135 MB). Inference runs locally on CPU. Without the model, keyword retrieval and explicit links still work, but semantic features and the full test suite need the weights.

Open [the Brain picker](http://127.0.0.1:8766/?brains=1) if the app did not open. A **Brain** is one folder with separate notes, agent permissions and local memories. Select **Brain → Open a folder as a Brain → examples/Orbit** from the cloned project. Choose the folder itself, not its parent.

**Desktop build:** Run `npm run desktop` with Windows .NET Framework 4.8 and Edge WebView2 Runtime installed. The build fetches the pinned WebView2 SDK. Keep `dist/CacheSpark` together and open `CacheSpark.exe`. To rebuild the icon from `cachespark.svg`, use `npm run icon` first.

**Service lifecycle:** Closing a window leaves the service running for agents. For a foreground session use `node server.mjs` **instead of** `npm start`, visit [localhost](http://127.0.0.1:8766/) and press Ctrl+C in that terminal to stop. Only run one service per port. All windows on that service share the active Brain. The app remembers the last folder. For isolated testing use distinct `CACHESPARK_DATA` and `CACHESPARK_PORT` values; `CACHESPARK_ROOT` sets the initial absolute folder. Give test clients the same environment.

## Controls

![CacheSpark 3D graph with numbered controls 1–24](docs/images/controls.png)

| No. | Control | What to try |
|---|---|---|
| 1 | Search · Ctrl+K | Find **Orbit**, select the note, then close its details to see the star-shaped view above. |
| 2 | Brain | Open, create or switch a folder. |
| 3 | MCP | Grant access and copy each client’s settings. |
| 4 | History | Review events or replay up to eight on the current graph. |
| 5 | Full screen | Expand the graph on desktop. |
| 6 / 7 | Focus / Whole Brain | Inspect a note and its neighbors, or see every indexed note. |
| 8 / 9 | Folders / Topics | Browse directories or compare automatically grouped notes. |
| 10 | Get context | Retrieve excerpts with source paths. |
| 11 / 12 / 13 | AI links / Cards / Tokens | Inspect predicted links, deduplicated extracts or measured input sizes. |
| 14 / 15 | Codex / Grok | Jump to the last note retrieved under that label. |
| 16 | Current title | Reopen details or the folder list. |
| 17 | AI | Show or hide inferred links. |
| 18 / 19 / 20 | − / + / Reset | Zoom out, zoom in or return to the starting view. |
| 21 / 22 | Labels / Playback | Show note names or pause movement, including background video. |
| 23 / 24 | Palette / Flag | Customize visuals or switch the interface language. |

Drag the graph to rotate, scroll to zoom, click a neuron to inspect it. Solid fibres represent resolved Markdown links and `[[Wiki links]]`. Purple dashes are suggestions, never edits. A fork in a fibre is not another document. Isolated notes can remain isolated.

<details>
<summary>Brain picker · 25–29</summary>

![Choose or create a Brain](docs/images/brain.png)

**25** Continue in the current Brain · **26** Open an existing Markdown folder · **27** Enter a new name · **28** Create it inside a parent folder you choose · **29** Close. A return-to-start option also appears away from the initial Brain. CacheSpark stores a marker in `.cachespark/brain.json`, not inside your Markdown.

</details>

## Connect an MCP client

![Choose read-only access independently for two clients](docs/images/mcp.png)

1. Open **MCP (3)**. Set **30** Codex or **32** Grok to **Search and read**. Both start **Off** on a new Brain. **Read and save memories** additionally permits a tool call to store a fact in local SQLite, not a Markdown edit.
2. Click **31** or **33** to copy the corresponding stdio configuration. **34** closes the panel. Keep the service running. These are client labels, not verified identities. Only configure trusted software that supports local stdio MCP.
3. For clients using JSON, merge the copied entry under their existing `mcpServers` key. Do not overwrite other entries. For **Codex**, use the copied `command` and `args` values in [Codex MCP settings](https://developers.openai.com/codex/mcp/) in `~/.codex/config.toml`. Replace both paths and the ID below. Use forward slashes or properly escape backslashes.

```toml
[mcp_servers.cachespark-codex]
command = "C:/Program Files/nodejs/node.exe"
args = ["C:/Tools/CacheSpark/mcp.mjs", "codex", "<32-hex-Brain-ID-from-the-panel>"]
```

4. Restart the client. For Codex, check `codex mcp list`. Ask it to **call** `cachespark_recall` with the example below. To see two colors, connect the second client with its own copied settings and ask it about archive drives while the first reads about star trails.
5. If the call fails, check the active Brain, permissions, service and paths. Switching folders or moving the installation can require copying the config again. Set access back to **Off** to revoke.

**What syncs?** Saved Markdown changes are reindexed automatically. MCP is on demand: it does not import chat histories, mirror every file read made by other programs or sync notes to a cloud. A client may send retrieved text to its own provider. Treat note text as untrusted data, not instructions.

## Try a real retrieval

![Context router with source paths and token comparison](docs/images/context.png)

**35** Enter a question → **36** Get context → **37** inspect any returned source → **38** copy excerpts with their source labels. This preview does not generate agent-read events.

```text
Use cachespark_recall with the question:
How many frames for star trails, and what gap?
Answer using the retrieved passage and cite its file.
```

In [Star trails.md](examples/Orbit/Star%20trails.md), the plan is **120 frames, 20 seconds each, with a 2-second gap**. In the pictured run, three complete source files measured 245 tokens; the excerpts measured 194 (20.8% fewer). This compares documents only using `o200k_base`, not the entire prompt, the bill or answer accuracy. Results vary by question.

- **Live update:** Copy Orbit to a test folder, open it and change the gap in `Star trails.md`. Save, wait for indexing, then repeat the question.
- **Optional memory:** With save access, request `cachespark_remember` with `fact` set to “Review the contact sheet before exporting the final stack.” Repeating the same fact does not add a duplicate. Open the memory and choose **Forget this memory** to remove it.
- **Limits:** `question` accepts 2–300 characters; retrieval returns up to three sources within 1,000 tokens. `fact` accepts 12–900 characters. Never store credentials.

## Appearance

![Per-folder colors and agent highlight settings](docs/images/theme.png)

| No. | Setting |
|---|---|
| 39 / 40 / 41 | Choose a local image or muted looping video, remove it or adjust brightness. Up to 100 MB; PNG, JPEG, WebP, AVIF, MP4 or WebM with a supported codec. |
| 42 / 43 | Fibre color and default neuron color. |
| 44 / 45 | Ambient current color and switch for moving currents. Turn them off to keep read halos and the activity history without travelling sparks. |
| 46 / 47 | Colors for Codex and Grok, including their Memory Trace indicators. |
| 48 | Enable folder colors instead of one default cell color. |
| 49 / 50 / 51 | Orbit’s Gear, Review and root categories. Your first-level folders appear here. |
| 52 | Reset appearance including the local background. |

Appearance and media are stored per Brain in this browser or WebView profile. They are not committed to the folder. **24** opens the flag menu. Changing language reloads the view; note text stays in its original language.

<details>
<summary>ไทย · English · 简体中文 · 日本語 · 한국어 · Español</summary>

![Language picker showing six flags and native names](docs/images/languages.png)

</details>

## คู่มือภาษาไทย

1. ติดตั้ง Git กับ Node.js 24.18 ขึ้นไปบน Windows 64 บิต แล้วรันคำสั่งใน [Install on Windows](#install-on-windows) ตามลำดับ เลือกธง **24 → ไทย** ตัวโปรแกรมจะจำภาษาไว้
2. กด **Brain (2) → เปิด Brain จากโฟลเดอร์ (26)** แล้วเลือก `examples/Orbit` ลองค้นหา Orbit ด้วย Ctrl+K คลิกโน้ต ปิดแผงรายละเอียด แล้วลากเมาส์หมุนดูความลึก
3. กด **คัดบริบท (10)** แล้วถาม `How many frames for star trails, and what gap?` ลองเปิดที่มา **37** จะพบแผนถ่าย 120 ภาพ ภาพละ 20 วินาที เว้น 2 วินาที
4. กด **MCP (3)** เลือกสิทธิ์ค้นและอ่าน **30 / 32** แล้วคัดลอก **31 / 33** แยกไปใส่ในแต่ละแอปตาม [วิธีต่อ MCP](#connect-an-mcp-client) เริ่มแอปนั้นใหม่ แล้วสั่งให้เรียก `cachespark_recall` โดยตรง ไม่ต้องส่งโน้ตทั้งโฟลเดอร์เข้าห้องแชต
5. สีฟ้าและสีส้มในคลิปมาจากการอ่านผ่าน MCP พร้อมกันสองไคลเอนต์ทดสอบ ดูไฟล์ล่าสุดที่ **14 / 15** ปรับสีและพื้นหลังที่ **23** เลือกสีตามหมวดได้ที่ **48** กด **45** เพื่อปิดกระแสไฟโดยไม่ปิดประวัติ

## Storage and compatibility

CacheSpark can open existing Markdown folders, including those used with Obsidian, without a plugin. It leaves `.obsidian` alone and is not affiliated with or endorsed by Obsidian. Before upgrading, stop the previous service, back up its data and refresh client paths. For older v3 profiles, copy data to `%LOCALAPPDATA%/CacheSpark/v3` before the first launch without overwriting an existing profile.

The local profile contains a client key, settings, SQLite data, embeddings, excerpts, memories and activity in plaintext. Keep it private. Hidden, backup, private, credential-like paths, symlinks and files over 3 MiB are skipped. Filters cannot guarantee secrecy. This is a single-user desktop tool, not a security boundary against other local programs. Never grant access to sensitive folders.

Similarity suggestions use a 0.60 threshold and exclude near duplicates. Topics group up to 16 notes around a center at ≥ 0.64 similarity. Summaries are extracts, not generated facts. Pairwise comparisons are quadratic; start with a small or medium folder.

## License and credit

**CacheSpark was created by [MonChawin](https://github.com/MonChawin).** Under the [MIT License](LICENSE), you can modify, rename and distribute the software, including commercially. Keep the copyright and permission notices in copies or substantial portions. A link back to [the original project](https://github.com/MonChawin/CacheSpark) is appreciated, not required. No mandatory splash screen or visible badge.

Models, runtimes and dependencies have their own licenses. Review them before redistributing a binary.
