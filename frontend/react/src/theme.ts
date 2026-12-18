import { createTheme, type PaletteMode } from "@mui/material";

export const createAppTheme = (mode: PaletteMode) =>
  createTheme({
    palette:
      mode === "light"
        ? {
            mode,
            primary: { main: "#2563eb" },
            secondary: { main: "#7c3aed" },
            background: { default: "#f5f7fb", paper: "#ffffff" },
          }
        : {
            mode,
            primary: { main: "#4fc3f7" },
            secondary: { main: "#c792ea" },
            background: { default: "#0d1117", paper: "#161b22" },
            text: { primary: "#e6edf3", secondary: "#9da7b3" },
            divider: "#30363d",
          },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      button: { textTransform: "none", fontWeight: 600 },
    },
  });
