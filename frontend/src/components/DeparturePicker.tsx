import { useState } from "react";
import { Box, IconButton, Stack, Typography } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

interface DeparturePickerProps {
  valueLocal: string;
  onChange: (nextLocal: string) => void;
  onClose?: () => void;
}

function toLocalIso(dt: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}`;
}

export function DeparturePicker({ valueLocal, onChange, onClose }: DeparturePickerProps) {
  const parsed = new Date(valueLocal);
  const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [windowOffset, setWindowOffset] = useState(0);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + windowOffset + i);
    return {
      date: d,
      weekday: d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2),
      dayNum: d.getDate(),
      key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
    };
  });

  const activeKey = `${safeDate.getFullYear()}-${safeDate.getMonth()}-${safeDate.getDate()}`;
  const headerMonth = days[3].date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const pad = (n: number) => String(n).padStart(2, "0");
  const timeInputValue = `${pad(safeDate.getHours())}:${pad(safeDate.getMinutes())}`;

  const selectDay = (d: Date) => {
    const next = new Date(d);
    next.setHours(safeDate.getHours(), safeDate.getMinutes(), 0, 0);
    onChange(toLocalIso(next));
  };

  const shiftHours = (deltaHours: number) => {
    const minDate = new Date(today.getTime() - 24 * 3600 * 1000);
    const maxDate = new Date(today.getTime() + 11 * 24 * 3600 * 1000);
    const next = new Date(safeDate.getTime() + deltaHours * 3600 * 1000);
    if (next >= minDate && next <= maxDate) {
      onChange(toLocalIso(next));
    }
  };

  const handleTimeChange = (hhmm: string) => {
    const [hStr, mStr] = hhmm.split(":");
    const hh = Number(hStr);
    const mm = Number(mStr);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return;
    const next = new Date(safeDate);
    next.setHours(hh, mm, 0, 0);
    onChange(toLocalIso(next));
  };

  const setNow = () => {
    const now = new Date();
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);
    setWindowOffset(0);
    onChange(toLocalIso(now));
  };

  const setPresetHour = (hr: number) => {
    const next = new Date(safeDate);
    next.setHours(hr, 0, 0, 0);
    onChange(toLocalIso(next));
  };

  return (
    <Stack spacing={1.4}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Stack direction="row" alignItems="center" spacing={0.25}>
          <IconButton
            size="small"
            disabled={windowOffset <= -1}
            onClick={() => setWindowOffset((w) => Math.max(-1, w - 3))}
            aria-label="Earlier dates"
          >
            <ChevronLeftRoundedIcon sx={{ fontSize: 17 }} />
          </IconButton>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.82rem" }}>
            {headerMonth}
          </Typography>
          <IconButton
            size="small"
            disabled={windowOffset >= 5}
            onClick={() => setWindowOffset((w) => Math.min(5, w + 3))}
            aria-label="Later dates"
          >
            <ChevronRightRoundedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Stack>

        <Box
          component="button"
          type="button"
          onClick={setNow}
          sx={{
            border: 0,
            bgcolor: "transparent",
            color: "var(--accent-primary)",
            fontSize: "0.72rem",
            fontWeight: 700,
            cursor: "pointer",
            p: 0,
          }}
        >
          Today
        </Box>
      </Stack>

      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.25, textAlign: "center" }}>
        {days.map((d) => {
          const active = d.key === activeKey;
          return (
            <Stack key={d.key} alignItems="center" spacing={0.45}>
              <Typography sx={{ fontSize: "0.64rem", fontWeight: 600, color: "var(--text-muted)" }}>
                {d.weekday}
              </Typography>
              <Box
                component="button"
                type="button"
                onClick={() => selectDay(d.date)}
                className="tabular-nums"
                sx={{
                  width: 30,
                  height: 30,
                  border: 0,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  fontSize: "0.76rem",
                  fontWeight: active ? 700 : 500,
                  bgcolor: active ? "var(--accent-primary)" : "transparent",
                  color: active ? "var(--accent-primary-contrast)" : "var(--text-primary)",
                  transition: "background-color 120ms ease",
                  "&:hover": { bgcolor: active ? "var(--accent-primary-hover)" : "var(--surface-pill)" },
                }}
              >
                {d.dayNum}
              </Box>
            </Stack>
          );
        })}
      </Box>

      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ px: 0.75, py: 0.5, borderRadius: "10px", bgcolor: "var(--surface-pill)" }}
      >
        <IconButton size="small" onClick={() => shiftHours(-1)} aria-label="Previous hour">
          <ChevronLeftRoundedIcon fontSize="small" />
        </IconButton>
        <Box
          component="input"
          type="time"
          value={timeInputValue}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleTimeChange(e.target.value)}
          className="tabular-nums"
          aria-label="Departure time"
          sx={{
            border: 0,
            outline: "none",
            bgcolor: "transparent",
            color: "var(--text-primary)",
            fontFamily: "var(--font-sans)",
            fontSize: "0.84rem",
            fontWeight: 700,
            textAlign: "center",
            colorScheme: "var(--color-scheme)",
            cursor: "pointer",
          }}
        />
        <IconButton size="small" onClick={() => shiftHours(1)} aria-label="Next hour">
          <ChevronRightRoundedIcon fontSize="small" />
        </IconButton>
      </Stack>

      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Stack direction="row" spacing={1}>
          {[
            { hr: 6, label: "6 AM" },
            { hr: 12, label: "12 PM" },
            { hr: 18, label: "6 PM" },
          ].map((item) => {
            const active = safeDate.getHours() === item.hr;
            return (
              <Box
                key={item.hr}
                component="button"
                type="button"
                onClick={() => setPresetHour(item.hr)}
                sx={{
                  border: 0,
                  bgcolor: "transparent",
                  cursor: "pointer",
                  p: 0,
                  fontSize: "0.7rem",
                  fontWeight: active ? 700 : 500,
                  color: active ? "var(--accent-primary)" : "var(--text-secondary)",
                  "&:hover": { color: "var(--text-primary)" },
                }}
              >
                {item.label}
              </Box>
            );
          })}
        </Stack>

        {onClose && (
          <Box
            component="button"
            type="button"
            onClick={onClose}
            sx={{
              border: 0,
              bgcolor: "transparent",
              color: "var(--accent-primary)",
              fontSize: "0.74rem",
              fontWeight: 700,
              cursor: "pointer",
              p: 0,
            }}
          >
            Done
          </Box>
        )}
      </Stack>
    </Stack>
  );
}
