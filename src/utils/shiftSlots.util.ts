export interface IBreakForm { label: string; from: string; to: string }
export interface ISlotForm { from: string; to: string }
export interface IGapOverride { afterSlot: number; gap: number }

export interface IScheduleForm {
    days: string[];
    startTime: string;
    endTime: string;
    slotDuration: number | "";
    gapMinutes: number | "";
    reportingBufferMinutes: number | "";
    breaks: IBreakForm[];
    slots: ISlotForm[]; // non-empty = custom slot list (wins over the rules)
    gapOverrides: IGapOverride[];

}

export const makeEmptySchedule = (): IScheduleForm => ({
    days: [],
    startTime: "",
    endTime: "",
    slotDuration: 30,
    gapMinutes: 0,
    reportingBufferMinutes: 0,
    breaks: [],
    slots: [],
    gapOverrides: [],
});

const pad = (n: number) => String(n).padStart(2, "0");

// accepts "HH:mm" or "hh:mm AM"
export const toMins = (t: string): number => {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((t || "").trim());
    if (!m) return NaN;
    let h = +m[1];
    const mod = m[3]?.toUpperCase();
    if (mod === "PM" && h !== 12) h += 12;
    if (mod === "AM" && h === 12) h = 0;
    return h * 60 + +m[2];
};

export const toHHmm = (mins: number) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

export const to12h = (t: string) => {
    const mins = toMins(t);
    if (isNaN(mins)) return t;
    const h = Math.floor(mins / 60);
    return `${pad(h % 12 === 0 ? 12 : h % 12)}:${pad(mins % 60)} ${h >= 12 ? "PM" : "AM"}`;
};

// Same logic as buildSlotTemplate on the server
export const buildSlots = (s: IScheduleForm): ISlotForm[] => {
    const start = toMins(s.startTime);
    const end = toMins(s.endTime);
    const dur = Number(s.slotDuration);
    const gap = Number(s.gapMinutes) || 0;
    if (isNaN(start) || isNaN(end) || !dur || dur < 5 || end <= start) return [];

    const overrides = new Map<number, number>(
        (s.gapOverrides ?? []).map((o) => [o.afterSlot, o.gap]),
    );

    const breaks = s.breaks
        .map((b) => ({ s: toMins(b.from), e: toMins(b.to) }))
        .filter((b) => !isNaN(b.s) && !isNaN(b.e) && b.e > b.s)
        .sort((a, b) => a.s - b.s);

    const out: ISlotForm[] = [];
    let cursor = start;
    while (cursor + dur <= end) {
        const hit = breaks.find((b) => cursor < b.e && cursor + dur > b.s);
        if (hit) { cursor = hit.e; continue; } // jump past break, no gap after it
        out.push({ from: toHHmm(cursor), to: toHHmm(cursor + dur) }); // one push only
        cursor += dur + (overrides.get(out.length) ?? gap);
    }
    return out;
};

const overlaps = (list: { s: number; e: number }[]) => {
    const sorted = [...list].sort((a, b) => a.s - b.s);
    return sorted.some((x, i) => i > 0 && x.s < sorted[i - 1].e);
};

// returns an error message, or null if valid
export const validateSchedule = (s: IScheduleForm): string | null => {
    if (s.days.length === 0) return "Select at least one day.";
    const start = toMins(s.startTime);
    const end = toMins(s.endTime);
    if (isNaN(start) || isNaN(end)) return "Fill Start and End time.";
    if (end <= start) return "End time must be after start time. Overnight shifts are not allowed.";

    const dur = Number(s.slotDuration);
    if (!dur || dur < 5) return "Slot duration must be at least 5 minutes.";
    if (Number(s.gapMinutes) < 0) return "Gap cannot be negative.";

    const br = s.breaks.map((b) => ({ s: toMins(b.from), e: toMins(b.to) }));
    if (br.some((b) => isNaN(b.s) || isNaN(b.e))) return "Fill From and To for every break.";
    if (br.some((b) => b.e <= b.s)) return "Each break must end after it starts.";
    if (br.some((b) => b.s < start || b.e > end)) return "Breaks must be inside the shift timings.";
    if (overlaps(br)) return "Breaks cannot overlap.";
    if ((s.gapOverrides ?? []).some((o) => !Number.isInteger(o.afterSlot) || o.afterSlot < 1 || !(o.gap >= 0)))
        return "Invalid gap override.";
    if (s.slots.length > 0) {
        const sl = s.slots.map((x) => ({ s: toMins(x.from), e: toMins(x.to) }));
        if (sl.some((x) => isNaN(x.s) || isNaN(x.e) || x.e <= x.s)) return "Invalid custom slot.";
        if (sl.some((x) => x.s < start || x.e > end)) return "Custom slots must be inside the shift timings.";
        if (overlaps(sl)) return "Custom slots cannot overlap.";
        return null;
    }

    return buildSlots(s).length === 0 ? "These settings produce no slots." : null;
};