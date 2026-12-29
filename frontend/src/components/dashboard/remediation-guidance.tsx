import type { AffectedVersion } from "@/lib/api";

interface RemediationGuidanceProps {
  vulnerabilityId: string;
  packageName: string;
  ecosystem: string;
  currentVersion: string;
  affectedVersions: AffectedVersion[] | null | undefined;
}

export function RemediationGuidance({
  vulnerabilityId,
  packageName,
  ecosystem,
  currentVersion,
  affectedVersions,
}: RemediationGuidanceProps) {
  const ranges = affectedVersions ?? [];
  const fixedRanges = ranges.filter((range) => range.fixed_version);

  return (
    <section className="rounded-lg border border-primary/20 bg-primary/5 p-3">
      <h4 className="text-xs font-semibold text-foreground">What to do</h4>
      <p className="mt-1 text-xs leading-5 text-muted">
        {packageName} {currentVersion} was reported affected by {vulnerabilityId}.
        {fixedRanges.length > 0
          ? " OSV lists these fixed-version boundaries for the affected ranges:"
          : " OSV does not list a fixed version for the affected ranges. Review the advisory references for maintainer guidance."}
      </p>
      {fixedRanges.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs text-foreground">
          {fixedRanges.map((range, index) => (
            <li key={`${range.introduced_version ?? "unknown"}-${range.fixed_version}-${index}`}>
              {range.introduced_version
                ? `Affected from ${range.introduced_version}; `
                : "Affected range; "}
              <span className="font-semibold">fixed in {range.fixed_version}</span>
              {range.last_affected_version
                ? ` (last affected: ${range.last_affected_version})`
                : ""}
              {range.limit_version ? ` (range ends before ${range.limit_version})` : ""}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[11px] leading-5 text-muted">
        {fixedRanges.length > 0
          ? `Update ${ecosystem} package ${packageName} to a fixed version that matches your release line, regenerate the lockfile, then rescan. Check compatibility and the advisory before upgrading.`
          : "No fixed release is listed in the available advisory data. Review the linked advisory and rescan after the maintainer publishes a fix."}
      </p>
    </section>
  );
}
