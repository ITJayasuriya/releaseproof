import { useState } from "react";
import type { verifyAxePacket } from "../evidence/axe-packet.ts";
import type { AxeObservation } from "../evidence/axe.ts";

type Comparison = Awaited<ReturnType<typeof verifyAxePacket>>["comparison"];
const labels = {
  newly_observed: "Newly observed",
  resolved_observation: "Resolved observation",
  persistent: "Persistent",
  unknown: "Unknown",
};
const reasons = {
  incomplete_node: "A node needs manual review.",
  rule_not_reported: "The other report does not include this rule.",
  rule_incomplete: "The other report has incomplete rule coverage.",
};
function Observation({ node }: { node: AxeObservation | null }) {
  return node ? (
    <>
      <p>
        {node.outcome === "violations"
          ? "Violation observed"
          : node.outcome === "passes"
            ? "Passing node observed"
            : "Manual review needed"}{" "}
        · Impact: {node.impact ?? "unknown"}
      </p>
      <p>
        <bdi>{node.description}</bdi>
      </p>
      <p>
        <bdi>{node.help}</bdi>
      </p>
    </>
  ) : (
    <p>No matching node reported. Absence alone is not a passing node.</p>
  );
}
export function AxeSummary({ comparison }: { comparison: Comparison }) {
  const [filter, setFilter] = useState("all");
  const comparable = comparison.status === "observations";
  const visible = comparable
    ? comparison.findings.filter(
        (finding) => filter === "all" || finding.lifecycle === filter,
      )
    : [];
  return (
    <>
      <section className="provenance" aria-labelledby="axe-provenance">
        <h2 id="axe-provenance">Accessibility evidence provenance</h2>
        <p>
          Caller-declared metadata · raw bytes verified. Hashes do not
          independently verify measurements or metadata.
        </p>
        <p className="status">
          {comparable
            ? "Scenario, environment and audit scope match"
            : `Not comparable — ${comparison.reason} mismatch`}
        </p>
        <div className="pair">
          {(["baseline", "candidate"] as const).map((side) => {
            const context = comparison[`${side}Context`];
            return (
              <div key={side}>
                <h3>{side === "baseline" ? "Baseline" : "Candidate"}</h3>
                <code>{context.revision}</code>
                <p>
                  <bdi>{context.scenario.routeLabel}</bdi> ·{" "}
                  <bdi>{context.scenario.state}</bdi>
                </p>
                <p>
                  axe-core {comparison[side].toolVersion} ·{" "}
                  {comparison[side].collectedAt}
                </p>
                <details>
                  <summary>Environment and audit scope</summary>
                  <dl>
                    {Object.entries(context.environment).map(([key, value]) => (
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
                    ))}
                  </dl>
                  <p>
                    Scope fingerprint <code>{context.scopeFingerprint}</code>
                  </p>
                </details>
                <details>
                  <summary>Reported rule coverage</summary>
                  <ul>
                    {comparison[side].rules.map((rule) => (
                      <li key={`${rule.ruleId}-${rule.outcome}`}>
                        <bdi>{rule.ruleId}</bdi>: {rule.outcome}
                      </li>
                    ))}
                  </ul>
                  {!comparison[side].rules.length && <p>No rules reported.</p>}
                </details>
              </div>
            );
          })}
        </div>
      </section>
      <section aria-labelledby="axe-findings">
        <h2 id="axe-findings">Accessibility observations</h2>
        <p>
          Exact rule and target matching only. DOM changes can make an existing
          issue appear new. Resolved observations are not proof of a complete
          audit or WCAG conformance.
        </p>
        {comparison.status === "not_comparable" ? (
          <>
            <p className="notice">
              Lifecycle counts withheld. Review the raw observations separately;
              these audits cannot establish newly observed or resolved findings.
            </p>
            <div className="pair">
              {(["baseline", "candidate"] as const).map((side) => (
                <div key={side}>
                  <h3>
                    {side === "baseline"
                      ? "Baseline observations"
                      : "Candidate observations"}
                  </h3>
                  <p>
                    {comparison[side].observations.length} reported nodes,
                    including passing nodes.
                  </p>
                  <details>
                    <summary>Inspect {side} nodes</summary>
                    <ul>
                      {comparison[side].observations.map((node, index) => (
                        <li key={index}>
                          <bdi>{node.ruleId}</bdi> ·{" "}
                          <code>{JSON.stringify(node.target)}</code>
                          <Observation node={node} />
                        </li>
                      ))}
                    </ul>
                  </details>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <dl className="finding-counts">
              {Object.entries(labels).map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>
                    {
                      comparison.findings.filter((f) => f.lifecycle === key)
                        .length
                    }
                  </dd>
                </div>
              ))}
            </dl>
            <label htmlFor="finding-lifecycle">Observation lifecycle</label>
            <select
              id="finding-lifecycle"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">All observations</option>
              {Object.entries(labels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <p role="status">
              {visible.length}{" "}
              {visible.length === 1 ? "observation" : "observations"} shown
            </p>
            {visible.map((finding) => (
              <article className="metric finding" key={finding.key}>
                <div className="metric-heading">
                  <h3>
                    <bdi>{finding.ruleId}</bdi>
                  </h3>
                  <span className="status">{labels[finding.lifecycle]}</span>
                </div>
                <p className="revision-strip">
                  Baseline {comparison.baselineContext.revision.slice(0, 8)} →
                  Candidate {comparison.candidateContext.revision.slice(0, 8)}
                </p>
                <p>
                  Target path (frame and shadow boundaries preserved):{" "}
                  <code>{JSON.stringify(finding.target)}</code>
                </p>
                {finding.reason && <p>{reasons[finding.reason]}</p>}
                <details>
                  <summary>Inspect baseline and candidate observation</summary>
                  <div className="pair">
                    <div>
                      <h4>Baseline</h4>
                      <Observation node={finding.baseline} />
                    </div>
                    <div>
                      <h4>Candidate</h4>
                      <Observation node={finding.candidate} />
                    </div>
                  </div>
                </details>
              </article>
            ))}
            {!comparison.findings.length && (
              <p>
                No failing or incomplete nodes observed in these reports. This
                is not release approval; inspect reported rule coverage above.
              </p>
            )}
          </>
        )}
      </section>
      <aside className="notice">
        <h2>Evidence outside this axe packet</h2>
        <p>
          Lab metrics, screenshots and review annotations are unavailable in
          this standalone packet.
        </p>
      </aside>
    </>
  );
}
