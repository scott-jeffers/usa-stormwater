"use client";

import { useEffect } from "react";

/**
 * Keeps old #anchors working after a section or clause is renumbered
 * (urls/manual-anchor-aliases.json: old id -> current id). Each old id is
 * rendered as a hidden marker, and a link to it jumps to the current id.
 */
export function AnchorAliases({ aliases }: { aliases: Record<string, string> }) {
  useEffect(() => {
    const go = () => {
      const to = aliases[decodeURIComponent(location.hash.slice(1))];
      if (to) location.replace(`#${to}`);
    };
    go();
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, [aliases]);
  return (
    <>
      {Object.entries(aliases).map(([from, to]) => (
        <span key={from} id={from} data-alias-of={to} hidden />
      ))}
    </>
  );
}
