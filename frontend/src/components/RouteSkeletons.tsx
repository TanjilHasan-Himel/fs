import { Box, LinearProgress, Skeleton, Stack, Typography } from "@mui/material";

interface RouteSkeletonsProps {
  slowLoading: boolean;
}

export function RouteSkeletons({ slowLoading }: RouteSkeletonsProps) {
  return (
    <Box>
      <Box sx={{ px: 2, pt: 1.25, pb: 0.75 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={0.75}>
          <Typography variant="caption" sx={{ fontWeight: 600, color: "var(--accent-primary)" }}>
            {slowLoading
              ? "Waking up routing engine..."
              : "Sampling 3 routes & 48h weather..."}
          </Typography>
        </Stack>
        <LinearProgress
          sx={{
            height: 2,
            borderRadius: "var(--radius-pill)",
            bgcolor: "var(--surface-pill)",
            "& .MuiLinearProgress-bar": { bgcolor: "var(--accent-primary)" },
          }}
        />
      </Box>

      {[0, 1, 2].map((idx) => (
        <Box
          key={idx}
          sx={{
            px: 2,
            py: 1.4,
            borderLeft: idx === 0 ? "4px solid var(--accent-soft)" : "4px solid transparent",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Skeleton animation="wave" variant="text" width={58} height={22} />
              <Skeleton animation="wave" variant="text" width={46} height={18} />
              <Skeleton animation="wave" variant="text" width={72} height={16} />
            </Stack>
            <Skeleton animation="wave" variant="rounded" width={44} height={18} sx={{ borderRadius: "999px" }} />
          </Stack>
          <Skeleton animation="wave" variant="text" width="84%" height={16} sx={{ mt: 0.4 }} />
          <Skeleton
            animation="wave"
            variant="rounded"
            width="100%"
            height={3}
            sx={{ mt: 1, borderRadius: "999px" }}
          />
        </Box>
      ))}
    </Box>
  );
}
