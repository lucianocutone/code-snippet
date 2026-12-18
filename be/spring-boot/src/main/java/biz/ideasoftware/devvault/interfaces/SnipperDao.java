package biz.ideasoftware.devvault.interfaces;

import biz.ideasoftware.devvault.models.Snippet;
import java.util.List;

public interface SnipperDao {

    List<Snippet> getSnippets();

    Snippet getSnippetById(String id);

    Snippet createSnippet(Snippet snippet);

    Snippet updateSnippet(String id, Snippet snippet);

    boolean deleteSnippet(String id);
}
