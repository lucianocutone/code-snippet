import AllInboxIcon from "@mui/icons-material/AllInbox";
import StarIcon from "@mui/icons-material/Star";
import {
  Badge,
  Box,
  Divider,
  Drawer,
  FormControl,
  InputLabel,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  MenuItem,
  Select,
  Toolbar,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { LANGUAGES } from "../languages";
import type { Filters, TagCount } from "../api/client";

export const DRAWER_WIDTH = 260;

interface Props {
  filters: Filters;
  tags: TagCount[];
  open: boolean;
  onClose: () => void;
  onChange: (patch: Partial<Filters>) => void;
}

export default function Sidebar({
  filters,
  tags,
  open,
  onClose,
  onChange,
}: Props) {
  const theme = useTheme();
  const permanent = useMediaQuery(theme.breakpoints.up("md"));

  return (
    <Drawer
      variant={permanent ? "permanent" : "temporary"}
      open={permanent || open}
      onClose={onClose}
      ModalProps={{ keepMounted: true }}
      sx={{
        width: permanent ? DRAWER_WIDTH : 0,
        flexShrink: 0,
        "& .MuiDrawer-paper": { width: DRAWER_WIDTH, boxSizing: "border-box" },
      }}
    >
      <Box sx={{ overflow: "auto" }}>
        <Toolbar />
        <List dense>
          <ListItemButton
            selected={!filters.favorite}
            onClick={() => onChange({ favorite: false })}
          >
            <ListItemIcon>
              <AllInboxIcon />
            </ListItemIcon>
            <ListItemText primary="Tutti gli snippet" />
          </ListItemButton>
          <ListItemButton
            selected={filters.favorite}
            onClick={() => onChange({ favorite: true })}
          >
            <ListItemIcon>
              <StarIcon />
            </ListItemIcon>
            <ListItemText primary="Preferiti" />
          </ListItemButton>
        </List>
        <Divider />
        <Box sx={{ p: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel id="lang-label">Linguaggio</InputLabel>
            <Select
              labelId="lang-label"
              label="Linguaggio"
              value={filters.language}
              onChange={(e) => onChange({ language: e.target.value })}
            >
              <MenuItem value="">Tutti i linguaggi</MenuItem>
              {LANGUAGES.map((l) => (
                <MenuItem key={l} value={l}>
                  {l}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
        <Divider />
        <List
          dense
          subheader={
            <ListSubheader sx={{ bgcolor: "transparent" }}>Tag</ListSubheader>
          }
        >
          {tags.length === 0 && (
            <ListItemText sx={{ px: 2 }} secondary="Nessun tag" />
          )}
          {tags.map((t) => (
            <ListItemButton
              key={t.name}
              selected={filters.tag === t.name}
              onClick={() =>
                onChange({ tag: filters.tag === t.name ? "" : t.name })
              }
            >
              <ListItemText primary={`#${t.name}`} />
              <Badge
                badgeContent={t.count}
                color="primary"
                max={999}
                showZero
                sx={{ mr: 1.5 }}
              />
            </ListItemButton>
          ))}
        </List>
      </Box>
    </Drawer>
  );
}
