import type { Cell } from "./graph.js";

export const element = <K extends keyof HTMLElementTagNameMap>(name: K, ...children: (Node | string)[]) => {
  const node = document.createElement(name);
  node.append(...children);
  return node;
};

interface Column {
  head: string;
  /** Left out on a narrow screen. */
  wide?: boolean;
}

export function sortable(
  columns: Column[],
  rows: { ours?: boolean; cells: (Cell & { under?: string })[] }[],
  sortedBy?: number,
): HTMLTableElement {
  const body = element("tbody");
  const lines = rows.map(({ ours, cells }) => {
    const line = element(
      "tr",
      ...cells.map((cell, i) => {
        const node = element(i === 0 ? "th" : "td", cell.words);
        if (i === 0) node.setAttribute("scope", "row");
        else if (typeof cell.value !== "string") node.className = "number";
        if (columns[i]?.wide) node.classList.add("wide");
        if (cell.under) {
          const under = element("small", cell.under);
          under.className = "under";
          node.append(under);
        }
        return node;
      }),
    );
    line.toggleAttribute("data-ours", Boolean(ours));
    return { line, cells };
  });
  const heads: HTMLTableCellElement[] = columns.map(({ head: words, wide }, at) => {
    const button = element("button", words);
    button.type = "button";
    button.className = "fam-chip";
    const head = element("th", button);
    head.scope = "col";
    if (wide) head.className = "wide";
    button.addEventListener("click", () => {
      const up = head.getAttribute("aria-sort") !== "ascending";
      for (const one of heads) one.removeAttribute("aria-sort");
      head.setAttribute("aria-sort", up ? "ascending" : "descending");
      lines.sort((a, b) => {
        const one = (a.cells[at] as Cell).value;
        const other = (b.cells[at] as Cell).value;
        // What has no value stays last either way.
        if (one === null || other === null) return Number(one === null) - Number(other === null);
        const order =
          typeof one === "number" && typeof other === "number" ? one - other : String(one).localeCompare(String(other));
        return up ? order : -order;
      });
      body.append(...lines.map(({ line }) => line));
    });
    return head;
  });
  body.append(...lines.map(({ line }) => line));
  if (sortedBy !== undefined) heads[sortedBy]?.setAttribute("aria-sort", "ascending");
  return element("table", element("thead", element("tr", ...heads)), body);
}
