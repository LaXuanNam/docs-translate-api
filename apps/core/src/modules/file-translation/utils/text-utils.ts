export function htmlToPlainParagraphs(html: string): string {
    return html
        .replace(/<\/p>\s*<p>/gi, '\n\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\u00A0/g, ' ')
        .trim();
}

export function splitIntoBlocks(txt: string): string[] {
    const blocks = txt
        .split(/\r?\n{2,}/g)
        .map(s => s.trim())
        .filter(Boolean);
    if (blocks.length) return coalesceSmallBlocks(blocks, 300);
    return coalesceSmallBlocks(
        txt.split(/\r?\n/g).map(s => s.trim()).filter(Boolean),
        300,
    );
}

export function coalesceSmallBlocks(blocks: string[], minLen: number): string[] {
    const out: string[] = [];
    let acc = '';
    for (const b of blocks) {
        if ((acc + '\n\n' + b).length < minLen) acc = acc ? acc + '\n\n' + b : b;
        else { if (acc) out.push(acc); acc = b; }
    }
    if (acc) out.push(acc);
    return out;
}

export function filterTM(block: string, map: Record<string, string>): Record<string, string> | undefined {
    if (!map) return undefined;
    const lower = block.toLowerCase();
    const picked = Object.entries(map)
        .filter(([k]) => lower.includes(String(k).toLowerCase()))
        .slice(0, 200);
    return picked.length ? Object.fromEntries(picked) : undefined;
}