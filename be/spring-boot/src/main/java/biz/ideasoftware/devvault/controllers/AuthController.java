package biz.ideasoftware.devvault.controllers;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import biz.ideasoftware.devvault.interfaces.AuthInterface;
import biz.ideasoftware.devvault.models.LoginRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

@RestController("authController")
@RequestMapping("/v1/api/auth")
@CrossOrigin(origins = "http://localhost:4200")
@Tag(name = "Auth", description = "Controller di autenticazione")
public class AuthController {

        private final AuthInterface authService;

        public AuthController(AuthInterface authService) {
                this.authService = authService;
        }

        @Operation(summary = "Login utente", description = "Autentica l'utente con le sue credenziali")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Login effettuato con successo"),
                        @ApiResponse(responseCode = "400", description = "Richiesta non valida"),
                        @ApiResponse(responseCode = "401", description = "Credenziali non valide"),
                        @ApiResponse(responseCode = "403", description = "Account disabilitato o bloccato")
        })
        @SecurityRequirements
        @PostMapping("/login")
        public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
                return authService
                                .login(request.username(), request.password())
                                .<ResponseEntity<?>>map(ResponseEntity::ok)
                                .orElseGet(
                                                () -> ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                                                                .body(Map.of("message", "Credenziali non valide")));
        }

        @Operation(summary = "Registrazione utente", description = "Crea un nuovo account utente")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "201", description = "Utente registrato con successo"),
                        @ApiResponse(responseCode = "400", description = "Dati di registrazione non validi"),
                        @ApiResponse(responseCode = "409", description = "Username o email già in uso")
        })
        @SecurityRequirements
        @PostMapping("/register")
        public String register() {
                return "register";
        }

        @Operation(summary = "Logout utente", description = "Termina la sessione dell'utente corrente")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Logout effettuato con successo"),
                        @ApiResponse(responseCode = "401", description = "Utente non autenticato")
        })
        @PostMapping("/logout")
        public String logout() {
                return "logout";
        }

        @Operation(summary = "Password dimenticata", description = "Invia all'utente un'email con le istruzioni per reimpostare la password")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Email di reset inviata, se l'indirizzo è registrato"),
                        @ApiResponse(responseCode = "400", description = "Richiesta non valida")
        })
        @SecurityRequirements
        @PostMapping("/forgot-password")
        public String forgotPassword() {
                return "forgot-password";
        }

        @Operation(summary = "Reimposta password", description = "Imposta una nuova password tramite il token di reset ricevuto via email")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Password reimpostata con successo"),
                        @ApiResponse(responseCode = "400", description = "Token o password non validi"),
                        @ApiResponse(responseCode = "410", description = "Token di reset scaduto")
        })
        @PostMapping("/reset-password")
        public String resetPassword() {
                return "reset-password";
        }

        @Operation(summary = "Profilo utente corrente", description = "Restituisce i dati dell'utente autenticato")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Dati utente restituiti"),
                        @ApiResponse(responseCode = "401", description = "Utente non autenticato")
        })
        @GetMapping("/me")
        public Map<String, Object> me(@AuthenticationPrincipal Jwt jwt) {
                return Map.of("id", jwt.getClaim("uid"), "username", jwt.getSubject());
        }
}
