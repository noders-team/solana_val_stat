"use client";

import { useState } from "react";
import { operatorToolGroups } from "@/lib/operator-tools";
import { Badge } from "@/components/ui/ui-kit/components/badge";
import { Button } from "@/components/ui/ui-kit/components/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/ui-kit/components/card";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/ui-kit/components/segmented-control";

const ALL = "all";

export default function OperatorToolDirectory() {
  const [selectedGroup, setSelectedGroup] = useState(ALL);
  const visibleGroups = selectedGroup === ALL
    ? operatorToolGroups
    : operatorToolGroups.filter((group) => group.id === selectedGroup);
  const total = operatorToolGroups.reduce((sum, group) => sum + group.tools.length, 0);

  return <>
    <div className="sticky top-16 lg:top-14 z-[5] bg-background py-3">
      <SegmentedControl value={selectedGroup} onValueChange={setSelectedGroup} aria-label="Filter tools by category">
        <SegmentedControlItem value={ALL} count={total}>All tools</SegmentedControlItem>
        {operatorToolGroups.map((group) => <SegmentedControlItem key={group.id} value={group.id} count={group.tools.length}>{group.title}</SegmentedControlItem>)}
      </SegmentedControl>
    </div>

    {visibleGroups.map((group) => {
      const index = operatorToolGroups.indexOf(group);
      return <section key={group.id} aria-labelledby={`tool-group-${group.id}`} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <p className="overline-text m-0 text-disabled-foreground">{String(index + 2).padStart(2, "0")} / OPEN SOURCE</p>
          <h2 id={`tool-group-${group.id}`} className="headline-3 m-0">{group.title}</h2>
          <p className="body-sm m-0 text-muted-foreground">{group.description}</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {group.tools.map((tool) => <Card key={tool.name} className="justify-between">
            <div className="flex flex-col gap-2">
              <span className="overline-text text-disabled-foreground">{tool.maker}{tool.kind ? ` · ${tool.kind}` : ""}</span>
              <CardTitle>{tool.name}</CardTitle>
              <CardDescription>{tool.description}</CardDescription>
              <div><Badge tone="neutral">{tool.purpose}</Badge></div>
            </div>
            <div>
              <Button asChild variant="text" size="small">
                <a href={tool.source} target="_blank" rel="noopener noreferrer" aria-label={`${tool.name} source repository (opens in a new tab)`}>Source code</a>
              </Button>
            </div>
          </Card>)}
        </div>
      </section>;
    })}
  </>;
}
