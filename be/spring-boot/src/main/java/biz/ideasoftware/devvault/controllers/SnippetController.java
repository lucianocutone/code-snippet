package biz.ideasoftware.devvault.controllers;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import biz.ideasoftware.devvault.interfaces.SnippetInterface;
import biz.ideasoftware.devvault.models.Snippet;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController("snipperController")
@RequestMapping("/v1/api/snippets")
@CrossOrigin(origins = "http://localhost:4200")
@Tag(name = "Snippets", description = "Controller di prova")
public class SnippetController {

        private final SnippetInterface snippetService;

        public SnippetController(SnippetInterface snippetService) {
                this.snippetService = snippetService;
        }

        @Operation(summary = "Crea snippet", description = "Crea un nuovo snippet di codice")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "201", description = "Snippet creato con successo"),
                        @ApiResponse(responseCode = "400", description = "Dati dello snippet non validi"),
                        @ApiResponse(responseCode = "401", description = "Utente non autenticato")
        })
        @PostMapping("/")
        public ResponseEntity<Snippet> createSnippet(@RequestBody Snippet snippet) {
                Snippet createdSnippet = snippetService.createSnippet(snippet);
                return ResponseEntity.status(HttpStatus.CREATED).body(createdSnippet);
        }

        @Operation(summary = "Modifica snippet", description = "Aggiorna uno snippet esistente tramite il suo id")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Snippet aggiornato con successo"),
                        @ApiResponse(responseCode = "400", description = "Dati dello snippet non validi"),
                        @ApiResponse(responseCode = "401", description = "Utente non autenticato"),
                        @ApiResponse(responseCode = "403", description = "Non sei autorizzato a modificare questo snippet"),
                        @ApiResponse(responseCode = "404", description = "Snippet non trovato")
        })
        @PutMapping("/{id}")
        public ResponseEntity<Snippet> updateSnippet(@PathVariable("id") String id, @RequestBody Snippet snippet) {
                Optional<Snippet> updatedSnippet = snippetService.updateSnippet(id, snippet);
                return updatedSnippet.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
        }

        @Operation(summary = "Elenco snippet", description = "Restituisce la lista degli snippet dell'utente")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Lista degli snippet restituita"),
                        @ApiResponse(responseCode = "401", description = "Utente non autenticato")
        })
        @GetMapping("/")
        public ResponseEntity<List<Snippet>> getSnippets() {
                return ResponseEntity.ok(snippetService.getSnippets());
        }

        @Operation(summary = "Dettaglio snippet", description = "Restituisce uno snippet tramite il suo id")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "200", description = "Snippet restituito"),
                        @ApiResponse(responseCode = "401", description = "Utente non autenticato"),
                        @ApiResponse(responseCode = "403", description = "Non sei autorizzato a vedere questo snippet"),
                        @ApiResponse(responseCode = "404", description = "Snippet non trovato")
        })
        @GetMapping("/{id}")
        public ResponseEntity<Snippet> getSnippetById(@PathVariable("id") String id) {
                return snippetService.getSnippetById(id)
                                .map(ResponseEntity::ok)
                                .orElse(ResponseEntity.notFound().build());
        }

        @Operation(summary = "Elimina snippet", description = "Elimina uno snippet tramite il suo id")
        @ApiResponses(value = {
                        @ApiResponse(responseCode = "204", description = "Snippet eliminato con successo"),
                        @ApiResponse(responseCode = "401", description = "Utente non autenticato"),
                        @ApiResponse(responseCode = "403", description = "Non sei autorizzato a eliminare questo snippet"),
                        @ApiResponse(responseCode = "404", description = "Snippet non trovato")
        })
        @DeleteMapping("/{id}")
        public ResponseEntity<Void> deleteSnippet(@PathVariable("id") String id) {
                boolean deleted = snippetService.deleteSnippet(id);
                if (deleted) {
                        return ResponseEntity.noContent().build();
                } else {
                        return ResponseEntity.notFound().build();
                }
        }
}