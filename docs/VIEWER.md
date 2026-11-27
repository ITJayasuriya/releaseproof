# Lab viewer alpha

Run `npm ci`, `npm run dev`, then open the printed localhost URL. Choose **Open
synthetic sample** to inspect an invented baseline/candidate comparison. These
values are engineering fixtures, not real performance measurements or proof of
user demand. LCP changes by 250 ms; CLS is unchanged; TBT is zero with an undefined
percentage. Accessibility and screenshot evidence are explicitly unsupported.

## Review your own lab packet

1. Generate a packet using the commands in [COLLECTIONS.md](COLLECTIONS.md).
2. Select the output with **Packet directory**. If the browser cannot select a
   directory, use **Packet files** to select `packet.json` and every JSON asset
   together (multi-select across both folders using the operating system picker).
3. Read both revisions and expand environment details. Hash checks bind the bytes,
   not the truth of caller-supplied revision or environment labels.
4. Inspect the raw sample disclosure for each metric. Five complete samples per
   revision and matching scenario/environment are required for informational
   deltas. Mismatched/partial evidence retains raw values and withholds deltas.
5. Choose **Clear packet** to remove the current session's evidence. Reloading
   also clears it. Persistence, review annotations and exports are not implemented
   yet. Importing a new packet clears the previous summary before validation;
   rejected inputs cannot leave a stale successful result visible.

Files are read locally, not uploaded, executed or opened as HTML. The viewer
only looks up generated SHA-256 JSON names, ignoring raw collection paths. It
verifies every referenced asset, reruns the supported Lighthouse adapter and
compares the reconstructed data with the normalized packet. Missing, altered or
unsupported evidence is rejected. Arbitrary packet URLs and ZIPs are not accepted.

The picker rejects more than 203 files, duplicate names, JSON above 20 MiB and
selections above 100 MiB before reading. JSON nesting is capped at 64 levels and
UTF-8 must be valid. Cancel stops between file reads/verification steps; it cannot
interrupt a currently running synchronous JSON parse. Large-packet responsiveness
and peak memory still need profiling before claiming the v1 performance gate.
Import works offline after the application is loaded; this is not an installed
PWA or a guarantee that a cold offline reload works.

## Verification

`npm run test:e2e:local` exercises Chromium/WebKit on this Mac. Linux CI additionally
runs Firefox. Tests build packets through the Node CLI, inspect samples, verify
focus, check axe and mobile overflow, import offline, reject tampered evidence,
recover, clear, open the sample and import directories. Valid environment mismatch
and four-sample packets explicitly withhold all deltas. Axe does not replace
manual assistive-technology testing.

The bundled sample under `fixtures/packets/lab` is generated from the synthetic
collections using the development CLI. Preserve its bytes: asset filenames bind
hashes. To regenerate, use a new output directory and compare it before replacing
the checked-in sample. A built-in-sample browser test detects drift/corruption.

Serve production builds over HTTP(S), using `npm run build` / `npm run preview`.
No `file://` fetch promise is made. A deployment build sets `VITE_BUILD_SHA` to its
actual source revision and verifies the footer after publication. Source and
measurement provenance are separate concepts.
