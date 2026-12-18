import AddIcon from "@mui/icons-material/Add";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import LightModeIcon from "@mui/icons-material/LightMode";
import MenuIcon from "@mui/icons-material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  InputBase,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  alpha,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useThemeMode } from "../context/ThemeContext";

type Format = "json" | "csv" | "xlsx" | "pdf";

interface Props {
  search: string;
  onSearch: (q: string) => void;
  onNew: () => void;
  onExport: (f: Format) => void;
  onMenu: () => void;
}

const EXPORTS: [Format, string][] = [
  ["json", "Esporta in JSON"],
  ["csv", "Esporta in CSV"],
  ["xlsx", "Esporta in Excel (.xlsx)"],
  ["pdf", "Esporta in PDF"],
];

export default function TopBar({
  search,
  onSearch,
  onNew,
  onExport,
  onMenu,
}: Props) {
  const { user, logout } = useAuth();
  const { mode, toggle } = useThemeMode();
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down("md"));
  const [text, setText] = useState(search);
  const [exportEl, setExportEl] = useState<HTMLElement | null>(null);
  const [userEl, setUserEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => onSearch(text), 300);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  const name = user?.display_name || user?.username || "";

  return (
    <AppBar
      position="fixed"
      color="default"
      elevation={0}
      sx={{
        zIndex: (t) => t.zIndex.drawer + 1,
        borderBottom: 1,
        borderColor: "divider",
        bgcolor: "background.paper",
      }}
    >
      <Toolbar sx={{ gap: 1 }}>
        {compact && (
          <IconButton edge="start" onClick={onMenu} aria-label="Apri menu">
            <MenuIcon />
          </IconButton>
        )}
        <Typography variant="h6" fontWeight={800} noWrap sx={{ mr: 2 }}>
          {"</>"} DevVault
        </Typography>
        <Box
          sx={{
            flex: 1,
            maxWidth: 480,
            bgcolor: (t) => alpha(t.palette.text.primary, 0.07),
            borderRadius: 2,
            px: 1.5,
          }}
        >
          <InputBase
            fullWidth
            placeholder="Cerca snippet…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            startAdornment={
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            }
          />
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Button
          color="inherit"
          startIcon={<FileDownloadIcon />}
          onClick={(e) => setExportEl(e.currentTarget)}
        >
          {compact ? "" : "Esporta"}
        </Button>
        <Menu
          anchorEl={exportEl}
          open={!!exportEl}
          onClose={() => setExportEl(null)}
        >
          {EXPORTS.map(([f, label]) => (
            <MenuItem
              key={f}
              onClick={() => {
                setExportEl(null);
                onExport(f);
              }}
            >
              {label}
            </MenuItem>
          ))}
        </Menu>
        <Button variant="contained" startIcon={<AddIcon />} onClick={onNew}>
          Nuovo
        </Button>
        <Tooltip title={mode === "dark" ? "Tema chiaro" : "Tema scuro"}>
          <IconButton onClick={toggle} aria-label="Cambia tema">
            {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
        </Tooltip>
        <IconButton
          onClick={(e) => setUserEl(e.currentTarget)}
          aria-label="Menu utente"
        >
          <Avatar sx={{ width: 32, height: 32, bgcolor: "primary.main" }}>
            {name.charAt(0).toUpperCase()}
          </Avatar>
        </IconButton>
        <Menu anchorEl={userEl} open={!!userEl} onClose={() => setUserEl(null)}>
          <MenuItem disabled sx={{ opacity: "1 !important" }}>
            <ListItemText primary={name} secondary={user?.email} />
          </MenuItem>
          <Divider />
          <MenuItem
            onClick={() => {
              setUserEl(null);
              logout();
            }}
          >
            Logout
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
