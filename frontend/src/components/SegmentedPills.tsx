import { Box } from "@mui/material";

interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedPillsProps<T extends string | number> {
  value: T;
  options: readonly SegmentedOption<T>[];
  fullWidth?: boolean;
  onChange: (value: T) => void;
}

export function SegmentedPills<T extends string | number>({
  value,
  options,
  fullWidth = false,
  onChange,
}: SegmentedPillsProps<T>) {
  return (
    <Box
      role="tablist"
      sx={{
        display: fullWidth ? "flex" : "inline-flex",
        width: fullWidth ? "100%" : "auto",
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
              flex: fullWidth ? 1 : "0 0 auto",
              border: 0,
              outline: "none",
              cursor: "pointer",
              px: 1.25,
              py: 0.5,
              borderRadius: "var(--radius-pill)",
              fontSize: "0.73rem",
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
