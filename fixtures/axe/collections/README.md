# Synthetic axe collections

Original MIT test data; invented revisions, timestamps, scope and observations.
These reports were not measured against a real page. Only the supported adapter
subset is represented. Rule descriptions are illustrative; do not use this sample
as audit-engine output or a conformance claim.

Paired outcomes: `button-name` persists; `label` is newly observed; `image-alt` is
a resolved observation; `color-contrast` remains unknown/manual review. Both sides
declare the same environment and audit scope. The counterpart inapplicable rule
provides rule coverage; absence of a target does not prove an individual fix.

Generate into a fresh output directory from the repository root:

```sh
npm run cli -- build-axe --baseline fixtures/axe/collections/baseline --candidate fixtures/axe/collections/candidate --out /tmp/releaseproof-axe-example
```

The committed `fixtures/packets/axe` was built with that command's inputs. It is
loaded lazily and verified using the same importer as local files. Never reformat
hash-bound packet assets. Changing a source report requires updating its SHA-256
in the collection and rebuilding the packet into a fresh output directory.
