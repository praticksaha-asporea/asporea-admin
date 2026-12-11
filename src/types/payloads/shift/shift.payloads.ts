export interface ScheduleBreak {
  label: string;
  from: string;
  to: string;
}

export interface ScheduleSlot {
  from: string;
  to: string;
}

export interface ScheduleObj {
  days: string[];
  startTime: string;
  endTime: string;
  breakTime?: string; // legacy, no longer sent
  slotDuration: number | "";
  gapMinutes: number | "";
  reportingBufferMinutes: number | "";
  breaks: ScheduleBreak[];
  slots: ScheduleSlot[];
  gapOverrides: { afterSlot: number; gap: number }[];
}

export interface ShiftPayload {
  shiftName: string;
  schedules: ScheduleObj[];
}