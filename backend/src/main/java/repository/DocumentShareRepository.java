package com.smartdoc.smartdocumentassistant.repository;

import com.smartdoc.smartdocumentassistant.entity.DocumentShare;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DocumentShareRepository extends JpaRepository<DocumentShare, Long> {

    Optional<DocumentShare> findByToken(String token);

}