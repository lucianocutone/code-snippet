package biz.ideasoftware.devvault.interfaces;

import biz.ideasoftware.devvault.models.Snippet;
import java.util.List;
import java.util.Optional;

public interface SnippetInterface {
    Snippet createSnippet(Snippet snippet);

    Optional<Snippet> updateSnippet(String id, Snippet snippet);

    List<Snippet> getSnippets();

    java.util.Optional<Snippet> getSnippetById(String id);

    boolean deleteSnippet(String id);
}
