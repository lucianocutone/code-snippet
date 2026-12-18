package biz.ideasoftware.devvault.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController("authController")
@RequestMapping("/v1/api/auth")
public class AuthController {

    @Operation(summary = "Login utente", description = "Autentica l'utente con le sue credenziali")
    @ApiResponses(
            value = {
                @ApiResponse(responseCode = "200", description = "Login effettuato con successo"),
                @ApiResponse(responseCode = "400", description = "Richiesta non valida"),
                @ApiResponse(responseCode = "401", description = "Credenziali non valide"),
                @ApiResponse(responseCode = "403", description = "Account disabilitato o bloccato")
            })
    @PostMapping("/login")
    public String login() {
        return "login";
    }

    @Operation(summary = "Registrazione utente", description = "Crea un nuovo account utente")
    @ApiResponses(
            value = {
                @ApiResponse(responseCode = "201", description = "Utente registrato con successo"),
                @ApiResponse(
                        responseCode = "400",
                        description = "Dati di registrazione non validi"),
                @ApiResponse(responseCode = "409", description = "Username o email già in uso")
            })
    @PostMapping("/register")
    public String register() {
        return "register";
    }

    @Operation(summary = "Logout utente", description = "Termina la sessione dell'utente corrente")
    @ApiResponses(
            value = {
                @ApiResponse(responseCode = "200", description = "Logout effettuato con successo"),
                @ApiResponse(responseCode = "401", description = "Utente non autenticato")
            })
    @PostMapping("/logout")
    public String logout() {
        return "logout";
    }

    @Operation(
            summary = "Password dimenticata",
            description = "Invia all'utente un'email con le istruzioni per reimpostare la password")
    @ApiResponses(
            value = {
                @ApiResponse(
                        responseCode = "200",
                        description = "Email di reset inviata, se l'indirizzo è registrato"),
                @ApiResponse(responseCode = "400", description = "Richiesta non valida")
            })
    @PostMapping("/forgot-password")
    public String forgotPassword() {
        return "forgot-password";
    }

    @Operation(
            summary = "Reimposta password",
            description = "Imposta una nuova password tramite il token di reset ricevuto via email")
    @ApiResponses(
            value = {
                @ApiResponse(
                        responseCode = "200",
                        description = "Password reimpostata con successo"),
                @ApiResponse(responseCode = "400", description = "Token o password non validi"),
                @ApiResponse(responseCode = "410", description = "Token di reset scaduto")
            })
    @PostMapping("/reset-password")
    public String resetPassword() {
        return "reset-password";
    }

    @Operation(
            summary = "Profilo utente corrente",
            description = "Restituisce i dati dell'utente autenticato")
    @ApiResponses(
            value = {
                @ApiResponse(responseCode = "200", description = "Dati utente restituiti"),
                @ApiResponse(responseCode = "401", description = "Utente non autenticato")
            })
    @PostMapping("/me")
    public String me() {
        return "me";
    }
}
