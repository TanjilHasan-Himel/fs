import { useState } from "react";
import { Box, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

interface DeparturePickerProps {
  valueLocal: string;
  onChange: (nextLocal: string) => void;
  onClose?: () => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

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
  const minDay = new Date(today);
  const maxDay = new Date(today);
  maxDay.setDate(today.getDate() + 14);

  const [viewMonth, setViewMonth] = useState(
    () => new Date(safeDate.getFullYear(), safeDate.getMonth(), 1)
  );

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (Date | null)[] = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];

  const activeKey = `${safeDate.getFullYear()}-${safeDate.getMonth()}-${safeDate.getDate()}`;
  const headerMonth = viewMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const pad = (n: number) => String(n).padStart(2, "0");
  const timeInputValue = `${pad(safeDate.getHours())}:${pad(safeDate.getMinutes())}`;

  const selectDay = (d: Date) => {
    const next = new Date(d);
    next.setHours(safeDate.getHours(), safeDate.getMinutes(), 0, 0);
    onChange(toLocalIso(next));
  };

  const shiftHours = (deltaHours: number) => {
    const next = new Date(safeDate.getTime() + deltaHours * 3600 * 1000);
    if (next >= minDay && next <= new Date(maxDay.getTime() + 23 * 3600 * 1000)) {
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
    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    onChange(toLocalIso(now));
  };

  return (
    <Stack spacing={1.25}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Stack direction="row" alignItems="center" spacing={0.25}>
          <IconButton
            size="small"
            onClick={() => setViewMonth(new Date(year, month - 1, 1))}
            aria-label="Previous month"
          >
            <ChevronLeftRoundedIcon sx={{ fontSize: 17 }} />
          </IconButton>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.82rem" }}>
            {headerMonth}
          </Typography>
          <IconButton
            size="small"
            onClick={() => setViewMonth(new Date(year, month + 1, 1))}
            aria-label="Next month"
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
        {WEEKDAYS.map((w) => (
          <Typography key={w} sx={{ fontSize: "0.64rem", fontWeight: 600, color: "var(--text-muted)", pb: 0.35 }}>
            {w}
          </Typography>
        ))}

        {cells.map((d, idx) => {
          if (!d) return <Box key={`empty-${idx}`} />;
          const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
          const active = key === activeKey;
          const inForecast = d >= minDay && d <= maxDay;

          const btn = (
            <Box
              key={key}
              component="button"
              type="button"
              disabled={!inForecast}
              onClick={() => selectDay(d)}
              className="tabular-nums"
              sx={{
                width: 30,
                height: 30,
                mx: "auto",
                border: 0,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                cursor: inForecast ? "pointer" : "not-allowed",
                fontSize: "0.74rem",
                fontWeight: active ? 700 : 500,
                bgcolor: active ? "var(--accent-primary)" : "transparent",
                color: active
                  ? "var(--accent-primary-contrast)"
                  : inForecast
                    ? "var(--text-primary)"
                    : "var(--text-muted)",
                opacity: inForecast ? 1 : 0.38,
                transition: "background-color 120ms ease",
                "&:hover": inForecast
                  ? { bgcolor: active ? "var(--accent-primary-hover)" : "var(--surface-pill)" }
                  : undefined,
              }}
            >
              {d.getDate()}
            </Box>
          );

          return inForecast ? (
            btn
          ) : (
            <Tooltip key={key} title="Live hourly forecast available up to 14 days ahead" arrow>
              <span>{btn}</span>
            </Tooltip>
          );
        })}
      </Box>

      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ px: 0.75, py: 0.45, borderRadius: "10px", bgcolor: "var(--surface-pill)" }}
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
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.66rem" }}>
          Live Open-Meteo forecast: 14 days
        </Typography>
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
