import { useRef, useState } from "react";
import { importPacket } from "./import-packet.ts";
import { syntheticFiles } from "./sample.ts";
import { AxeSummary } from "./AxeSummary.tsx";
import { Summary } from "./Summary.tsx";

type Loaded = Awaited<ReturnType<typeof importPacket>>;
export function App() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  async function open(files: File[] | "sample" | "axe-sample") {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    setLoaded(null);
    try {
      const result = await importPacket(
        typeof files === "string"
          ? await syntheticFiles(files === "sample" ? "lab" : "axe")
          : files,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        setLoaded(result);
        requestAnimationFrame(() => heading.current?.focus());
      }
    } catch {
      if (!controller.signal.aborted)
        setError(
          "Packet rejected. Select packet.json and every JSON file in its assets folder. Version, size, hashes and normalized evidence must be valid.",
        );
    } finally {
      if (active.current === controller) {
        setBusy(false);
        active.current = null;
      }
    }
  }
  return (
    <>
      <a className="skip" href="#content">
        Skip to evidence
      </a>
      <header>
        <a href="./" className="brand">
          ReleaseProof
        </a>
        <span>Evidence desk · development alpha</span>
        <a href="https://github.com/ITJayasuriya/releaseproof">
          Source and compatibility
        </a>
      </header>
      <main id="content">
        <div className="page-heading">
          <p className="eyebrow">Local frontend regression review</p>
          <h1 ref={heading} tabIndex={-1}>
            {loaded ? "Review the evidence" : "Bring the evidence together"}
          </h1>
          <p>
            Inspect baseline and candidate measurements with their provenance.
            Every comparison keeps uncertainty visible.
          </p>
        </div>
        <section className="import" aria-labelledby="import-heading">
          <h2 id="import-heading">Open an evidence packet</h2>
          <p>
            Select packet.json and its content-addressed JSON assets together.
            Files stay in this browser session; nothing is uploaded or saved.
          </p>
          <button disabled={busy} onClick={() => void open("sample")}>
            Open synthetic sample
          </button>
          <button disabled={busy} onClick={() => void open("axe-sample")}>
            Open synthetic axe sample
          </button>
          <p>
            The bundled sample uses invented revisions and measurements for
            demonstration.
          </p>
          <label htmlFor="packet-directory">Packet directory</label>
          <input
            id="packet-directory"
            type="file"
            {...{ webkitdirectory: "" }}
            multiple
            disabled={busy}
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              if (files.length) void open(files);
            }}
          />
          <p>Or select loose files across the packet and assets folders.</p>
          <label htmlFor="packet-files">Packet files (maximum 100 MiB)</label>
          <input
            id="packet-files"
            type="file"
            accept=".json,application/json"
            multiple
            disabled={busy}
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              if (files.length) void open(files);
            }}
          />
          {busy && (
            <button
              onClick={() => {
                active.current?.abort();
                active.current = null;
                setBusy(false);
              }}
            >
              Cancel import
            </button>
          )}
          {loaded && (
            <button
              onClick={() => {
                setLoaded(null);
                setError("");
              }}
            >
              Clear packet
            </button>
          )}
          <p role="status">
            {busy
              ? "Verifying raw evidence…"
              : loaded
                ? "Packet verified. Summary ready."
                : "No packet loaded."}
          </p>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </section>
        {loaded ? (
          <>
            <p className="packet-id">
              Packet SHA-256 <code>{loaded.packetId}</code>
            </p>
            {loaded.kind === "lab" ? (
              <Summary packet={loaded.packet} />
            ) : (
              <AxeSummary
                key={loaded.packetId}
                comparison={loaded.comparison}
              />
            )}
          </>
        ) : (
          <section>
            <h2>Evidence before judgment</h2>
            <p>
              This alpha accepts ReleaseProof lab and axe packets from the
              development CLI. It supports Lighthouse 13.6.0 LCP, CLS and lab
              TBT, plus axe-core 4.14.1 observations. Screenshots and review
              annotations are still being built.
            </p>
            <p>
              Use the documented synthetic collections to create a packet.
              Unsupported, incomplete and mismatched evidence never implies a
              safe release.
            </p>
          </section>
        )}
      </main>
      <footer>
        ReleaseProof · Local review, explicit uncertainty · Development build{" "}
        {import.meta.env.VITE_BUILD_SHA ?? "local"}
      </footer>
    </>
  );
}
