package com.smartdoc.smartdocumentassistant.controller;

import com.smartdoc.smartdocumentassistant.dto.DocumentResponse;
import com.smartdoc.smartdocumentassistant.dto.DocumentUpdateRequest;
import com.smartdoc.smartdocumentassistant.entity.Document;
import com.smartdoc.smartdocumentassistant.entity.User;
import com.smartdoc.smartdocumentassistant.repository.DocumentRepository;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentRepository documentRepository;

    public DocumentController(DocumentRepository documentRepository) {
        this.documentRepository = documentRepository;
    }

    @PostMapping("/upload")
    public ResponseEntity<String> uploadDocument(
            @AuthenticationPrincipal User currentUser,
            @RequestParam String documentName,
            @RequestParam String documentType,
            @RequestParam MultipartFile file) {

        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body("Please select a file");
            }

            String contentType = file.getContentType();

            if (contentType == null ||
                    !(contentType.equals("application/pdf") ||
                            contentType.equals("image/jpeg") ||
                            contentType.equals("image/png"))) {
                return ResponseEntity.badRequest()
                        .body("Only PDF, JPG and PNG files are allowed");
            }

            Path uploadPath = Paths.get("uploads")
                    .toAbsolutePath().normalize();

            Files.createDirectories(uploadPath);

            String extension;

            if (contentType.equals("application/pdf")) {
                extension = ".pdf";
            } else if (contentType.equals("image/jpeg")) {
                extension = ".jpg";
            } else {
                extension = ".png";
            }

            String fileName = UUID.randomUUID() + extension;
            Path filePath = uploadPath.resolve(fileName);

            Files.copy(file.getInputStream(), filePath,
                    StandardCopyOption.REPLACE_EXISTING);

            Document document = new Document();
            document.setDocumentName(documentName);
            document.setDocumentType(documentType);
            document.setFilePath(filePath.toString());
            document.setUploadedAt(LocalDateTime.now());
            document.setUser(currentUser);

            documentRepository.save(document);

            return ResponseEntity.ok("Document uploaded successfully!");

        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body("Document upload failed");
        }
    }

    @GetMapping("/my-documents")
    public List<DocumentResponse> getMyDocuments(
            @AuthenticationPrincipal User currentUser) {

        return documentRepository.findByUserId(currentUser.getId())
                .stream()
                .map(document -> new DocumentResponse(
                        document.getId(),
                        document.getDocumentName(),
                        document.getDocumentType(),
                        document.getUploadedAt()
                ))
                .collect(Collectors.toList());
    }

    @GetMapping("/download/{documentId}")
    public ResponseEntity<Resource> downloadDocument(
            @PathVariable Long documentId,
            @AuthenticationPrincipal User currentUser) {

        try {
            Document document = documentRepository.findById(documentId)
                    .orElse(null);

            if (document == null ||
                    !document.getUser().getId().equals(currentUser.getId())) {
                return ResponseEntity.notFound().build();
            }

            Path filePath = Paths.get(document.getFilePath());

            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                return ResponseEntity.notFound().build();
            }

            String contentType = Files.probeContentType(filePath);

            if (contentType == null) {
                byte[] header = new byte[8];

                try (InputStream input = Files.newInputStream(filePath)) {
                    input.read(header);
                }

                if (header[0] == '%' && header[1] == 'P' &&
                        header[2] == 'D' && header[3] == 'F') {

                    contentType = "application/pdf";

                } else if ((header[0] & 0xFF) == 0xFF &&
                        (header[1] & 0xFF) == 0xD8) {

                    contentType = "image/jpeg";

                } else if ((header[0] & 0xFF) == 0x89 &&
                        header[1] == 'P' && header[2] == 'N' &&
                        header[3] == 'G') {

                    contentType = "image/png";

                } else {
                    contentType = "application/octet-stream";
                }
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "inline; filename=\"document\"")
                    .body(resource);

        } catch (IOException e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @DeleteMapping("/delete/{documentId}")
    public ResponseEntity<String> deleteDocument(
            @PathVariable Long documentId,
            @AuthenticationPrincipal User currentUser) {

        try {
            Document document = documentRepository.findById(documentId)
                    .orElse(null);

            if (document == null ||
                    !document.getUser().getId().equals(currentUser.getId())) {
                return ResponseEntity.notFound().build();
            }

            Path filePath = Paths.get(document.getFilePath());

            Files.deleteIfExists(filePath);

            documentRepository.delete(document);

            return ResponseEntity.ok("Document deleted successfully!");

        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body("Document deletion failed");
        }
    }

    @PutMapping("/update/{documentId}")
    public ResponseEntity<String> updateDocument(
            @PathVariable Long documentId,
            @RequestBody DocumentUpdateRequest request,
            @AuthenticationPrincipal User currentUser) {

        Document document = documentRepository.findById(documentId)
                .orElse(null);

        if (document == null ||
                !document.getUser().getId().equals(currentUser.getId())) {
            return ResponseEntity.notFound().build();
        }

        document.setDocumentName(request.getDocumentName());
        document.setDocumentType(request.getDocumentType());

        documentRepository.save(document);

        return ResponseEntity.ok("Document updated successfully!");
    }
}