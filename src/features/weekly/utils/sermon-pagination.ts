import { richDocumentSchema, templateDocument, type RichDocument } from "@/components/ui/rich-text-editor/schemas";

type Inline = NonNullable<RichDocument["content"][number]["content"]>[number];
const escape = (text: string) => text.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
function paragraphHtml(nodes: Inline[]) {
  const html = nodes.map(node => {
    if (node.type === "hardBreak") return "<br>";
    let text = escape(node.text);
    for (const mark of node.marks ?? []) {
      if (mark.type === "textStyle") continue;
      const tag = { bold: "strong", italic: "em", underline: "u", strike: "s" }[mark.type];
      text = `<${tag}>${text}</${tag}>`;
    }
    return text;
  }).join("");
  const point = nodes.find(node => node.type === "text")?.text.match(/^#(\d+)[.\s]/);
  return `<p${point ? ` class="sermon-point${point[1] === "1" ? " sermon-point-first" : ""}"` : ""}>${html || "<br>"}</p>`;
}
function sliceInline(nodes: Inline[], start: number, end: number): Inline[] {
  let offset = 0;
  return nodes.flatMap<Inline>(node => {
    const chars = node.type === "text" ? Array.from(node.text) : ["\n"];
    const from = Math.max(0, start - offset), to = Math.min(chars.length, end - offset);
    offset += chars.length;
    if (to <= from) return [];
    return node.type === "text" ? [{ ...node, text: chars.slice(from, to).join("") }] : [node];
  });
}

export type PageStart = { paragraph: number; offset: number };
export type SermonPagination = { pages: string[]; starts: PageStart[]; header: number[] };
const isHeading = (text: string) => /^#\d+[.\s]/.test(text);
const isSpace = (char: string | undefined) => !!char && /\s/.test(char);
// Offsets where the next sentence starts: after . ? ! … (plus closing quotes/brackets) and whitespace.
function sentenceStarts(chars: string[]) {
  const starts: number[] = [];
  for (let i = 0; i < chars.length; i++) {
    if (!/[.?!…]/.test(chars[i])) continue;
    let j = i + 1;
    while (j < chars.length && /["'”’)\]」』]/.test(chars[j])) j++;
    if (!isSpace(chars[j])) continue;
    while (isSpace(chars[j])) j++;
    starts.push(j);
    i = j - 1;
  }
  return starts;
}
// A pasted sermon starts with "2026.11.15 HUB 주일 예배 | 설교자" and the title line; those belong to the cover.
function headerParagraphs(texts: string[]) {
  const filled = texts.flatMap((text, index) => text.trim() ? [index] : []);
  const [first, second] = filled;
  if (first === undefined || !/^\d{4}\s*[.\-/]\s*\d{1,2}\s*[.\-/]\s*\d{1,2}/.test(texts[first].trim())) return [];
  return second !== undefined && !isHeading(texts[second].trim()) && texts[second].trim().length <= 80 ? [first, second] : [first];
}

// Measure the same HTML/CSS as the card; never truncate or repeat source content.
// Pages break between sentences and a "#N." heading stays with the next sentence. Blank lines take space
// (so Enter can push text to the next page) except at the top of a page; paragraph indents are dropped.
export function paginateSermon(value: unknown, measure: HTMLElement): SermonPagination {
  const doc = templateDocument(richDocumentSchema.parse(value));
  const texts = doc.content.map(paragraph => (paragraph.content ?? []).map(node => node.type === "text" ? node.text : "\n").join(""));
  const header = headerParagraphs(texts);
  type Unit = { index: number; nodes: Inline[]; chars: string[]; lead: number; end: number; breaks: number[]; heading: boolean };
  const units = doc.content.flatMap<Unit | { index: number; blank: true }>((paragraph, index) => {
    const chars = Array.from(texts[index]);
    let lead = 0, end = chars.length;
    while (isSpace(chars[lead])) lead++;
    while (end > lead && isSpace(chars[end - 1])) end--;
    if (header.includes(index)) return [];
    if (lead === end) return [{ index, blank: true }];
    return [{ index, nodes: paragraph.content ?? [], chars, lead, end, breaks: sentenceStarts(chars).filter(at => at > lead && at < end), heading: isHeading(texts[index].trimStart()) }];
  });
  const piece = (unit: Unit, from: number, to: number) => {
    while (to > from && isSpace(unit.chars[to - 1])) to--;
    return paragraphHtml(sliceInline(unit.nodes, from, to));
  };
  // Finished designs never go past 18 lines (18 × 37px) even though the body box is 715px tall.
  const fits = (html: string) => { measure.innerHTML = html; return measure.getBoundingClientRect().height <= 666.01; };
  const pages: string[] = [], starts: PageStart[] = [];
  let page = "", start: PageStart | null = null;
  const flush = () => { if (page && start) { pages.push(page); starts.push(start); } page = ""; start = null; };
  const add = (unit: Unit, from: number, to: number) => { start ??= { paragraph: unit.index, offset: from }; page += piece(unit, from, to); };
  for (const [position, unit] of units.entries()) {
    if ("blank" in unit) {
      if (!page) continue;
      if (fits(page + paragraphHtml([]))) page += paragraphHtml([]); else flush();
      continue;
    }
    let from = unit.lead;
    const next = units.slice(position + 1).find((item): item is Unit => !("blank" in item));
    if (unit.heading && page && next && !fits(page + piece(unit, from, unit.end) + piece(next, next.lead, next.breaks[0] ?? next.end))) flush();
    while (from < unit.end) {
      const ends = [...unit.breaks.filter(at => at > from), unit.end];
      let low = 0, high = ends.length - 1, best = -1;
      while (low <= high) {
        const mid = (low + high) >> 1;
        if (fits(page + piece(unit, from, ends[mid]))) { best = mid; low = mid + 1; } else high = mid - 1;
      }
      if (best >= 0) {
        add(unit, from, ends[best]);
        from = ends[best];
        while (isSpace(unit.chars[from])) from++;
        if (from < unit.end) flush();
        continue;
      }
      if (page) { flush(); continue; }
      // One sentence taller than a page: fall back to splitting by characters.
      let fit = 0, top = ends[0] - from;
      while (fit < top) {
        const mid = Math.ceil((fit + top) / 2);
        if (fits(piece(unit, from, from + mid))) fit = mid; else top = mid - 1;
      }
      if (!fit) throw new Error("한 줄의 높이를 확인해 주세요");
      add(unit, from, from + fit);
      from += fit;
      flush();
    }
  }
  flush();
  return pages.length ? { pages, starts, header } : { pages: ["<p><br></p>"], starts: [], header };
}
