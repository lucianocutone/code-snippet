package biz.ideasoftware.devvault.interfaces;

import java.util.List;

import biz.ideasoftware.devvault.models.Snippet;

public interface SnipperDao {

    List<Snippet> getSnippets();

    Snippet getSnippetById(String id);

    Snippet createSnippet(Snippet snippet);

    Snippet updateSnippet(String id, Snippet snippet);

    boolean deleteSnippet(String id);

}
