import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import {
  Box,
  Card,
  CardActions,
  CardContent,
  Chip,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  oneDark,
  oneLight,
} from "react-syntax-highlighter/dist/esm/styles/prism";
import type { Snippet } from "../api/client";
import { useThemeMode } from "../context/ThemeContext";

interface Props {
  snippet: Snippet;
  onCopy: (s: Snippet) => void;
  onFavorite: (s: Snippet) => void;
  onEdit: (s: Snippet) => void;
  onDelete: (s: Snippet) => void;
  onTag: (tag: string) => void;
}

const PREVIEW_LINES = 12;

export default function SnippetCard({
  snippet: s,
  onCopy,
  onFavorite,
  onEdit,
  onDelete,
  onTag,
}: Props) {
  const { mode } = useThemeMode();
  const lines = s.code.split("\n");
  const preview =
    lines.slice(0, PREVIEW_LINES).join("\n") +
    (lines.length > PREVIEW_LINES ? "\n…" : "");

  return (
    <Card
      variant="outlined"
      sx={{ height: "100%", display: "flex", flexDirection: "column" }}
    >
      <CardContent sx={{ flexGrow: 1, minWidth: 0 }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
          mb={0.5}
        >
          <Typography variant="h6" noWrap title={s.title}>
            {s.title}
          </Typography>
          <Chip size="small" color="primary" label={s.language} />
        </Stack>
        {s.description && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {s.description}
          </Typography>
        )}
        <Box sx={{ borderRadius: 1, overflow: "hidden" }}>
          <SyntaxHighlighter
            language={s.language}
            style={mode === "dark" ? oneDark : oneLight}
            customStyle={{ margin: 0, maxHeight: 260, fontSize: 12 }}
            wrapLongLines
          >
            {preview}
          </SyntaxHighlighter>
        </Box>
        {s.tags.length > 0 && (
          <Stack direction="row" flexWrap="wrap" gap={0.5} mt={1.5}>
            {s.tags.map((t) => (
              <Chip
                key={t}
                size="small"
                variant="outlined"
                label={`#${t}`}
                onClick={() => onTag(t)}
              />
            ))}
          </Stack>
        )}
      </CardContent>
      <CardActions sx={{ justifyContent: "space-between", px: 1.5 }}>
        <Tooltip title="Copia codice">
          <IconButton onClick={() => onCopy(s)} aria-label="Copia codice">
            <ContentCopyIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Box>
          <Tooltip
            title={
              s.is_favorite ? "Rimuovi dai preferiti" : "Aggiungi ai preferiti"
            }
          >
            <IconButton
              onClick={() => onFavorite(s)}
              aria-label="Preferito"
              color={s.is_favorite ? "warning" : "default"}
            >
              {s.is_favorite ? (
                <StarIcon fontSize="small" />
              ) : (
                <StarBorderIcon fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
          <Tooltip title="Modifica">
            <IconButton onClick={() => onEdit(s)} aria-label="Modifica">
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Elimina">
            <IconButton onClick={() => onDelete(s)} aria-label="Elimina">
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </CardActions>
    </Card>
  );
}
