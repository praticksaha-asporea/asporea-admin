import { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "react-hot-toast";
import { createShiftApi, updateShiftApi, getShiftByIdApi } from "../../service/apis/shift.api";

import type { ShiftPayload, ScheduleObj } from "../../types/payloads/shift/shift.payloads";
import { makeEmptySchedule, validateSchedule, buildSlots, to12h, toMins, toHHmm } from "../../utils/shiftSlots.util";

export type ShiftFormValues = ShiftPayload;

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export type NumberFieldKey = "slotDuration" | "gapMinutes" | "reportingBufferMinutes";

export const NUMBER_FIELDS: { key: NumberFieldKey; label: string; min: number }[] = [
  { key: "slotDuration", label: "Slot Duration (min)", min: 5 },
  { key: "gapMinutes", label: "Gap Between Slots (min)", min: 0 },
  { key: "reportingBufferMinutes", label: "Report Before (min)", min: 0 },
];

type BreakItem = ScheduleObj["breaks"][number];

export const emptySchedule: ScheduleObj = makeEmptySchedule();

const emptyValues: ShiftFormValues = {
  shiftName: "",
  schedules: [],
};

// Old documents have no slot fields (and their times are "HH:mm"), so fill defaults
const normalizeSchedule = (s: any): ScheduleObj => ({
  ...makeEmptySchedule(),
  days: s?.days ?? [],
  startTime: s?.startTime ?? "",
  endTime: s?.endTime ?? "",
  slotDuration: s?.slotDuration ?? 30,
  gapMinutes: s?.gapMinutes ?? 0,
  reportingBufferMinutes: s?.reportingBufferMinutes ?? 0,
  breaks: (s?.breaks ?? []).map((b: any) => ({
    label: b?.label ?? "",
    from: b?.from ?? "",
    to: b?.to ?? "",
  })),
  slots: (s?.slots ?? []).map((x: any) => ({ from: x.from, to: x.to })),
});

// Send only the fields the backend stores
const toPayload = (v: ShiftFormValues): ShiftPayload => ({
  ...v,
  shiftName: v.shiftName.trim(),
  schedules: v.schedules.map((s) => ({
    days: s.days,
    startTime: s.startTime,
    endTime: s.endTime,
    slotDuration: Number(s.slotDuration) || 30,
    gapMinutes: Number(s.gapMinutes) || 0,
    reportingBufferMinutes: Number(s.reportingBufferMinutes) || 0,
    breaks: s.breaks.map((b) => ({ label: b.label.trim(), from: b.from, to: b.to })),
    slots: s.slots.map((x) => ({ from: x.from, to: x.to })),
    gapOverrides: (s?.gapOverrides ?? []).map((o: any) => ({
      afterSlot: Number(o.afterSlot),
      gap: Number(o.gap),
    })),
  })),
});

const validationSchema = Yup.object({
  shiftName: Yup.string().required("Shift name is required"),
  schedules: Yup.array().min(1, "Add at least one schedule configuration"),
});

export const useShiftForm = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEdit);
  const [apiError, setApiError] = useState<string | null>(null);

  const [currentSchedule, setCurrentSchedule] = useState<ScheduleObj>(makeEmptySchedule());
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const formik = useFormik<ShiftFormValues>({
    initialValues: emptyValues,
    validationSchema,
    enableReinitialize: true,
    onSubmit: async (values) => {
      setLoading(true);
      setApiError(null);
      const payload = toPayload(values);
      try {
        const res = isEdit && id
          ? await updateShiftApi(id, payload)
          : await createShiftApi(payload);

        if (res?.success !== false) {
          toast.success(isEdit ? "Shift updated successfully." : "Shift created successfully.");
          navigate("/shifts");
        } else {
          const msg = res?.message ?? (isEdit ? "Failed to update shift." : "Failed to create shift.");
          setApiError(msg);
          toast.error(msg);
        }
      } catch (err: any) {
        const msg = err?.response?.data?.message ?? "Something went wrong. Please try again.";
        setApiError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
  });

  // ── Pre-fill on edit ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!isEdit || !id) return;

    const fetchShift = async () => {
      setFetching(true);
      setApiError(null);
      try {
        const { data: s } = await getShiftByIdApi(id);
        if (s) {
          formik.setValues({
            shiftName: s.shiftName ?? "",
            schedules: (s.schedules ?? []).map(normalizeSchedule),
          });
        }
      } catch (err: any) {
        const msg = err?.response?.data?.message ?? "Failed to load shift details.";
        setApiError(msg);
        toast.error(msg);
      } finally {
        setFetching(false);
      }
    };

    fetchShift();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit]);

  // ── Slot preview ─────────────────────────────────────────────────────────
  const generatedSlots = useMemo(() => buildSlots(currentSchedule), [currentSchedule]);

  const isCustom = currentSchedule.slots.length > 0;
  const previewSlots = isCustom ? currentSchedule.slots : generatedSlots;

  // ── Schedule builder helpers ─────────────────────────────────────────────
  const updateSchedule = (p: Partial<ScheduleObj>) =>
    setCurrentSchedule((prev) => ({ ...prev, ...p }));

  const setNumberField = (key: NumberFieldKey, raw: string) =>
    updateSchedule({ [key]: raw === "" ? "" : Number(raw) });

  const toggleScheduleDay = (day: string) =>
    setCurrentSchedule((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day],
    }));

  const addBreak = () =>
    setCurrentSchedule((prev) => ({
      ...prev,
      breaks: [...prev.breaks, { label: "", from: "", to: "" }],
    }));

  const updateBreak = (i: number, p: Partial<BreakItem>) =>
    setCurrentSchedule((prev) => ({
      ...prev,
      breaks: prev.breaks.map((b, k) => (k === i ? { ...b, ...p } : b)),
    }));

  const removeBreak = (i: number) =>
    setCurrentSchedule((prev) => ({
      ...prev,
      breaks: prev.breaks.filter((_, k) => k !== i),
    }));

  // Removing a slot turns the auto-generated list into a custom list
  const removeSlot = (i: number) =>
    setCurrentSchedule((prev) => {
      const base = prev.slots.length > 0 ? prev.slots : generatedSlots;
      if (base.length <= 1) return prev; // keep at least one slot
      return { ...prev, slots: base.filter((_, k) => k !== i) };
    });

  const resetSlots = () => updateSchedule({ slots: [] });

  // ── Schedule list actions ────────────────────────────────────────────────
  const addOrUpdateSchedule = (): boolean => {
    if (validateSchedule(currentSchedule) !== null) return false;

    // Save exactly what the preview shows, so the DB matches the admin screen
    const finalSchedule: ScheduleObj = {
      ...currentSchedule,
      slots: previewSlots.map((s) => ({ from: s.from, to: s.to })),
    };

    const updated = [...formik.values.schedules];
    if (editingIndex !== null) {
      updated[editingIndex] = finalSchedule;
      setEditingIndex(null);
    } else {
      updated.push(finalSchedule);
    }
    formik.setFieldValue("schedules", updated);
    setCurrentSchedule(makeEmptySchedule());
    return true;
  };

  const handleAddSchedule = () => {
    const error = validateSchedule(currentSchedule);
    if (error) {
      toast.error(error);
      return;
    }
    addOrUpdateSchedule();
  };

  const editSchedule = (index: number) => {
    setCurrentSchedule(normalizeSchedule(formik.values.schedules[index]));
    setEditingIndex(index);
  };

  const removeSchedule = (index: number) =>
    formik.setFieldValue(
      "schedules",
      formik.values.schedules.filter((_, i) => i !== index),
    );

  const cancelEditSchedule = () => {
    setEditingIndex(null);
    setCurrentSchedule(makeEmptySchedule());
  };

  const goToShifts = () => navigate("/shifts");
  const gapOverrideMap = useMemo(
    () => new Map(currentSchedule.gapOverrides.map((o) => [o.afterSlot, o.gap])),
    [currentSchedule.gapOverrides],
  );
  const defaultGap = Number(currentSchedule.gapMinutes) || 0;
  const hasGapOverrides = currentSchedule.gapOverrides.length > 0;

  // Gap after slot index i (0-based), as shown in the preview
  const getGapAfter = (i: number): number => {
    if (isCustom) {
      const a = previewSlots[i];
      const b = previewSlots[i + 1];
      return a && b ? toMins(b.from) - toMins(a.to) : 0;
    }
    return gapOverrideMap.get(i + 1) ?? defaultGap;
  };

  const isGapCustomised = (i: number) => !isCustom && gapOverrideMap.has(i + 1);

  const setGapOverride = (n: number, raw: string) =>
    setCurrentSchedule((prev) => {
      const def = Number(prev.gapMinutes) || 0;
      const rest = prev.gapOverrides.filter((o) => o.afterSlot !== n);
      const val = raw === "" ? def : Math.max(0, Math.floor(Number(raw)));
      if (Number.isNaN(val) || val === def) return { ...prev, gapOverrides: rest };
      return {
        ...prev,
        gapOverrides: [...rest, { afterSlot: n, gap: val }].sort((a, b) => a.afterSlot - b.afterSlot),
      };
    });

  // Custom list: change the gap after slot i by shifting every later slot
  const setCustomGap = (i: number, raw: string) => {
    const newGap = Math.floor(Number(raw));
    if (raw === "" || Number.isNaN(newGap) || newGap < 0) return;

    const slots = currentSchedule.slots;
    if (!slots[i + 1]) return;

    const delta = newGap - (toMins(slots[i + 1].from) - toMins(slots[i].to));
    if (delta === 0) return;

    const shifted = slots.map((s, k) =>
      k <= i
        ? s
        : { from: toHHmm(toMins(s.from) + delta), to: toHHmm(toMins(s.to) + delta) },
    );

    if (toMins(shifted[shifted.length - 1].to) > toMins(currentSchedule.endTime)) {
      toast.error("Slots would run past the end time.");
      return;
    }
    updateSchedule({ slots: shifted });
  };

  // one entry point for the UI
  const commitGap = (i: number, raw: string) =>
    isCustom ? setCustomGap(i, raw) : setGapOverride(i + 1, raw);

  const resetGapOverrides = () => updateSchedule({ gapOverrides: [] });

  return {
    // form state
    formik,
    loading,
    fetching,
    apiError,
    isEdit,
    editingIndex,
    currentSchedule,

    // constants + derived
    DAYS,
    NUMBER_FIELDS,
    previewSlots,
    isCustom,
    formatTime: to12h,

    // builder actions
    updateSchedule,
    setNumberField,
    toggleScheduleDay,
    addBreak,
    updateBreak,
    removeBreak,
    removeSlot,
    resetSlots,

    // schedule list actions
    handleAddSchedule,
    editSchedule,
    removeSchedule,
    cancelEditSchedule,
    goToShifts, setGapOverride, resetGapOverrides, hasGapOverrides, getGapAfter, isGapCustomised, commitGap
  };
};