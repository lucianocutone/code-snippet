import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar,
  Toolbar,
  Typography,
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useCallback, useEffect, useState } from "react";
import {
  api,
  downloadExport,
  errorMessage,
  filterParams,
  type Filters,
  type Snippet,
  type SnippetInput,
  type TagCount,
} from "../api/client";
import Sidebar from "../components/Sidebar";
import SnippetCard from "../components/SnippetCard";
import SnippetDialog from "../components/SnippetDialog";
import TopBar from "../components/TopBar";

const INITIAL: Filters = { q: "", tag: "", language: "", favorite: false };

export default function Dashboard() {
  const [filters, setFilters] = useState<Filters>(INITIAL);
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [tags, setTags] = useState<TagCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [editing, setEditing] = useState<Snippet | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Snippet | null>(null);
  const [toast, setToast] = useState<{
    msg: string;
    severity: "success" | "error";
  } | null>(null);

  const notify = (msg: string, severity: "success" | "error" = "success") =>
    setToast({ msg, severity });
  const patch = (p: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...p }));
    setDrawer(false);
  };

  const loadSnippets = useCallback(async () => {
    try {
      const { data } = await api.get<Snippet[]>("/devvault/v1/snippets", {
        params: filterParams(filters),
      });
      setSnippets(data);
    } catch (e) {
      setToast({
        msg: errorMessage(e, "Errore nel caricamento degli snippet"),
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadTags = useCallback(async () => {
    try {
      setTags((await api.get<TagCount[]>("/devvault/v1/tags")).data);
    } catch {
      /* i conteggi tag non sono critici */
    }
  }, []);

  useEffect(() => {
    loadSnippets();
  }, [loadSnippets]);
  useEffect(() => {
    loadTags();
  }, [loadTags]);

  const refresh = () => Promise.all([loadSnippets(), loadTags()]);

  const save = async (data: SnippetInput, id?: number) => {
    if (id) await api.put(`/devvault/v1/snippets/${id}`, data);
    else await api.post("/devvault/v1/snippets", data);
    setDialogOpen(false);
    notify(id ? "Snippet aggiornato" : "Snippet creato");
    await refresh();
  };

  const remove = async () => {
    if (!toDelete) return;
    try {
      await api.delete(`/devvault/v1/snippets/${toDelete.id}`);
      notify("Snippet eliminato");
      await refresh();
    } catch (e) {
      notify(errorMessage(e), "error");
    }
    setToDelete(null);
  };

  const favorite = async (s: Snippet) => {
    try {
      const { data } = await api.patch<Snippet>(
        `/devvault/v1/snippets/${s.id}/favorite`,
      );
      setSnippets((list) =>
        filters.favorite && !data.is_favorite
          ? list.filter((x) => x.id !== s.id)
          : list.map((x) => (x.id === s.id ? data : x)),
      );
    } catch (e) {
      notify(errorMessage(e), "error");
    }
  };

  const copy = async (s: Snippet) => {
    try {
      await navigator.clipboard.writeText(s.code);
      notify("Copiato!");
    } catch {
      notify("Impossibile copiare negli appunti", "error");
    }
  };

  const exportAs = async (format: "json" | "csv" | "xlsx" | "pdf") => {
    try {
      await downloadExport(format, filters);
    } catch (e) {
      // Con responseType blob l'errore JSON arriva come Blob: lo si legge per mostrare il messaggio reale.
      let msg = "Esportazione non riuscita";
      const blob = (e as { response?: { data?: unknown } }).response?.data;
      if (blob instanceof Blob) {
        try {
          msg = JSON.parse(await blob.text()).message ?? msg;
        } catch {
          /* messaggio di default */
        }
      }
      notify(msg, "error");
    }
  };

  return (
    <Box sx={{ display: "flex" }}>
      <TopBar
        search={filters.q}
        onSearch={(q) => setFilters((f) => (f.q === q ? f : { ...f, q }))}
        onNew={() => {
          setEditing(null);
          setDialogOpen(true);
        }}
        onExport={exportAs}
        onMenu={() => setDrawer(true)}
      />
      <Sidebar
        filters={filters}
        tags={tags}
        open={drawer}
        onClose={() => setDrawer(false)}
        onChange={patch}
      />
      <Box component="main" sx={{ flexGrow: 1, p: 3, minWidth: 0 }}>
        <Toolbar />
        {loading ? (
          <Box sx={{ display: "grid", placeItems: "center", mt: 10 }}>
            <CircularProgress />
          </Box>
        ) : snippets.length === 0 ? (
          <Typography color="text.secondary" align="center" sx={{ mt: 10 }}>
            Nessuno snippet trovato. Creane uno con “Nuovo”.
          </Typography>
        ) : (
          <Grid container spacing={2}>
            {snippets.map((s) => (
              <Grid key={s.id} size={{ xs: 12, lg: 6, xl: 4 }}>
                <SnippetCard
                  snippet={s}
                  onCopy={copy}
                  onFavorite={favorite}
                  onTag={(tag) => patch({ tag })}
                  onEdit={(x) => {
                    setEditing(x);
                    setDialogOpen(true);
                  }}
                  onDelete={setToDelete}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      <SnippetDialog
        open={dialogOpen}
        snippet={editing}
        tagOptions={tags.map((t) => t.name)}
        onClose={() => setDialogOpen(false)}
        onSave={save}
      />

      <Dialog open={!!toDelete} onClose={() => setToDelete(null)}>
        <DialogTitle>Eliminare lo snippet?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            “{toDelete?.title}” verrà eliminato definitivamente.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Annulla</Button>
          <Button color="error" onClick={remove}>
            Elimina
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!toast}
        autoHideDuration={2500}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={toast?.severity ?? "success"}
          variant="filled"
          onClose={() => setToast(null)}
        >
          {toast?.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
