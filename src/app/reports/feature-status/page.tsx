"use client";

import { useEffect, useMemo, useState } from "react";

type Effort = {
  size: "Small" | "Medium" | "Large";
  estimate: string;
};

type Item = {
  id: string;
  name: string;
  category: string;
  type: "feature" | "page" | "api";
  description: string;
  status: "Not Started" | "In Progress" | "Blocked" | "Completed";
  completionPercent: number;
  lastUpdated: string;
  priority: "High" | "Medium" | "Low";
  businessImpact: string;
  targetTimeline: string;
  effort: Effort;
  complexity: "Simple" | "Moderate" | "Complex";
  skills: string[];
  dependencies: string[];
  blockers: string[];
  owner: string;
  team: string;
  nextSteps: string[];
  approach: string;
  approvals: string[];
};

type Dataset = {
  version: string;
  generatedAt: string;
  items: Item[];
};

type SortKey = keyof Item | "completionPercent" | "lastUpdated";

export default function FeatureStatusReportPage() {
  const [data, setData] = useState<Dataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [complexityFilter, setComplexityFilter] = useState<string>("");
  const [effortFilter, setEffortFilter] = useState<string>("");
  const [teamFilter, setTeamFilter] = useState<string>("");
  const [textQuery, setTextQuery] = useState<string>("");

  const [sortKey, setSortKey] = useState<SortKey>("priority");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch("/data/feature-status.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load dataset: ${res.status}`);
        return res.json();
      })
      .then((json: Dataset) => {
        if (mounted) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((e: Error) => {
        if (mounted) {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const items = useMemo(() => data?.items ?? [], [data]);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (statusFilter && it.status !== statusFilter) return false;
      if (priorityFilter && it.priority !== priorityFilter) return false;
      if (complexityFilter && it.complexity !== complexityFilter) return false;
      if (effortFilter && it.effort.size !== effortFilter) return false;
      if (teamFilter && it.team !== teamFilter) return false;
      if (textQuery) {
        const q = textQuery.toLowerCase();
        const pool = [
          it.name,
          it.category,
          it.type,
          it.description,
          it.businessImpact,
          it.owner,
          it.team,
          it.approach,
          it.targetTimeline,
          it.skills.join(" "),
          it.dependencies.join(" "),
          it.blockers.join(" "),
          it.nextSteps.join(" ")
        ].join(" ").toLowerCase();
        if (!pool.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, priorityFilter, complexityFilter, effortFilter, teamFilter, textQuery]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      const valA = a[sortKey as keyof Item] as unknown;
      const valB = b[sortKey as keyof Item] as unknown;
      if (sortKey === "completionPercent") {
        return dir * ((a.completionPercent ?? 0) - (b.completionPercent ?? 0));
      }
      if (sortKey === "lastUpdated") {
        return dir * (new Date(a.lastUpdated).getTime() - new Date(b.lastUpdated).getTime());
      }
      if (typeof valA === "string" && typeof valB === "string") {
        return dir * valA.localeCompare(valB);
      }
      return 0;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  function setSort(nextKey: SortKey) {
    if (nextKey === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(nextKey);
      setSortDir("asc");
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Feature Status Report</h1>
        <p className="mt-3 text-sm text-gray-600">Loading dataset…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Feature Status Report</h1>
        <p className="mt-3 text-sm text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Feature Status Report</h1>
        <p className="mt-2 text-sm text-gray-600">
          Version {data?.version} • Last generated {new Date(data!.generatedAt).toLocaleString()}
        </p>
      </header>

      <section>
        <h2 className="text-xl font-semibold">Filters</h2>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <select className="border rounded px-2 py-2" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Status: All</option>
            <option>Not Started</option>
            <option>In Progress</option>
            <option>Blocked</option>
            <option>Completed</option>
          </select>
          <select className="border rounded px-2 py-2" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">Priority: All</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
          <select className="border rounded px-2 py-2" value={complexityFilter} onChange={(e) => setComplexityFilter(e.target.value)}>
            <option value="">Complexity: All</option>
            <option>Simple</option>
            <option>Moderate</option>
            <option>Complex</option>
          </select>
          <select className="border rounded px-2 py-2" value={effortFilter} onChange={(e) => setEffortFilter(e.target.value)}>
            <option value="">Effort: All</option>
            <option>Small</option>
            <option>Medium</option>
            <option>Large</option>
          </select>
          <select className="border rounded px-2 py-2" value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}>
            <option value="">Team: All</option>
            <option>Frontend</option>
            <option>Backend</option>
            <option>Frontend/Backend</option>
            <option>Ops/Frontend</option>
            <option>Platform</option>
          </select>
          <input
            className="border rounded px-2 py-2"
            placeholder="Search by name, description, skills…"
            value={textQuery}
            onChange={(e) => setTextQuery(e.target.value)}
          />
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Feature Inventory</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full border text-sm">
            <thead className="bg-gray-50">
              <tr>
                <Th label="Name" onClick={() => setSort("name")} active={sortKey === "name"} dir={sortDir} />
                <Th label="Type" onClick={() => setSort("type")} active={sortKey === "type"} dir={sortDir} />
                <Th label="Category" onClick={() => setSort("category")} active={sortKey === "category"} dir={sortDir} />
                <Th label="Status" onClick={() => setSort("status")} active={sortKey === "status"} dir={sortDir} />
                <Th label="%" onClick={() => setSort("completionPercent")} active={sortKey === "completionPercent"} dir={sortDir} />
                <Th label="Priority" onClick={() => setSort("priority")} active={sortKey === "priority"} dir={sortDir} />
                <Th label="Complexity" onClick={() => setSort("complexity")} active={sortKey === "complexity"} dir={sortDir} />
                <Th label="Effort" onClick={() => setSort("effort")} active={sortKey === "effort"} dir={sortDir} />
                <Th label="Owner" onClick={() => setSort("owner")} active={sortKey === "owner"} dir={sortDir} />
                <Th label="Team" onClick={() => setSort("team")} active={sortKey === "team"} dir={sortDir} />
                <Th label="Updated" onClick={() => setSort("lastUpdated")} active={sortKey === "lastUpdated"} dir={sortDir} />
              </tr>
            </thead>
            <tbody>
              {sorted.map((it) => (
                <tr key={it.id} className="border-t hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">{it.name}</td>
                  <td className="px-3 py-2">{it.type}</td>
                  <td className="px-3 py-2">{it.category}</td>
                  <td className="px-3 py-2">{it.status}</td>
                  <td className="px-3 py-2">{it.completionPercent}%</td>
                  <td className="px-3 py-2">{it.priority}</td>
                  <td className="px-3 py-2">{it.complexity}</td>
                  <td className="px-3 py-2">{it.effort.size} ({it.effort.estimate})</td>
                  <td className="px-3 py-2">{it.owner}</td>
                  <td className="px-3 py-2">{it.team}</td>
                  <td className="px-3 py-2">{new Date(it.lastUpdated).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Details & Action Plan</h2>
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sorted.map((it) => (
            <div key={it.id} className="border rounded p-4">
              <h3 className="text-lg font-semibold">{it.name}</h3>
              <p className="mt-1 text-sm text-gray-700">{it.description}</p>
              <div className="mt-3 text-sm">
                <p><span className="font-medium">Business Impact:</span> {it.businessImpact}</p>
                <p><span className="font-medium">Target Timeline:</span> {it.targetTimeline}</p>
                <p><span className="font-medium">Dependencies:</span> {it.dependencies.join(", ") || "None"}</p>
                <p><span className="font-medium">Blockers:</span> {it.blockers.join(", ") || "None"}</p>
                <p><span className="font-medium">Required Skills/Resources:</span> {it.skills.join(", ")}</p>
                <p><span className="font-medium">Approach:</span> {it.approach}</p>
                <p><span className="font-medium">Approvals:</span> {it.approvals.join(", ") || "None"}</p>
              </div>
              <div className="mt-3">
                <p className="font-medium text-sm">Recommended Next Steps</p>
                <ul className="list-disc list-inside text-sm text-gray-700">
                  {it.nextSteps.map((ns, idx) => (
                    <li key={idx}>{ns}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Maintenance & Versioning</h2>
        <ul className="mt-2 text-sm list-disc list-inside text-gray-700">
          <li>Edit the JSON at <code>public/data/feature-status.json</code> to update statuses, priorities, and timelines.</li>
          <li>On any status change, update <code>lastUpdated</code> (ISO) and adjust <code>completionPercent</code>.</li>
          <li>Commit changes to preserve version history; use PRs for review and traceability.</li>
          <li>Optionally, add a pre-commit script to auto-update <code>lastUpdated</code> for modified items.</li>
          <li>For print, use browser print with landscape and reduce margin; layout is responsive.</li>
        </ul>
      </section>
    </div>
  );
}

function Th({ label, onClick, active, dir }: { label: string; onClick: () => void; active: boolean; dir: "asc" | "desc" }) {
  return (
    <th
      className={`px-3 py-2 text-left text-xs font-semibold text-gray-700 select-none ${active ? "underline" : ""}`}
      onClick={onClick}
      role="button"
      aria-label={`Sort by ${label}`}
      title={`Sort by ${label}`}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {active && <span>{dir === "asc" ? "▲" : "▼"}</span>}
      </span>
    </th>
  );
}