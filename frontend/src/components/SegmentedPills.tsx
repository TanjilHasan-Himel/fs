import { Box } from "@mui/material";

interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedPillsProps<T extends string | number> {
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
}

export function SegmentedPills<T extends string | number>({
  value,
  options,
  onChange,
}: SegmentedPillsProps<T>) {
  return (
    <Box
      role="tablist"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        bgcolor: "var(--surface-pill)",
        borderRadius: "var(--radius-pill)",
        p: "3px",
        gap: "2px",
      }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Box
            key={String(opt.value)}
            component="button"
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            sx={{
              border: 0,
              outline: "none",
              cursor: "pointer",
              px: 1.25,
              py: 0.45,
              borderRadius: "var(--radius-pill)",
              fontSize: "0.72rem",
              fontWeight: active ? 700 : 500,
              fontFamily: "var(--font-sans)",
              bgcolor: active ? "var(--surface-card)" : "transparent",
              color: active ? "var(--text-primary)" : "var(--text-secondary)",
              boxShadow: active ? "var(--shadow-card)" : "none",
              transition: "background-color 140ms ease, color 140ms ease, box-shadow 140ms ease",
              "&:hover": { color: "var(--text-primary)" },
            }}
          >
            {opt.label}
          </Box>
        );
      })}
    </Box>
  );
}
