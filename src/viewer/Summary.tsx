import { compareMetric } from "../evidence/compare.ts";
import { metricKeySchema } from "../evidence/schema.ts";
import type { LabPacket } from "../evidence/packet-schema.ts";

const names = {
  lcp: "Largest contentful paint",
  cls: "Cumulative layout shift",
  tbt: "Total blocking time (lab)",
};
const reasons = {
  scenario_mismatch: "Scenario mismatch — delta withheld",
  environment_mismatch: "Environment mismatch — delta withheld",
  missing_metric: "Missing measurements — delta withheld",
  insufficient_samples: "Fewer than five samples per revision — delta withheld",
  numeric_range: "Numeric range exceeded — delta withheld",
};
const number = (value: number) =>
  new Intl.NumberFormat("en", { maximumSignificantDigits: 6 }).format(value);

export function Summary({ packet }: { packet: LabPacket }) {
  return (
    <>
      <section className="provenance" aria-labelledby="provenance-heading">
        <h2 id="provenance-heading">Evidence provenance</h2>
        <p>
          Caller-declared metadata · raw bytes and normalized values verified.
          Hashes do not independently verify measurements or metadata.
        </p>
        <div className="pair">
          {(["baseline", "candidate"] as const).map((side) => (
            <div key={side}>
              <h3>{side === "baseline" ? "Baseline" : "Candidate"}</h3>
              <code>{packet[side].run.revision}</code>
              <p>
                <bdi>{packet[side].run.scenario.routeLabel}</bdi> ·{" "}
                <bdi>{packet[side].run.scenario.state}</bdi>
              </p>
              <details>
                <summary>Environment and source details</summary>
                <dl>
                  {Object.entries(packet[side].run.environment).map(
                    ([key, value]) => (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>
                          <bdi>
                            {typeof value === "object"
                              ? `${value.width} × ${value.height} @ ${value.deviceScaleFactor}`
                              : value}
                          </bdi>
                        </dd>
                      </div>
                    ),
                  )}
                </dl>
                <p>
                  Collection hash <code>{packet[side].collectionSha256}</code>
                </p>
              </details>
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="metrics-heading">
        <h2 id="metrics-heading">Lab metric comparison</h2>
        <p>
          Five complete, comparable samples per revision are required for an
          informational delta. These are lab observations, not release approval.
          Lab TBT is not field INP.
        </p>
        {metricKeySchema.options.map((key) => {
          const result = compareMetric(
            packet.baseline.run,
            packet.candidate.run,
            key,
          );
          return (
            <article className="metric" key={key}>
              <div className="metric-heading">
                <h3>{names[key]}</h3>
                <span className="status">
                  {result.status === "informational"
                    ? "Informational"
                    : result.status === "not_comparable"
                      ? "Not comparable"
                      : "Incomplete"}
                </span>
              </div>
              <p className="verdict">
                {result.status === "informational"
                  ? `Median delta: ${number(result.delta)} ${result.unit} · ${result.percent === null ? "percentage not defined (zero baseline)" : `${number(result.percent)}%`}`
                  : reasons[result.reason]}
              </p>
              <p className="revision-strip">
                Baseline {packet.baseline.run.revision.slice(0, 8)} → Candidate{" "}
                {packet.candidate.run.revision.slice(0, 8)}
              </p>
              <div className="pair">
                {(["baseline", "candidate"] as const).map((side) => {
                  const stats = result[side];
                  return (
                    <div key={side}>
                      <h4>{side === "baseline" ? "Baseline" : "Candidate"}</h4>
                      <p className="value">
                        {stats ? number(stats.median) : "Unavailable"}{" "}
                        <small>{result.unit}</small>
                      </p>
                      <p>
                        {stats
                          ? `Range ${number(stats.min)}–${number(stats.max)} · ${stats.samples.length} measured`
                          : "No numeric samples"}
                      </p>
                    </div>
                  );
                })}
              </div>
              <details>
                <summary>Inspect raw samples for {key.toUpperCase()}</summary>
                <div
                  className="table-scroll"
                  tabIndex={0}
                  role="region"
                  aria-label={`${key.toUpperCase()} samples`}
                >
                  <table>
                    <caption>Individual measurements · {result.unit}</caption>
                    <thead>
                      <tr>
                        <th scope="col">Revision</th>
                        <th scope="col">Source</th>
                        <th scope="col">Collected at</th>
                        <th scope="col">Value ({result.unit})</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(["baseline", "candidate"] as const).flatMap((side) =>
                        packet[side].run.samples.map((sample) => (
                          <tr key={`${side}-${sample.sourceId}`}>
                            <th scope="row">{side}</th>
                            <td>
                              <bdi>{sample.sourceId}</bdi>
                            </td>
                            <td>{sample.collectedAt}</td>
                            <td>
                              {sample.metrics[key] === undefined
                                ? `Unavailable: ${packet[side].reports.find((report) => report.sourceId === sample.sourceId)?.unavailable[key] ?? "absent"}`
                                : number(sample.metrics[key])}
                            </td>
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </div>
              </details>
            </article>
          );
        })}
      </section>
      <aside className="notice">
        <h2>Evidence outside this lab packet</h2>
        <p>
          Accessibility and screenshot evidence are unsupported in this packet
          version. No finding counts or visual conclusions are available.
        </p>
      </aside>
    </>
  );
}
