import { SubNav } from "@/components/ui/sub-nav";

/**
 * The Program area's tabs. Overview, Goals, Pipeline drawings and Snapshot
 * stay separate routes; this only says they belong together. The header's
 * "Program" link is already active on all of them.
 */
const PROGRAM_NAV = [
  { href: "/dashboard", label: "Overview" },
  { href: "/goals", label: "Goals" },
  { href: "/graphs", label: "Pipeline drawings" },
  { href: "/snapshot", label: "Snapshot" },
];

export function ProgramNav() {
  return <SubNav label="Program" items={PROGRAM_NAV} />;
}
