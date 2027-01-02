# The playground

[← Back to README](../README.md)

A full editor for building things: where its files live, where they come from, and how they run.

---

## How files are stored

A playground's files live as a single JSON blob — a `TemplateFolder` tree — in the `TemplateFile` collection:

```ts
type TemplateFile   = { filename: string; fileExtension: string; content: string }
type TemplateFolder = { folderName: string; items: (TemplateFile | TemplateFolder)[] }
```

This denormalised shape means opening a playground is one query rather than a tree of joins, and the whole tree can be handed to a WebContainer in one go.

> [!NOTE]
> The trade-off: a single file edit rewrites the whole document. Fine at playground scale, wrong for a real filesystem.

## Where the files come from

Two sources produce an identical tree, so everything downstream is unaware of the origin:

```mermaid
flowchart LR
    subgraph sources["Origin"]
        T["Template<br/>REACT · NEXTJS · VUE<br/>ANGULAR · EXPRESS · HONO"]
        G["GitHub repo URL"]
    end

    T --> TR["/api/template/[id]<br/><i>scans disk</i>"]
    G --> GR["/api/github-import<br/><i>fetches tree + blobs</i>"]

    TR --> Tree["TemplateFolder JSON"]
    GR --> Tree

    Tree --> DB[("TemplateFile<br/>in MongoDB")]
    Tree --> Mount["Mounted into<br/>WebContainer"]
    Tree --> Explorer["File explorer<br/>+ Monaco tabs"]

    classDef red fill:#d92d33,stroke:#d92d33,color:#ffffff
    classDef green fill:#15803d,stroke:#15803d,color:#ffffff
    classDef dark fill:#27272a,stroke:#71717a,color:#ffffff
    classDef now fill:#eab308,stroke:#eab308,color:#000000
    class T,G red
    class TR,GR,Tree dark
    class DB,Mount,Explorer green
```

Client-side, [`useFileExplorer`](../features/playground/hooks/useFileExplorer.ts) (Zustand) owns the file tree, open tabs, the active file, and unsaved-change flags. Files are identified by their path from the project root, never by name alone.

## Editing and running

```mermaid
sequenceDiagram
    actor You
    participant M as Monaco
    participant Z as Zustand store
    participant W as WebContainer
    participant S as Server Action
    participant DB as MongoDB

    You->>M: type
    M->>Z: updateFileContent()
    Z-->>M: tab marked unsaved ●

    You->>M: Ctrl+S
    M->>S: SaveUpdatedCode()
    S->>DB: upsert TemplateFile
    S->>W: writeFileSync(path, content)
    W-->>You: dev server hot-reloads preview

    Note over W: npm install and dev servers<br/>run inside the browser tab
```

> [!IMPORTANT]
> WebContainers require **cross-origin isolation**. [`next.config.ts`](../next.config.ts) sets `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy` on every route. The COEP value lives in [`coep.ts`](../features/webContainers/coep.ts) so the header and client agree on one value — it is `require-corp`, because `credentialless` is Chromium-only and breaks Firefox and Safari. Remove these headers and the preview stops working entirely.

---

## Related

- [AI integration](ai-integration.md)
- [Architecture](architecture.md)
