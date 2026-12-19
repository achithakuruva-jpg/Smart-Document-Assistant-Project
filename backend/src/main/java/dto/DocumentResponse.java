package com.smartdoc.smartdocumentassistant.dto;

import java.time.LocalDateTime;

public class DocumentResponse {

    private Long id;
    private String documentName;
    private String documentType;
    private LocalDateTime uploadedAt;

    public DocumentResponse(Long id, String documentName,
                            String documentType, LocalDateTime uploadedAt) {
        this.id = id;
        this.documentName = documentName;
        this.documentType = documentType;
        this.uploadedAt = uploadedAt;
    }

    public Long getId() {
        return id;
    }

    public String getDocumentName() {
        return documentName;
    }

    public String getDocumentType() {
        return documentType;
    }

    public LocalDateTime getUploadedAt() {
        return uploadedAt;
    }
}