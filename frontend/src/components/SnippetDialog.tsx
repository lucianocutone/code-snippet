import {
  Alert,
  Autocomplete,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
} from "@mui/material";
import { useEffect, useState, type KeyboardEvent } from "react";
import { errorMessage, type Snippet, type SnippetInput } from "../api/client";
import { LANGUAGES } from "../languages";

interface Props {
  open: boolean;
  snippet: Snippet | null;
  tagOptions: string[];
  onClose: () => void;
  onSave: (data: SnippetInput, id?: number) => Promise<void>;
}

const EMPTY: SnippetInput = {
  title: "",
  description: "",
  code: "",
  language: "javascript",
  tags: [],
  is_favorite: false,
};

export default function SnippetDialog({
  open,
  snippet,
  tagOptions,
  onClose,
  onSave,
}: Props) {
  const [form, setForm] = useState<SnippetInput>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      snippet
        ? {
            title: snippet.title,
            description: snippet.description ?? "",
            code: snippet.code,
            language: snippet.language,
            tags: snippet.tags,
            is_favorite: snippet.is_favorite,
          }
        : EMPTY,
    );
    setErrors({});
    setError("");
  }, [open, snippet]);

  const set = <K extends keyof SnippetInput>(k: K, v: SnippetInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const onCodeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const el = e.target as HTMLTextAreaElement;
    const { selectionStart: a, selectionEnd: b, value } = el;
    set("code", value.slice(0, a) + "  " + value.slice(b));
    requestAnimationFrame(() => el.setSelectionRange(a + 2, a + 2));
  };

  const submit = async () => {
    const v: Record<string, string> = {};
    if (!form.title.trim()) v.title = "Titolo obbligatorio";
    if (!form.code.trim()) v.code = "Codice obbligatorio";
    if (!form.language.trim()) v.language = "Linguaggio obbligatorio";
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    setError("");
    try {
      await onSave({ ...form, title: form.title.trim() }, snippet?.id);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        {snippet ? "Modifica snippet" : "Nuovo snippet"}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              label="Titolo"
              fullWidth
              required
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              error={!!errors.title}
              helperText={errors.title}
              autoFocus
            />
            <TextField
              select
              label="Linguaggio"
              sx={{ minWidth: 200 }}
              value={form.language}
              onChange={(e) => set("language", e.target.value)}
              error={!!errors.language}
              helperText={errors.language}
            >
              {[...new Set([...LANGUAGES, form.language])].map((l) => (
                <MenuItem key={l} value={l}>
                  {l}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
          <TextField
            label="Descrizione"
            fullWidth
            multiline
            minRows={2}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
          <TextField
            label="Codice"
            fullWidth
            multiline
            minRows={10}
            maxRows={22}
            required
            value={form.code}
            onChange={(e) => set("code", e.target.value)}
            onKeyDown={onCodeKey}
            error={!!errors.code}
            helperText={errors.code}
            slotProps={{ htmlInput: { spellCheck: false } }}
            sx={{
              "& textarea": {
                fontFamily:
                  '"Fira Code", "JetBrains Mono", Menlo, Consolas, monospace',
                fontSize: 13,
                tabSize: 2,
              },
            }}
          />
          <Autocomplete
            multiple
            freeSolo
            options={tagOptions}
            value={form.tags}
            onChange={(_, v) =>
              set("tags", [
                ...new Set(
                  v.map((t) => t.trim().toLowerCase()).filter(Boolean),
                ),
              ])
            }
            renderTags={(value, getTagProps) =>
              value.map((t, i) => {
                const { key, ...rest } = getTagProps({ index: i });
                return (
                  <Chip
                    variant="outlined"
                    size="small"
                    label={t}
                    key={key}
                    {...rest}
                  />
                );
              })
            }
            renderInput={(p) => (
              <TextField
                {...p}
                label="Tag"
                placeholder="Premi Invio per aggiungere"
              />
            )}
          />
          <FormControlLabel
            label="Preferito"
            control={
              <Switch
                checked={form.is_favorite}
                onChange={(e) => set("is_favorite", e.target.checked)}
              />
            }
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Annulla</Button>
        <Button variant="contained" onClick={submit} disabled={busy}>
          Salva
        </Button>
      </DialogActions>
    </Dialog>
  );
}
