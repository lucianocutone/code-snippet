package biz.ideasoftware.devvault.interfaces;

import org.springframework.data.jpa.repository.JpaRepository;

import biz.ideasoftware.devvault.models.Snippet;


public interface SnippetRepository extends JpaRepository<Snippet, Long> {

}
