package biz.ideasoftware.devvault.interfaces;

import java.util.List;
import java.util.Optional;

import biz.ideasoftware.devvault.models.Snippet;

public interface SnippetInterface {
    Snippet createSnippet(Snippet snippet);

    Optional<Snippet> updateSnippet(String id, Snippet snippet);

    List<Snippet> getSnippets();

    java.util.Optional<Snippet> getSnippetById(String id);

    boolean deleteSnippet(String id);

}
