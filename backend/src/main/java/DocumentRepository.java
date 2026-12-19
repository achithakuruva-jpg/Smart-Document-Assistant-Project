package com.smartdoc.smartdocumentassistant.repository;

import com.smartdoc.smartdocumentassistant.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentRepository extends JpaRepository<Document, Long> {

    List<Document> findByUserId(Long userId);

}
