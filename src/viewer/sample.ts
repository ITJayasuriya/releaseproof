// These build-time fixtures are synthetic and pass the same verifier as local files.
export async function syntheticFiles() {
  const assets = import.meta.glob<string>(
    "../../fixtures/packets/lab/**/*.json",
    { query: "?raw", import: "default" },
  );
  return Promise.all(
    Object.entries(assets).map(
      async ([path, load]) =>
        new File([await load()], path.split("/").at(-1)!, {
          type: "application/json",
        }),
    ),
  );
}
