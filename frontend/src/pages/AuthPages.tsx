import CodeIcon from "@mui/icons-material/Code";
import {
  Alert,
  Box,
  Button,
  Link,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AuthLayout({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Box
      sx={{ minHeight: "100vh", display: "grid", placeItems: "center", p: 2 }}
    >
      <Paper variant="outlined" sx={{ p: 4, width: "100%", maxWidth: 420 }}>
        <Stack alignItems="center" spacing={1} mb={3}>
          <CodeIcon color="primary" sx={{ fontSize: 40 }} />
          <Typography variant="h4" fontWeight={800}>
            DevVault
          </Typography>
          <Typography variant="subtitle1" color="text.secondary">
            {title}
          </Typography>
        </Stack>
        {children}
      </Paper>
    </Box>
  );
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v: Record<string, string> = {};
    if (!username.trim()) v.username = "Username o email obbligatorio";
    if (!password) v.password = "Password obbligatoria";
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    setError("");
    try {
      await login(username.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Credenziali non valide"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Accedi al tuo account">
      <Stack component="form" spacing={2} onSubmit={submit} noValidate>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Username o Email"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          error={!!errors.username}
          helperText={errors.username}
          autoComplete="username"
          autoFocus
        />
        <TextField
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={!!errors.password}
          helperText={errors.password}
          autoComplete="current-password"
        />
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          Accedi
        </Button>
        <Typography variant="body2" align="center">
          Non hai un account?{" "}
          <Link component={RouterLink} to="/register">
            Registrati
          </Link>
        </Typography>
      </Stack>
    </AuthLayout>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v: Record<string, string> = {};
    if (username.trim().length < 3) v.username = "Almeno 3 caratteri";
    if (!EMAIL_RE.test(email)) v.email = "Email non valida";
    if (password.length < 6) v.password = "Almeno 6 caratteri";
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    setError("");
    try {
      await register(username.trim(), email.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Registrazione non riuscita"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Crea un account">
      <Stack component="form" spacing={2} onSubmit={submit} noValidate>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          error={!!errors.username}
          helperText={errors.username}
          autoComplete="username"
          autoFocus
        />
        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={!!errors.email}
          helperText={errors.email}
          autoComplete="email"
        />
        <TextField
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={!!errors.password}
          helperText={errors.password}
          autoComplete="new-password"
        />
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          Registrati
        </Button>
        <Typography variant="body2" align="center">
          Hai già un account?{" "}
          <Link component={RouterLink} to="/login">
            Accedi
          </Link>
        </Typography>
      </Stack>
    </AuthLayout>
  );
}
