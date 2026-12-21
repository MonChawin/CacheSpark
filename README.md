# CacheSpark — A local second brain for AI coding agents

**Give a new agent the project decisions it needs without pasting the whole wiki into chat.** CacheSpark turns Markdown notes and HTML documents into a searchable project memory. Its [Model Context Protocol (MCP) server](#connect-an-mcp-client) returns short excerpts with file paths. A live **3D knowledge graph** shows you which notes each agent retrieved.

Created by [MonChawin](https://github.com/MonChawin) · [MIT](LICENSE) · Windows x64 · [Install](#install-on-windows) · [Codex Plugin & Multi-Brain](#cachespark-plugin-for-codex) · [Auto Context Routing](#auto-context-routing) · [Three views](#html-to-markdown-human-view-agent-view-and-mcp-view) · [Agent quickstart](#agent-quickstart) · [คู่มือภาษาไทย](#คู่มือภาษาไทย)

[![Two MCP clients retrieve notes in a rotating 3D Markdown knowledge graph](docs/images/orbit.gif)](docs/images/orbit.mp4)

[Watch the 13-second recording](docs/images/orbit.mp4) · [Inspect the full-resolution trace](docs/images/dual.png) · [Explore the 18 sample notes](examples/Orbit)

In this recording, two local MCP test clients read the same folder at once. **Cyan** traces the Codex label looking up exposures. **Orange** traces the Grok label checking archive policy. Click a trace to inspect its last source. The highlights show tool activity, not a model’s private reasoning. Ambient sparks are decorative.

**Using local models?** [See which model read each note, or ask a ready Magnitude model directly](#multi-model-memory-trace-and-magnitude).

## Why use a second brain for a project?

Imagine picking up a bug after a handoff. The ticket says “retry failed uploads,” but the reason for the retry limit lives in an architecture decision and the acceptance tests live in a release checklist. A new agent needs those passages and their sources, not every meeting note.

| What you need | How CacheSpark helps |
|---|---|
| Get a new agent oriented | Keep a project map in Markdown. Link the feature spec, decisions and test plan. Explore those links in 3D and ask the agent to retrieve the rule behind a change. |
| Use less of the context window | Keyword and local semantic search rank passages. The context router skips repeated text and lower-ranked matches, then returns up to **3 sources within 1,000 tokens** per recall. |
| Check what the agent saw | Inspect the source paths, open the original notes and compare excerpt size with the full selected files in **Tokens**. |
| Hand work to another agent | Connect both clients to the same Brain with separate permissions. Saved Markdown and HTML changes are reindexed. Optional saved facts stay in that Brain’s local SQLite database. |

**Measured example:** [Try the Orbit question](#try-a-real-retrieval). Three matched files took **245 tokens** in full. CacheSpark returned **194 tokens** with sources, **20.8% fewer** in this example. This measures document input, not total chat cost or answer quality.

### Inspiration: Andrej Karpathy’s LLM Wiki

CacheSpark takes inspiration from [Andrej Karpathy’s LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f): build a linked knowledge base that remains useful across sessions. Karpathy describes an LLM maintaining the wiki over time. CacheSpark works with the Markdown and HTML you already maintain. It indexes notes, groups related material and lets agents retrieve selected passages without rewriting your files.

The graph is for exploring relationships. The MCP tool returns **text and file paths**, not a 3D scene or a complete map of your source code. Start with a folder of project documentation, not a bare code repository. No hosted vector database or model API key is required by CacheSpark.

## Agent quickstart

[Install on Windows](#install-on-windows), open [Orbit](examples/Orbit) as a Brain, then [connect a trusted stdio MCP client](#connect-an-mcp-client) with **Search and read**. To preview the same retrieval without a client, paste the question into **Get context (10)**.

| MCP tool | Example arguments | Result |
|---|---|---|
| `cachespark_recall` | `{"question":"How many frames for star trails, and what gap?"}` | Ranked passages with source paths. The agent writes the answer. |
| `cachespark_remember` | `{"fact":"Review the contact sheet before exporting the final stack."}` | Saves a local fact only with **Read and save memories** permission. |

**A handoff prompt for your own project** — replace the feature and filenames with yours:

```text
Before changing upload retries, use cachespark_recall to find the retry
limit, why it was chosen, and the tests that cover it. Cite the source
paths. If a decision is missing, ask a narrower follow-up or open the
referenced note. Flag conflicts before proposing a change.
```

For better results, put the decision and its reason under a clear heading, use descriptive filenames and link to the relevant test plan. Keep secrets out of the Brain. A client may forward excerpts to its model provider.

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

> [!IMPORTANT]
> **Want automatic retrieval in Codex?** Connecting MCP alone does not start AUTO. Use the [plugin](#cachespark-plugin-for-codex) or [manual setup](#auto-context-routing), review the generated command in `/hooks` and trust only the CacheSpark entry on your computer. Ordinary manual retrieval does not need a hook.

**Desktop build:** Run `npm run desktop` with Windows .NET Framework 4.8 and Edge WebView2 Runtime installed. The build fetches the pinned WebView2 SDK. Keep `dist/CacheSpark` together and open `CacheSpark.exe`. To rebuild the icon from `cachespark.svg`, use `npm run icon` first.

**Service lifecycle:** Closing a window leaves the service running for agents. For a foreground session use `node server.mjs` **instead of** `npm start`, visit [localhost](http://127.0.0.1:8766/) and press Ctrl+C in that terminal to stop. Only run one service per port. Graph windows share the displayed Brain. The plugin can query other approved projects independently. The app remembers the last folder. For isolated testing use distinct `CACHESPARK_DATA` and `CACHESPARK_PORT` values; `CACHESPARK_ROOT` sets the initial absolute folder. Give test clients the same environment.

## Controls

![CacheSpark 3D graph with numbered controls 1–24](docs/images/controls.png)

| No. | Control | What to try |
|---|---|---|
| 1 | Search · Ctrl+K | Find **Orbit**, select the note, then close its details to see the star-shaped view above. |
| 2 | Brain | Open, create or switch a folder. |
| 3 | MCP | Grant access and copy each client’s settings. |
| 4 | History | Select an agent read to see its note and replay its color, or replay up to eight events on the current graph. |
| 5 | Full screen | Expand the graph on desktop. |
| 6 / 7 | Focus / Whole Brain | Inspect a note and its neighbors, or see every indexed note. |
| 8 / 9 | Folders / Topics | Browse directories or compare automatically grouped notes. |
| 10 | Get context | Retrieve excerpts with source paths. |
| 11 / 12 / 13 | AI links / Cards / Tokens | Inspect predicted links, deduplicated extracts or measured input sizes. |
| 14 / 15 | Memory Trace | Jump to the last source retrieved by a program and model. The two labels in the screenshot are examples. |
| 16 | Current title | Reopen details or the folder list. |
| 17 | AI | Show or hide inferred links. |
| 18 / 19 / 20 | − / + / Reset | Zoom out, zoom in or return to the starting view. |
| 21 / 22 | Labels / Playback | Show note names or pause movement, including background video. |
| 23 / 24 | Palette / Flag | Customize visuals or switch the interface language. |

Drag the graph to rotate, scroll to zoom, click a neuron to inspect it. Solid fibres represent resolved Markdown links, HTML anchors and `[[Wiki links]]`. Purple dashes are suggestions, never edits. A fork in a fibre is not another document. Isolated notes can remain isolated.

<details>
<summary>Brain picker · 25–29</summary>

![Choose or create a Brain](docs/images/brain.png)

**25** Continue in the current Brain · **26** Open an existing Markdown or HTML folder · **27** Enter a new name · **28** Create it inside a parent folder you choose · **29** Close. A return-to-start option also appears away from the initial Brain. CacheSpark stores a marker in `.cachespark/brain.json`, not inside your Markdown.

</details>

## HTML to Markdown: Human View, Agent View and MCP View

Open [examples/Signal](examples/Signal) as a Brain and click **Upload**. Save edits to a UTF-8 `.md`, `.html` or `.htm` file to update its indexed text and links. No import step, sidecar Markdown or hosted converter is required.

![A local HTML upload policy in the CacheSpark reader with three view controls numbered 53–55](docs/images/human-view.png)

- **53 · Human View** renders headings, tables, lists and code in a sandboxed reader. This is a reading layout, not the original website. Source styles, forms, scripts and external media are disabled. Use the outgoing and incoming lists below to follow indexed links.
- **54 · Agent View** shows the complete Markdown representation. Markdown files keep their original text. For HTML, the local converter drops navigation, footers and scripts, strips link queries and retains readable content such as simple tables and image descriptions. **56** copies the text. **57** downloads a separate `.md` file. Store exports outside the Brain to avoid indexing duplicates.
- **55 · MCP View** previews retrieval across the **entire current Brain**, not just this file. **58** enter a question, **59** get context, **60** copy excerpts and paths. This uses the same retrieval function as `cachespark_recall` without impersonating an agent. MCP returns selected text, not raw HTML or the whole Agent View. It may omit code blocks or other important context. Check the source when details matter.

<details>
<summary>Agent View · Copy and export Markdown (56–57)</summary>

![Automatic HTML conversion and token comparison for Upload.html](docs/images/agent-view.png)

</details>

![MCP View showing two source documents, the exact retrieved excerpts and token counts](docs/images/mcp-view.png)

**What creates a graph edge?** A local link must resolve to another indexed file. For example, `[limits](Upload.html#limits)` connects Markdown to HTML and `<a href="../Support.md">Help</a>` links back from a subfolder. Paths are relative to the source file; a leading slash starts at the Brain root. Bare `[[Support]]` targets Markdown. Use `[[Upload.html]]` for HTML. The graph can include navigation links even if the Markdown omits the navigation bar. External URLs, missing files, self-links and repeated destinations from the same source add no extra edges. HTML with a custom base URL skips outgoing links rather than guessing. A script-only page may appear as a node without searchable body text.

In Signal, two Markdown files alone give **one** resolved link. With two HTML files, **four** links resolve: Release → Support, Release → Upload, Upload → Network and Network → Support. Similarity suggestions are not counted.

### Reproduce the context comparison

After installation, run `npm run compare` on the unchanged Signal example with the local model. Run `npm test` to check live edits, deletion, read permissions and a real stdio tool call against the preview.

| Query topic | Full sources | Markdown | MCP excerpts | Fact checked |
|---|---:|---:|---:|---|
| Upload timeout | 424 | 181 | 93 | 3 retries, original idempotency key |
| Attachment limit | 360 | 117 | 14 | 24 MiB |
| Offline behaviour | 186 | 78 | 24 | Local queue until reconnection |
| Urgent escalation | 63 | 63 | 32 | On-call engineer within 15 minutes |
| **Sum of four retrievals** | **1,033** | **439** | **163** | **4/4 expected excerpts present** |

For each question, compare the same selected files including path headers, counting repeated files again for each retrieval. Agent View's single-document counter excludes those headers. With `o200k_base`, conversion alone used **57.5% fewer** source tokens. MCP excerpts used **84.2% fewer** than the originals and **62.9% fewer** than the full Markdown. These are document tokens on a small fixture, not total prompt costs or a guarantee of answer quality. Short inputs can grow. No LLM answer was graded.

## CacheSpark plugin for Codex

**One installation, separate project memories.** This is a local desktop plugin by MonChawin for Codex sessions with a working directory. It bundles a discoverable skill, a read-only stdio MCP adapter and a `UserPromptSubmit` hook. It is not a public OpenAI directory listing, a GitHub App or a cloud service. The plugin does **not** bundle the desktop engine or its models.

### Install from GitHub or Personal

First [install and run CacheSpark](#install-on-windows) from this revision, with Node.js 24.18+ and a plugin-capable Codex CLI on PATH. Use the default local profile and port 8766. In another terminal choose **one** source:

**GitHub-backed plugin marketplace** — no personal copy required:

```powershell
codex plugin marketplace add MonChawin/CacheSpark --ref main
codex plugin add cachespark@monchawin
codex plugin list -m monchawin --json
```

**Personal marketplace** — from the reviewed local repository, run:

```powershell
node install-personal.mjs
```

This copies the bundle to `~/.codex/plugins/cachespark`, merges the entry into `~/.agents/plugins/marketplace.json` (backing up any prior catalog before editing) and asks Codex to install it. The default local ID is `cachespark@cachespark-personal`; an existing personal marketplace keeps its own name. The installer does not approve hooks or folders. Don't enable both sources at once.

### Connect a project once

1. Restart the desktop app and check **Plugins → Installed → CacheSpark**. In **Settings → Hooks** or CLI `/hooks`, inspect the CacheSpark **UserPromptSubmit** handler for `bridge.mjs --hook`. Trust only the reviewed installation. Recheck after updates. [Plugin packaging](https://developers.openai.com/plugins/build/plugins) · [Hook review](https://learn.chatgpt.com/docs/hooks)
2. Start a new **local** chat in a project. Ask a specific question about your notes. The first eligible prompt offers a local link. Check the full folder path and click **Connect project**. Or open that folder in the desktop graph and choose **MCP → CacheSpark Plugin · Multi-Brain → Connect project**. No per-repository TOML or hooks file needed. If the notice is hidden or expired, ask `Use CacheSpark to check this project's connection.`
3. Ask again. For example, in `examples/Signal` ask **What is the maximum attachment size?** Look for **24 MiB** and a source path. Check **Activity → ⚡ AUTO** in that Brain. A manual `cachespark_project_recall` produces **◆ MCP**. `cachespark_status` checks the binding. Neither tool can specify another folder or save a note.
4. **Disconnect plugin** in the MCP panel removes the selected registration. Manual MCP and older manual hooks have separate setup; switch Codex access **Off** in that Brain to stop both. Remove the plugin with `codex plugin remove cachespark@monchawin` (use your actual installation ID). Uninstalling does not delete your notes or local Brain data.

### How multi-Brain routing works

- The hook binds the local session ID to its canonical folder. MCP uses Codex's thread ID, **not** the plugin installation directory or last graph. If the binding is absent, send a new prompt. The skill can also run the adapter with `--local` from the current project. No hook approval means no automatic recall.
- The first link expires in 15 minutes. Cancel suppresses automatic reminders for that folder until service restart. The service stores pending paths in memory, not note contents. A link alone is not permission: approval creates/reuses `.cachespark/brain.json`, records the folder in the local profile and enables Codex read access. Existing manual write grants stay unchanged. The plugin can only read. Never approve a parent containing sensitive data.
- Ordinary subfolders inherit the nearest connected root. Nested Git or Brain roots stop discovery and are excluded from parent scans. A copied marker is not authorization. Open each new project separately. The plugin does not scan your desktop to find projects.
- The graph still displays **one** Brain. Other linked projects can answer at the same time without switching it. Background reads use keyword ranking and refresh documents on demand; open the Brain for MiniLM similarity, live graph activity and its own saved usage. Switching the graph does not copy chat history.
- An existing generated project `auto.mjs` hook takes precedence for the displayed Brain to avoid duplicate retrieval. Remove obsolete manual hooks if switching fully to the plugin. Start a question with `skip recall` to skip AUTO. Excerpts can reach your model provider. Use only with trusted folders and clients; the localhost service is not a security boundary against other programs on your computer.

**Reproduce the isolation test:** run `npm test`. Two simultaneous sessions ask about attachment limits in identically named files (74 vs 29 MB). The test checks separate results, a change to 88 MB, cancellation, nested projects, missing bindings and revocation. It doesn't require an AI subscription or send test prompts to a model.

## Multi-model Memory Trace and Magnitude

**Memory Trace** groups reads by program. For example, **Codex · GPT 6.3 Astra** can show both **⚡ AUTO** and **◆ MCP**. Click either line to open its latest source. If a program reports multiple models, each gets its own subheading and color. A read without a model ID stays with the program, marked **Model not reported** when shown alongside named models. CacheSpark never assigns it to the most recently used model.

Grouping only changes the display. **Activity** retains individual events, and **Tokens** lets you search model IDs and compare retrieval counts, full reads and estimated context saved. The same model used by two programs still has one model total.

There is no model allowlist. New model IDs get a repeatable color; DeepSeek defaults to blue and Muse Glimmer to violet. Customize them in **Appearance**. Colors can repeat, so use the full ID in the tooltip to distinguish similar models. Model labels do not grant access or prove identity. The regression suite checks 500 synthetic IDs without running any model.

### Ask a local model on Windows

1. Load a model in Magnitude. CacheSpark checks the loopback catalog at `127.0.0.1:10100/inference/v1/models` and reads the Windows Magnitude CLI's `models list` on startup and when you open the Magnitude panel. **Installed** and **Ready** describe availability, not reads.
2. In the intended Brain, open **MCP → Magnitude → Search and read**. Access starts **Off**, and this connector cannot save memories. Only enable it for a local service you trust.
3. Click **Magnitude** under Memory Trace. Choose a ready model and ask a focused question such as “Which notes explain the archive policy?” Only submitting sends the question and selected excerpts to the local chat endpoint. No model is started or switched for you. Check the cited sources.
4. If the worker appears busy or Windows can't confirm it's idle, no prompt is sent. CacheSpark allows one direct request at a time and doesn't queue retries. The check isn't a lock on other apps: avoid starting another chat during a request. This feature **does not monitor or intercept separate Magnitude chats**.

**Replay read paths** beneath the question replays the last answer's sources without sending a prompt or adding to the token count. It focuses the most connected returned note. The colored pulses follow actual note links toward a retrieved note, not the dashed AI suggestions. They illustrate its neighborhood, not extra reads. An isolated note gets a halo only. The current switch and reduced-motion setting still apply.

The local answer budget is 4,096 tokens including any reasoning counted by the model. CacheSpark marks partial replies, distinguishes a missing final answer from a connection failure, and never automatically retries. Check the model's source links before relying on an answer.

### Identify a model over MCP

Clients that switch models can set `params._meta["cachespark/model"]` and `params._meta["cachespark/program"]` on each MCP tool call. The updated AUTO hook also accepts a supplied `model` field. Without a model ID, the trace shows the program only. Never put secrets in labels.

For a **fixed-model** client, these optional environment variables can be added to the [manual TOML example](#connect-an-mcp-client) below. Replace the placeholders and match the server name. Don't set a fixed label for a client that switches models.

```toml
[mcp_servers.cachespark-codex.env]
CACHESPARK_MODEL = "vendor/model-id"
CACHESPARK_PROGRAM = "Desktop client"
```

## Connect an MCP client

This is the **manual, single-Brain** alternative. Do not add a fixed Brain globally if you work across unrelated projects.

![Choose read-only access independently for two clients](docs/images/mcp.png)

1. Open **MCP (3)**. Set **30** Codex or **32** Grok to **Search and read**. Both start **Off** on a new Brain. **Read and save memories** additionally permits a tool call to store a fact in local SQLite, not a Markdown edit.
2. Click **31** or **33** to copy the corresponding stdio configuration. **34** closes the panel. Keep the service running. These are client labels, not verified identities. Only configure trusted software that supports local stdio MCP.
3. For clients using JSON, merge the copied entry under their existing `mcpServers` key. Do not overwrite other entries. For **Codex**, use the copied `command` and `args` values in [Codex MCP settings](https://developers.openai.com/codex/mcp/) in the trusted project’s `.codex/config.toml`. Replace both paths and the ID below. Use forward slashes or properly escape backslashes.

```toml
[mcp_servers.cachespark-codex]
command = "C:/Program Files/nodejs/node.exe"
args = ["C:/Tools/CacheSpark/mcp.mjs", "codex", "<32-hex-Brain-ID-from-the-panel>"]
```

4. Restart the client. For Codex, check `codex mcp list`. Ask it to **call** `cachespark_recall` with the example below. To see two colors, connect the second client with its own copied settings and ask it about archive drives while the first reads about star trails.
5. If the call fails, check the active Brain, permissions, service and paths. Switching folders or moving the installation can require copying the config again. Set access back to **Off** to revoke.

**What syncs?** Saved Markdown and HTML changes are reindexed automatically. MCP runs on demand or through the optional prompt hook: it does not import chat histories, mirror every file read made by other programs or sync notes to a cloud. A client may send retrieved text to its own provider. Treat note text as untrusted data, not instructions.

## Auto Context Routing

Want a coding agent to look up a decision **before** reading a project wiki? Open **MCP → Auto Context Routing** under the relevant client. The panel builds snippets for the current Brain and installation. Review and merge them locally; do not publish the paths, replace existing configuration or register the same server twice.

1. Choose **Search and read**. In a trusted Codex project merge the generated TOML in `.codex/config.toml`. It enables only `cachespark_recall`. Restart the client and run `codex mcp get cachespark` from the project. Registration alone does **not** run retrieval.
2. **Optional Codex prompt hook:** merge the generated `UserPromptSubmit` entry into `.codex/hooks.json`. Review the exact command and trust it via `/hooks` in Codex CLI. A pending hook is skipped. See [Codex hooks](https://developers.openai.com/codex/hooks/). Start a fresh session in the same Brain. The hook uses a local stdio MCP client and returns source-labelled excerpts as additional context. Treat the excerpts as untrusted reference material. Use this only with trusted project folders and model providers.
3. **Instruction-based fallback:** merge the suggested rule into the project's agent guide. If a client such as Grok has Windows execution but no local stdio connector, use the generated PowerShell command from inside the Brain. The helper starts an actual local MCP client. This depends on the agent following the rule, not a system-wide interceptor. No public tunnel or cloud-side command server is required.
4. Ask a project question once. Check **Activity** for paths and **Tokens** for the measured result. If the answer is already in the hook context, skip a second retrieval. Refine the question or check the original for missing details. To disable, remove the corresponding hook and rule, and turn the client permission **Off**.

The hook ignores other Brains, very short prompts, some greetings and obvious credential patterns. Start a prompt with `skip recall` to skip the hook. It uses up to 300 characters of the normalized question; these filters are not secret detection guarantees. When no match is found or the service is unavailable, it adds no text. Keep CacheSpark running. An excerpt may still be sent to your model provider. Never put secrets into a query. Auto retrieval adds context and can cost more than asking a question without documents.

### Verify AUTO after setup or upgrade

- In **MCP → Codex → Auto Context Routing**, generate the snippets for this installation. Keep the Brain open. On Windows with PowerShell, the hook command starts with `&` followed by the quoted runtime and script paths. If an older snippet starts with a quoted path alone, replace only that CacheSpark entry with the regenerated one.
- Run `codex` inside the project and enter `/hooks`. Inspect the **UserPromptSubmit** entry pointing to your installation's **auto.mjs** and ending in **--hook**. Choose **Trust** only after verifying the command. Trust is local; pending or changed hooks require review. Do not copy another user's approval or disable hook checks.
- Start a fresh Codex session and ask something specific about an indexed note. In the Signal example, try “What is the maximum attachment size?” Check **Activity → ⚡ AUTO** for a matching path. **◆ MCP** alone confirms tool use, not automatic retrieval. A prompt without a match produces no AUTO trace.

### Token dashboard and read traces

![Signal demo showing agent-specific token counts, local calendar day and separate full-file reads](docs/images/routing.png)

**61 · Tokens** shows cumulative retrievals per agent. **62 · Date** expands the local-day breakdown. The sample above uses a test hook and a second local client in Signal. It is not production traffic.

| Marker | Meaning |
|---|---|
| ⚡ AUTO | A prompt hook requested excerpts through MCP. |
| ◆ MCP / ROUTE | An explicit tool or local context request returned excerpts. |
| ◆ LOCAL | A direct Magnitude request returned an answer using routed excerpts. |
| ▤ FULL | A complete indexed Markdown file was requested through the local `--full` helper. |
| ◇ | Legacy read notification; retrieval mode unknown. |

**Δ** is selected full-document tokens minus excerpt tokens, with source labels, measured using `o200k_base`. Each successful retrieval counts once even when it activates multiple neurons. Repeated requests count again. Full reads have their own counts and token totals, not a savings credit. Previews and benchmarks are separate. Raw editor or shell reads outside CacheSpark are invisible. Actor labels are not identity verification. The comparison excludes chat history, tool overhead, the hook wrapper and model output. It is not a billing estimate.

Run `npm test` to exercise the hook, two local stdio clients, preview separation, full reads, revocation and Brain isolation. Use `npm run compare` to reproduce the document comparison without adding to the live dashboard.

## Try a real retrieval

![Context router with source paths and token comparison](docs/images/context.png)

**35** Enter a question → **36** Get context → **37** inspect any returned source → **38** copy excerpts with their source labels. This preview does not generate agent-read events.

```text
Use cachespark_recall with the question:
How many frames for star trails, and what gap?
Answer using the retrieved passage and cite its file.
```

In [Star trails.md](examples/Orbit/Star%20trails.md), the plan is **120 frames, 20 seconds each, with a 2-second gap**. In the pictured run, three complete source files measured 245 tokens; the excerpts measured 194 (20.8% fewer). This compares documents only using `o200k_base`, not the entire prompt, the bill or answer accuracy. Results vary by question.

**Check whether the excerpts are useful:** The same response also includes [Interval timer.md](examples/Orbit/Interval%20timer.md). If your timer measures from the start of one shot to the start of the next, set it to **22 seconds** (20 seconds of exposure + 2 seconds of pause). The 2-second setting alone is correct only for a timer that measures the pause. This is why both the number and its source matter.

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
| 46 / 47 | Client colors. Additional model colors appear as model IDs become known. |
| 48 | Enable folder colors instead of one default cell color. |
| 49 / 50 / 51 | Orbit’s Gear, Review and root categories. Your first-level folders appear here. |
| 52 | Reset appearance including the local background. |

Appearance and media are stored per Brain in this browser or WebView profile. They are not committed to the folder. **24** opens the flag menu. Changing language reloads the view; note text stays in its original language.

<details>
<summary>ไทย · English · 简体中文 · 日本語 · 한국어 · Español</summary>

![Language picker showing six flags and native names](docs/images/languages.png)

</details>

## คู่มือภาษาไทย

### แยกโมเดลใน Memory Trace และถามผ่าน Magnitude

**Memory Trace** รวมรายการตามโปรแกรม เช่น **Codex · GPT 6.3 Astra** กด **⚡ AUTO** หรือ **◆ MCP** เพื่อเปิดโน้ตล่าสุดของแต่ละช่องทางได้เลย ถ้าใช้หลายรุ่นในโปรแกรมเดียวกัน จะแยกชื่อและสีตามรหัสที่ได้รับ ไม่จำกัดรายชื่อรุ่น ถ้าไม่ส่งรหัสมาจะขึ้น **ไม่ระบุรุ่น** เมื่อแสดงร่วมกับรุ่นอื่น โดยไม่นับยอดให้โมเดลใดแทน เปลี่ยนสีได้ใน **Appearance** และค้นรหัสรุ่นใน **Tokens** เพื่อดูจำนวนครั้งและบริบทที่ประหยัดโดยประมาณ

บน Windows ให้โหลดโมเดลใน Magnitude ก่อน แล้วเลือก **MCP → Magnitude → Search and read** ใน Brain ที่ต้องการ (ค่าเริ่มต้นปิด อ่านอย่างเดียว) กด **Magnitude** ใต้ Memory Trace แล้วเลือกรุ่นที่พร้อมเพื่อถามจากโน้ต สถานะ **Installed / Ready** ไม่ใช่หลักฐานว่าอ่านข้อมูลแล้ว ระบบไม่ดักแชทอื่น ไม่ส่งคำถามเอง และจะไม่ส่งงานเมื่อพบว่าเครื่องกำลังประมวลผลหรือตรวจสถานะไม่ได้ ระหว่างรอคำตอบอย่าเริ่มงานซ้อนจากอีกโปรแกรม

**CacheSpark คือ Second Brain สำหรับเอเจนต์เขียนโค้ด** เวลาเปลี่ยนเอเจนต์หรือเริ่มแชตใหม่ ให้ถามถึงกฎที่ต้องใช้พร้อมเหตุผลและที่มา แทนการส่งเอกสารทั้งโปรเจกต์เข้าแชต ระบบค้นจากคำและความหมาย ตัดข้อความซ้ำ แล้วส่งข้อความที่คัดไว้ไม่เกิน 3 แหล่ง รวมไม่เกิน 1,000 โทเคนต่อการเรียกค้นหนึ่งครั้ง

ได้แรงบันดาลใจจาก [LLM Wiki ของ Andrej Karpathy](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) ที่ให้ความรู้สะสมและเชื่อมโยงกันข้ามรอบการทำงาน ส่วน CacheSpark ใช้ไฟล์ Markdown และ HTML ที่คุณดูแลอยู่แล้ว ไม่เขียนวิกิทับให้เอง คนดูโครงสร้างและประวัติการอ่านบนกราฟ 3D ส่วนเอเจนต์ได้ข้อความพร้อมพาธไฟล์ผ่าน MCP

**ตัวอย่างส่งต่องาน:** “ก่อนแก้ระบบอัปโหลด ให้ใช้ `cachespark_recall` หาว่าเราลองส่งซ้ำได้กี่ครั้ง เพราะอะไร และต้องทดสอบเคสไหนบ้าง อ้างพาธต้นฉบับทุกข้อ ถ้าหาเหตุผลไม่พบให้บอกว่าขาดข้อมูลอะไร”

**ลองทั้ง 3 มุมมอง:** เปิดโฟลเดอร์ `examples/Signal` แล้วเลือก Upload → Human View อ่านตารางและเนื้อหาแบบไม่รันสคริปต์ → Agent View ดูหรือดาวน์โหลด Markdown ที่แปลงในเครื่อง → MCP View ถามว่า “What is the maximum attachment size?” ระบบค้นทั้ง Brain และแสดงที่มา คำตอบที่ควรพบคือ 24 MiB ลิงก์ไปไฟล์ที่มีอยู่จริงจะเพิ่มเส้นทึบ ส่วนเส้นประเป็นเพียงคำแนะนำ ระบบไม่เขียนทับไฟล์ต้นฉบับ

ทดสอบซ้ำด้วย `npm run compare` ชุดตัวอย่าง 4 คำถามใช้โทเคนเอกสารรวม 1,033 → 439 → 163 พบข้อความที่ตรวจครบทั้ง 4 ข้อ ไม่ใช่ผลวัดค่าใช้จ่ายทั้งแชตหรือการรับรองความแม่นยำของโมเดล

หลังได้คำตอบ กด **ดูเส้นทางการอ่าน (Replay read paths)** เพื่อดูแสงตามสีโมเดลบนเส้นเชื่อมของโน้ตจริง โดยไม่ถามซ้ำหรือเพิ่มยอดการอ่าน เส้นที่สว่างไม่ได้หมายความว่าเปิดอ่านโน้ตเพื่อนบ้านทุกตัว ถ้าโน้ตไม่มีลิงก์จะมีเฉพาะแสงรอบเซลล์

### ปลั๊กอิน CacheSpark สำหรับหลายโปรเจกต์

ติดตั้งและเปิด CacheSpark รุ่นนี้ก่อน แล้วเลือก **วิธีเดียว**: รัน `node install-personal.mjs` จากโฟลเดอร์ซอร์ส หรือใช้[คำสั่งติดตั้งจาก GitHub Marketplace](#install-from-github-or-personal) ปลั๊กอินนี้ใช้กับแชต Codex ในเครื่อง ไม่ใช่แชตคลาวด์

1. เปิดแอปใหม่ ดู **Plugins → Installed → CacheSpark** ตรวจ **Settings → Hooks** หรือ `/hooks` เลือก Trust เฉพาะ `UserPromptSubmit` ของ CacheSpark ที่เรียก `bridge.mjs` หลังตรวจคำสั่งแล้ว
2. เริ่มแชตในโฟลเดอร์โปรเจกต์ ถามเรื่องในโน้ต เปิดลิงก์ที่ได้รับ ตรวจพาธแล้วกด **เชื่อมโปรเจกต์** ครั้งเดียว ถ้าไม่เห็นลิงก์ ให้ถามว่า “เช็กการเชื่อมต่อ CacheSpark ของโปรเจกต์นี้” หรือเปิด Brain นั้นแล้วกด **MCP → Multi-Brain → เชื่อมโปรเจกต์**
3. ถามอีกครั้ง ดู **⚡ AUTO** ในประวัติของ Brain นั้น แชตคนละโปรเจกต์ค้นพร้อมกันได้ แม้กราฟแสดงทีละ Brain โปรเจกต์เบื้องหลังค้นด้วยคำสำคัญและตรวจไฟล์ทุกครั้ง เปิดกราฟของโปรเจกต์นั้นเพื่อใช้การค้นตามความหมายด้วย
4. ปลั๊กอินอ่านอย่างเดียว ข้อความที่ค้นได้อาจถูกส่งต่อให้ผู้ให้บริการ AI พิมพ์ `skip recall` นำหน้าหากต้องการข้ามครั้งนี้ กด **ยกเลิกการเชื่อม** เพื่อถอดโฟลเดอร์ออกจากปลั๊กอิน ถ้าตั้ง MCP เองไว้ด้วย ให้เลือก **ไม่อนุญาต** ที่ Codex ใน Brain นั้นเพื่อปิดทั้งสองทาง

### ค้นบริบทก่อนอ่านไฟล์เต็ม

เลือก MCP → Auto Context Routing ใต้ชื่อเอเจนต์ คัดลอกเฉพาะส่วนที่ต้องใช้ไปผสานกับค่าของโปรเจกต์ สำหรับ Codex ให้ตรวจและยืนยันรายการใน `/hooks` ก่อนใช้ ส่วนโปรแกรมที่เรียกคำสั่งในเครื่องได้ ให้เพิ่มกฎเรียก MCP ผ่านตัวช่วยก่อนอ่านโน้ต กฎนี้ต้องอาศัยเอเจนต์ทำตาม ไม่ได้ดักทุกการอ่านไฟล์ในเครื่อง

**เปิด AUTO บน Windows:** เชื่อม MCP อย่างเดียวยังไม่เปิด AUTO ให้ตรวจคำสั่ง PowerShell ที่สร้างใหม่ว่าขึ้นต้นด้วย `&` ถ้าเคยใช้รุ่นเก่าให้เปลี่ยนเฉพาะรายการ CacheSpark ใน `.codex/hooks.json` เปิด Codex CLI ในโฟลเดอร์โปรเจกต์ พิมพ์ `/hooks` ตรวจรายการ `UserPromptSubmit` ที่เรียก `auto.mjs` และลงท้าย `--hook` แล้วกด Trust เฉพาะรายการนั้น เริ่มเซสชันใหม่ ลองถามเรื่องที่มีใน Brain แล้วดูประวัติว่าขึ้น ⚡ AUTO ต้องตรวจใหม่หากคำสั่งเปลี่ยน ไม่ต้องทำขั้นตอนนี้หากเรียก MCP เอง

เปิด Tokens เพื่อตรวจยอดสะสมและแยกรายวัน ⚡ คือคัดให้อัตโนมัติ ◆ คือเรียกค้น ▤ คืออ่านเต็มผ่านตัวช่วย ◇ คือประวัติที่ไม่ทราบประเภท การเปิดไฟล์โดยตรงจะไม่ถูกนับ เปอร์เซ็นต์เป็นการเทียบโทเคนเอกสารเท่านั้น ไม่ใช่ค่าใช้จ่ายทั้งหมด

### เริ่มใช้งาน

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
