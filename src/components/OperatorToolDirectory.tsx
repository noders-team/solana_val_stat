"use client";

import { useState } from "react";
import { operatorToolGroups } from "@/lib/operator-tools";

export default function OperatorToolDirectory() {
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const visibleGroups = selectedGroup
    ? operatorToolGroups.filter((group) => group.id === selectedGroup)
    : operatorToolGroups;

  return <>
    <nav className="tool-directory-index" aria-label="Filter tools by category">
      <button type="button" aria-pressed={selectedGroup === null} onClick={() => setSelectedGroup(null)}>All tools<span>{operatorToolGroups.reduce((total, group) => total + group.tools.length, 0)}</span></button>
      {operatorToolGroups.map((group) => <button type="button" key={group.id} aria-pressed={selectedGroup === group.id} onClick={() => setSelectedGroup(group.id)}>{group.title}<span>{group.tools.length}</span></button>)}
    </nav>

    {visibleGroups.map((group) => {
      const index = operatorToolGroups.indexOf(group);
      return <section className="tool-directory-section" key={group.id} aria-labelledby={`tool-group-${group.id}`}>
        <div className="tool-directory-heading"><div><p className="tool-section-index">{String(index + 2).padStart(2, "0")} / OPEN SOURCE</p><h2 id={`tool-group-${group.id}`}>{group.title}</h2></div><p>{group.description}</p></div>
        <div className="tool-directory-list">{group.tools.map((tool) => <article className="tool-directory-row" key={tool.name}>
          <div className="tool-directory-identity"><span className="tool-directory-maker">{tool.maker}{tool.kind ? ` · ${tool.kind}` : ""}</span><h3>{tool.name}</h3><p>{tool.description}</p></div>
          <div className="tool-directory-purpose">{tool.purpose}</div>
          <a className="tool-directory-action" href={tool.source} target="_blank" rel="noopener noreferrer" aria-label={`${tool.name} source repository (opens in a new tab)`}>Source code</a>
        </article>)}</div>
      </section>;
    })}
  </>;
}
