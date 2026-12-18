package biz.ideasoftware.devvault.repositories;

import java.util.List;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import biz.ideasoftware.devvault.interfaces.SnipperDao;
import biz.ideasoftware.devvault.models.Snippet;

@Service
public class SnippetDaoImpl implements SnipperDao {

    private static final String SNIPPET_BY_ID = "/snippets/{id}";
    private final RestClient restClient;

    public SnippetDaoImpl(RestClient.Builder builder) {
        this.restClient = builder
                .baseUrl("http://localhost:3000")
                .defaultHeader("Accept", "application/json")
                .build();
    }

    @Override
    public List<Snippet> getSnippets() {
        return restClient.get()
                .uri("/snippets")
                .retrieve()
                .body(new ParameterizedTypeReference<List<Snippet>>() {
                });
    }

    @Override
    public Snippet getSnippetById(String id) {
        return restClient.get()
                .uri(SNIPPET_BY_ID, id)
                .retrieve()
                .body(Snippet.class);
    }

    @Override
    public Snippet createSnippet(Snippet snippet) {
        return restClient.post()
                .uri("/snippets")
                .contentType(MediaType.APPLICATION_JSON)
                .body(snippet)
                .retrieve()
                .body(Snippet.class);
    }

    @Override
    public Snippet updateSnippet(String id, Snippet snippet) {
        return restClient.put()
                .uri(SNIPPET_BY_ID, id)
                .contentType(MediaType.APPLICATION_JSON)
                .body(snippet)
                .retrieve()
                .body(Snippet.class);
    }

    @Override
    public boolean deleteSnippet(String id) {
        restClient.delete()
                .uri(SNIPPET_BY_ID, id)
                .retrieve()
                .toBodilessEntity();
        return true;
    }

}