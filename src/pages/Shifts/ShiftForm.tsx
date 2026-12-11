import {
  ArrowLeft, Save, CheckCircle2,
  CalendarDays, Plus, Edit3, Trash2, X, Clock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useShiftForm } from "./useShiftForm";
import TimePicker from "../../components/UI/timePicker/TimePicker";

const ShiftForm = () => {
  const {
    formik, loading, fetching, isEdit, editingIndex, currentSchedule,
    DAYS, NUMBER_FIELDS, previewSlots, isCustom, formatTime,
    updateSchedule, setNumberField, toggleScheduleDay,
    addBreak, updateBreak, removeBreak, removeSlot, resetSlots,
    handleAddSchedule, editSchedule, removeSchedule, cancelEditSchedule, goToShifts, resetGapOverrides, hasGapOverrides, getGapAfter, isGapCustomised, commitGap
  } = useShiftForm();

  if (fetching) {
    return (
      <div className="max-w-4xl mx-auto pb-20 animate-pulse space-y-8">
        <div className="h-12 bg-white rounded-2xl border border-gray-100" />
        <div className="h-28 bg-white rounded-4xl border border-gray-100" />
        <div className="h-80 bg-white rounded-4xl border border-gray-100" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto pb-20">

      {/* ── Top Bar ── */}
      <div className="mb-8 flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
        <button
          type="button"
          onClick={goToShifts}
          className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="text-right">
          <h1 className="text-2xl font-medium font-mono text-gray-800 tracking-wide">
            {isEdit ? "Edit Shift" : "Shift Configuration"}
          </h1>
          <p className="text-sm text-gray-400 tracking-wider mt-1 font-medium">
            {isEdit ? "Update shift rules" : "Create a multi-schedule shift rule"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => formik.handleSubmit()}
          disabled={loading}
          className="flex items-center gap-2 px-6 py-2.5 bg-[#0D80F2] text-white rounded-xl font-bold hover:bg-black hover:shadow-lg disabled:opacity-70 transition-all"
        >
          <Save className="w-4 h-4" />
          {loading ? "Saving..." : isEdit ? "Update Shift" : "Deploy Shift"}
        </button>
      </div>

      <div className="space-y-8">

        {/* ── Shift name ── */}
        <div className="bg-white p-8 rounded-4xl shadow-[0_8px_30px_-12px_rgba(0,0,0,0.04)] border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-[#0054a6]"></div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-2">
              Shift Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Developer Regular Shift"
              {...formik.getFieldProps("shiftName")}
              className={`w-full px-6 py-4 bg-gray-50 focus:bg-white border-2 rounded-2xl outline-none font-black text-xl text-gray-800 transition-all ${formik.touched.shiftName && formik.errors.shiftName
                ? "border-red-400"
                : "border-transparent focus:border-gray-200"
                }`}
            />
            {formik.touched.shiftName && formik.errors.shiftName && (
              <p className="text-red-500 text-xs font-bold pl-2">{formik.errors.shiftName}</p>
            )}
          </div>
        </div>

        {/* ── Schedule builder ── */}
        <div className="bg-white p-8 rounded-4xl shadow-[0_8px_30px_-12px_rgba(0,0,0,0.04)] border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-[#fc7728]"></div>

          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-orange-50 text-[#fc7728] rounded-2xl">
                <CalendarDays className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-medium tracking-wider text-gray-700">
                {editingIndex !== null ? "Edit Schedule" : "Add Schedule"}
              </h2>
            </div>
            {editingIndex !== null && (
              <button
                type="button"
                onClick={cancelEditSchedule}
                className="text-xs font-bold text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="space-y-8">

            {/* Shift timings */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <TimePicker
                label="Start Time"
                required
                value={currentSchedule.startTime}
                onChange={(val) => updateSchedule({ startTime: val })}
              />
              <TimePicker
                label="End Time"
                required
                value={currentSchedule.endTime}
                onChange={(val) => updateSchedule({ endTime: val })}
              />
            </div>

            {/* Slot rules */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {NUMBER_FIELDS.map((f) => (
                <div className="space-y-2" key={f.key}>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-2">
                    {f.label}
                  </label>
                  <input
                    type="number"
                    min={f.min}
                    value={currentSchedule[f.key]}
                    onChange={(e) => setNumberField(f.key, e.target.value)}
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent focus:border-gray-200 rounded-2xl outline-none font-bold text-gray-700 focus:bg-white transition-all"
                  />
                </div>
              ))}
            </div>

            {/* Breaks */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-2">
                  Breaks (no slots during these)
                </label>
                <button
                  type="button"
                  onClick={addBreak}
                  className="flex items-center gap-1 text-xs font-bold text-[#0D80F2] hover:bg-blue-50 px-3 py-1.5 rounded-lg"
                >
                  <Plus className="w-4 h-4" /> Add Break
                </button>
              </div>

              {currentSchedule.breaks.length === 0 && (
                <p className="text-xs text-gray-400 pl-2">No breaks added.</p>
              )}

              {currentSchedule.breaks.map((b, i) => (
                <div
                  key={i}
                  className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr_1fr_auto] gap-3 items-end bg-gray-50 p-3 rounded-2xl"
                >
                  <input
                    type="text"
                    placeholder="Label (e.g. Lunch Break)"
                    value={b.label}
                    onChange={(e) => updateBreak(i, { label: e.target.value })}
                    className="px-4 py-3 bg-white border border-gray-200 rounded-xl outline-none text-sm font-bold text-gray-700"
                  />
                  <TimePicker label="From" value={b.from} onChange={(val) => updateBreak(i, { from: val })} />
                  <TimePicker label="To" value={b.to} onChange={(val) => updateBreak(i, { to: val })} />
                  <button
                    type="button"
                    onClick={() => removeBreak(i)}
                    className="p-3 bg-red-50 text-red-500 hover:bg-red-100 rounded-xl"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Slot preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-2">
                  Slot Preview ({previewSlots.length}){isCustom && " · custom list"}
                </label>
                {isCustom && (
                  <button
                    type="button"
                    onClick={resetSlots}
                    className="text-xs font-bold text-[#fc7728] hover:bg-orange-50 px-3 py-1.5 rounded-lg"
                  >
                    Reset to auto
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-gray-50 p-4 rounded-3xl border border-gray-100 min-h-14">
                {previewSlots.length === 0 && (
                  <span className="text-xs text-gray-400">Fill start, end and duration to see slots.</span>
                )}

                {previewSlots.map((s, i) => (
                  <div
                    key={`${s.from}-${i}`}
                    className="flex items-center justify-between gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2"
                  >
                    <span className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
                      <Clock className="w-3 h-3 text-gray-400" />
                      {formatTime(s.from)} – {formatTime(s.to)}
                    </span>

                    <div className="flex items-center gap-2">
                      {i < previewSlots.length - 1 && (
                        <label
                          title={`Gap after slot ${i + 1}`}
                          className={`flex items-center gap-1 text-[10px] font-bold ${isGapCustomised(i) ? "text-[#fc7728]" : "text-gray-400"}`}
                        >
                          gap
                          <input
                            type="number"
                            min={0}
                            key={`${i}-${getGapAfter(i)}`}
                            defaultValue={getGapAfter(i)}
                            onBlur={(e) => commitGap(i, e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                            className={`w-12 px-1 py-1 text-center bg-white border rounded-md outline-none ${isGapCustomised(i) ? "border-[#fc7728]" : "border-gray-200"}`}
                          />
                          m
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() => removeSlot(i)}
                        className="p-0.5 text-gray-400 hover:text-red-500"
                        title="Remove this slot"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {!isCustom && hasGapOverrides && (
                <button
                  type="button"
                  onClick={resetGapOverrides}
                  className="text-xs font-bold text-[#fc7728] hover:bg-orange-50 px-3 py-1.5 rounded-lg"
                >
                  Reset gaps to default
                </button>
              )}
              <p className="text-[11px] text-gray-400 pl-2">
                Removing a slot switches this schedule to a custom list. If you change the rules
                afterwards, click "Reset to auto" to regenerate.
              </p>
            </div>

            {/* Applicable Days */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest pl-2">Applicable Days</label>
              <div className="flex flex-wrap gap-3 bg-gray-50 p-4 rounded-3xl border border-gray-100">
                {DAYS.map((d) => {
                  const isSelected = currentSchedule.days.includes(d);
                  return (
                    <button
                      type="button"
                      key={d}
                      onClick={() => toggleScheduleDay(d)}
                      className={`flex-1 min-w-17.5 py-3.5 rounded-2xl text-sm font-bold transition-all flex flex-col items-center gap-1 ${isSelected ? "bg-white text-gray-900 shadow-sm border border-gray-200" : "text-gray-400 hover:text-gray-600 hover:bg-gray-100 border border-transparent"}`}
                    >
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-[#fc7728]" />}
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Add / Update schedule button */}
            <button
              type="button"
              onClick={handleAddSchedule}
              className="flex items-center gap-2 mx-auto px-10 py-3.5 bg-[#0D80F2] text-white font-bold rounded-xl hover:-translate-y-0.5 transition-all"
            >
              {editingIndex !== null ? <CheckCircle2 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              {editingIndex !== null ? "Update Schedule" : "Add Schedule"}
            </button>
          </div>
        </div>

        {/* ── Schedule cards ── */}
        {formik.values.schedules.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest pl-2">
              Schedules in this Shift
            </h3>
            {formik.errors.schedules && typeof formik.errors.schedules === "string" && (
              <p className="text-red-500 text-xs font-bold pl-2">{formik.errors.schedules}</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AnimatePresence>
                {formik.values.schedules.map((sch, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm relative group"
                  >
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {sch.days.map((d) => (
                        <span key={d} className="text-[10px] font-bold text-gray-600 bg-gray-100 px-2 py-1 rounded-md uppercase">
                          {d}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Timings</p>
                        <p className="text-sm font-black text-gray-800">
                          {formatTime(sch.startTime)} <span className="text-gray-400 mx-1">→</span> {formatTime(sch.endTime)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Slots</p>
                        <p className="text-sm font-bold text-[#0D80F2]">
                          {sch.slotDuration} min
                          {Number(sch.gapMinutes) > 0 && ` + ${sch.gapMinutes} gap`}
                          {" · "}
                          {sch.slots?.length ? `${sch.slots.length} slots` : "auto"}
                        </p>
                        {sch.breaks?.length > 0 && (
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {sch.breaks.length} break{sch.breaks.length > 1 ? "s" : ""}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => editSchedule(idx)}
                        className="p-2 bg-blue-50 text-[#0054a6] hover:bg-blue-100 rounded-lg"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSchedule(idx)}
                        className="p-2 bg-red-50 text-red-500 hover:bg-red-100 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* ── Schedules required error ── */}
        {formik.touched.schedules && formik.errors.schedules &&
          typeof formik.errors.schedules === "string" &&
          formik.values.schedules.length === 0 && (
            <p className="text-red-500 text-sm font-bold text-center">{formik.errors.schedules}</p>
          )}

      </div>
    </motion.div>
  );
};

export default ShiftForm;