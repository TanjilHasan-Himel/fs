import { Box, Stack, Typography } from "@mui/material";

interface DeparturePickerProps {
  valueLocal: string;
  onChange: (nextLocal: string) => void;
}

const HOURS = [0, 3, 6, 9, 12, 15, 18, 21];

function toLocalIso(dt: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}`;
}

function formatHourLabel(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour === 12) return "12 PM";
  return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

export function DeparturePicker({ valueLocal, onChange }: DeparturePickerProps) {
  const current = new Date(valueLocal);
  const safeDate = Number.isNaN(current.getTime()) ? new Date() : current;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = [0, 1, 2, 3].map((offset) => {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    const label =
      offset === 0
        ? "Today"
        : offset === 1
          ? "Tomorrow"
          : d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" });
    return { date: d, label, key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` };
  });

  const activeDayKey = `${safeDate.getFullYear()}-${safeDate.getMonth()}-${safeDate.getDate()}`;
  const activeHour = safeDate.getHours();

  const pickDay = (d: Date) => {
    const next = new Date(d);
    next.setHours(safeDate.getHours(), 0, 0, 0);
    onChange(toLocalIso(next));
  };

  const pickHour = (hr: number) => {
    const next = new Date(safeDate);
    next.setHours(hr, 0, 0, 0);
    onChange(toLocalIso(next));
  };

  const stepHour = (delta: number) => {
    const next = new Date(safeDate.getTime() + delta * 3600 * 1000);
    next.setMinutes(0, 0, 0);
    onChange(toLocalIso(next));
  };

  return (
    <Stack spacing={1.1}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, fontSize: "0.72rem" }}>
        Departure Schedule
      </Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 0.5 }}>
        {days.map((d) => {
          const active = d.key === activeDayKey;
          return (
            <Box
              key={d.key}
              component="button"
              type="button"
              onClick={() => pickDay(d.date)}
              sx={{
                border: 0,
                borderRadius: "8px",
                py: 0.55,
                px: 0.5,
                fontSize: "0.68rem",
                fontWeight: active ? 700 : 500,
                fontFamily: "var(--font-sans)",
                cursor: "pointer",
                bgcolor: active ? "var(--accent-primary)" : "var(--surface-pill)",
                color: active ? "var(--accent-primary-contrast)" : "var(--text-primary)",
                transition: "background-color 120ms ease",
                "&:hover": { bgcolor: active ? "var(--accent-primary-hover)" : "var(--surface-pill-hover)" },
              }}
            >
              {d.label}
            </Box>
          );
        })}
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 0.5 }}>
        {HOURS.map((hr) => {
          const active = hr === activeHour;
          return (
            <Box
              key={hr}
              component="button"
              type="button"
              onClick={() => pickHour(hr)}
              className="tabular-nums"
              sx={{
                border: 0,
                borderRadius: "8px",
                py: 0.5,
                fontSize: "0.7rem",
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
                bgcolor: active ? "var(--surface-selected)" : "var(--surface-pill)",
                color: active ? "var(--accent-primary)" : "var(--text-primary)",
                outline: active ? "1.5px solid var(--accent-primary)" : "none",
                "&:hover": { bgcolor: active ? "var(--surface-selected)" : "var(--surface-pill-hover)" },
              }}
            >
              {formatHourLabel(hr)}
            </Box>
          );
        })}
      </Box>

      <Stack direction="row" justifyContent="space-between" alignItems="center" pt={0.25}>
        <Box
          component="button"
          type="button"
          onClick={() => stepHour(-1)}
          sx={{ border: 0, bgcolor: "var(--surface-pill)", color: "var(--text-primary)", borderRadius: "999px", px: 1.1, py: 0.35, fontSize: "0.68rem", fontWeight: 600, cursor: "pointer", "&:hover": { bgcolor: "var(--surface-pill-hover)" } }}
        >
          -1 hr
        </Box>
        <Typography variant="caption" className="tabular-nums" sx={{ fontWeight: 700, fontSize: "0.74rem" }}>
          {safeDate.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
        </Typography>
        <Box
          component="button"
          type="button"
          onClick={() => stepHour(1)}
          sx={{ border: 0, bgcolor: "var(--surface-pill)", color: "var(--text-primary)", borderRadius: "999px", px: 1.1, py: 0.35, fontSize: "0.68rem", fontWeight: 600, cursor: "pointer", "&:hover": { bgcolor: "var(--surface-pill-hover)" } }}
        >
          +1 hr
        </Box>
      </Stack>
    </Stack>
  );
}
