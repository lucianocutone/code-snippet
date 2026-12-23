package biz.ideasoftware.devvault.repositories;

import java.util.List;

import org.springframework.stereotype.Service;

import biz.ideasoftware.devvault.interfaces.SnipperDao;
import biz.ideasoftware.devvault.interfaces.SnippetRepository;
import biz.ideasoftware.devvault.models.Snippet;

@Service("snippetDaoImpl")
public class SnippetDaoImpl implements SnipperDao {

    private final SnippetRepository snippetRepository;

    public SnippetDaoImpl(SnippetRepository snippetRepository) {
        this.snippetRepository = snippetRepository;
    }

    @Override
    public List<Snippet> getSnippets() {
        return snippetRepository.findAll();
    }

    @Override
    public Snippet getSnippetById(String id) {
        return snippetRepository.findById(Long.parseLong(id)).orElse(null);
    }

    @Override
    public Snippet createSnippet(Snippet snippet) {
        return snippetRepository.save(snippet);
    }

    @Override
    public Snippet updateSnippet(String id, Snippet snippet) {
        snippet.setId(Long.parseLong(id));
        return snippetRepository.save(snippet);
    }

    @Override
    public boolean deleteSnippet(String id) {
        snippetRepository.deleteById(Long.parseLong(id));
        return true;
    }
}
