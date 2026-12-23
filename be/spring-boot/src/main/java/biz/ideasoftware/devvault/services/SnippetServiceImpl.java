package biz.ideasoftware.devvault.services;

import java.util.Date;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;

import biz.ideasoftware.devvault.interfaces.SnipperDao;
import biz.ideasoftware.devvault.interfaces.SnippetInterface;
import biz.ideasoftware.devvault.models.Snippet;

@Service
public class SnippetServiceImpl implements SnippetInterface {

    private final SnipperDao snipperDao;

    public SnippetServiceImpl(@Qualifier("snippetRestImpl") SnipperDao snipperDao) {
        this.snipperDao = snipperDao;
    }

    @Override
    public Snippet createSnippet(Snippet snippet) {
        snippet.setCreatedAt(new Date());
        snippet.setUpdatedAt(new Date());
        return snipperDao.createSnippet(snippet);
    }

    @Override
    public Optional<Snippet> updateSnippet(String id, Snippet snippet) {
        try {
            return Optional.ofNullable(snipperDao.updateSnippet(id, snippet));
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty();
        }
    }

    @Override
    public List<Snippet> getSnippets() {
        return snipperDao.getSnippets();
    }

    @Override
    public Optional<Snippet> getSnippetById(String id) {
        try {
            return Optional.ofNullable(snipperDao.getSnippetById(id));
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty();
        }
    }

    @Override
    public boolean deleteSnippet(String id) {
        return snipperDao.deleteSnippet(id);
    }
}
