package com.smartdoc.smartdocumentassistant.controller;

import com.smartdoc.smartdocumentassistant.entity.Document;
import com.smartdoc.smartdocumentassistant.entity.DocumentShare;
import com.smartdoc.smartdocumentassistant.entity.User;
import com.smartdoc.smartdocumentassistant.repository.DocumentRepository;
import com.smartdoc.smartdocumentassistant.repository.DocumentShareRepository;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/shares")
public class DocumentShareController {

    private final DocumentRepository documentRepository;
    private final DocumentShareRepository documentShareRepository;

    public DocumentShareController(
            DocumentRepository documentRepository,
            DocumentShareRepository documentShareRepository) {

        this.documentRepository = documentRepository;
        this.documentShareRepository = documentShareRepository;
    }

    @PostMapping("/create/{documentId}")
    public ResponseEntity<?> createShare(
            @PathVariable Long documentId,
            @AuthenticationPrincipal User currentUser) {

        Document document = documentRepository.findById(documentId)
                .orElse(null);

        if (document == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Document not found");
        }

        if (currentUser == null ||
                !document.getUser().getId().equals(currentUser.getId())) {

            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("You cannot share this document");
        }

        DocumentShare share = new DocumentShare();

        LocalDateTime now = LocalDateTime.now();

        share.setDocument(document);
        share.setToken(UUID.randomUUID().toString());
        share.setCreatedAt(now);
        share.setExpiresAt(now.plusMinutes(10));
        share.setRevoked(false);

        documentShareRepository.save(share);

        return ResponseEntity.ok(Map.of(
                "message", "Xerox sharing link created successfully",
                "shareId", share.getId(),
                "token", share.getToken(),
                "expiresAt", share.getExpiresAt()
        ));
    }

    @GetMapping(value = "/access/{token}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> accessSharedDocument(
            @PathVariable String token) {

        DocumentShare share = getValidShare(token);

        if (share == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("<h2>Sharing link is invalid, expired or revoked.</h2>");
        }

        try {
            Path filePath = Path.of(share.getDocument().getFilePath());

            if (!Files.exists(filePath)) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("<h2>Document file not found.</h2>");
            }

            String fileType = detectFileType(filePath);

            int pageCount;

            if ("application/pdf".equals(fileType)) {

                try (PDDocument pdf = Loader.loadPDF(filePath.toFile())) {
                    pageCount = pdf.getNumberOfPages();
                }

            } else if ("image/jpeg".equals(fileType) ||
                    "image/png".equals(fileType)) {

                pageCount = 1;

            } else {
                return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                        .body("<h2>Unsupported document format.</h2>");
            }

            StringBuilder pages = new StringBuilder();

            // Corrected page image URL
            for (int i = 0; i < pageCount; i++) {

                pages.append("""
                        <div class="page">
                            <img src="/api/shares/document/""")
                        .append(token)
                        .append("/page/")
                        .append(i)
                        .append("""
                                " alt="Document page">
                        </div>
                        """);
            }

            String html = """
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <meta name="viewport" content="width=device-width, initial-scale=1.0">
                        <title>Secure Document Viewer</title>

                        <style>
                            body {
                                margin: 0;
                                font-family: Arial, sans-serif;
                                background: #eeeeee;
                                text-align: center;
                            }

                            .header {
                                background: #173b68;
                                color: white;
                                padding: 18px;
                            }

                            .print-button {
                                background: #1769aa;
                                color: white;
                                border: none;
                                padding: 13px 25px;
                                margin: 15px;
                                border-radius: 6px;
                                font-size: 16px;
                                cursor: pointer;
                            }

                            .print-button:hover {
                                background: #12558a;
                            }

                            .page {
                                margin: 15px auto;
                                max-width: 900px;
                                background: white;
                                padding: 10px;
                                box-sizing: border-box;
                                box-shadow: 0 2px 8px #aaaaaa;
                            }

                            .page img {
                                width: 100%;
                                height: auto;
                                display: block;
                            }

                            .message {
                                color: #555;
                                padding: 8px;
                                font-size: 13px;
                            }

                            @media print {
                                body {
                                    background: white;
                                }

                                .header, .print-button, .message {
                                    display: none;
                                }

                                .page {
                                    margin: 0;
                                    padding: 0;
                                    box-shadow: none;
                                    page-break-after: always;
                                    break-after: page;
                                }

                                .page:last-child {
                                    page-break-after: auto;
                                    break-after: auto;
                                }

                                .page img {
                                    width: 100%;
                                }
                            }
                        </style>
                    </head>

                    <body>

                        <div class="header">
                            <h2>Secure Document Viewer</h2>
                            <p>Temporary Xerox Access</p>
                        </div>

                        <button class="print-button" onclick="printDocument()">
                            Print Document
                        </button>

                        <div class="message">
                            This document is available temporarily.
                        </div>

                        <div id="documentPages">
                            PAGES_PLACEHOLDER
                        </div>

                        <script>
                            async function printDocument() {

                                const images = Array.from(
                                    document.querySelectorAll(".page img")
                                );

                                try {
                                    await Promise.all(
                                        images.map(img => {
                                            if (img.complete) {
                                                return img.naturalWidth > 0
                                                    ? Promise.resolve()
                                                    : Promise.reject(
                                                        new Error("Document image failed to load")
                                                    );
                                            }

                                            return new Promise((resolve, reject) => {
                                                img.onload = resolve;
                                                img.onerror = () => reject(
                                                    new Error("Document image failed to load")
                                                );
                                            });
                                        })
                                    );

                                    window.print();

                                } catch (error) {
                                    alert("Document images are not loaded. Please refresh and try again.");
                                    console.error(error);
                                }
                            }
                        </script>

                    </body>
                    </html>
                    """;

            html = html.replace("PAGES_PLACEHOLDER", pages.toString());

            return ResponseEntity.ok()
                    .header(HttpHeaders.CACHE_CONTROL,
                            "no-store, no-cache, must-revalidate")
                    .header(HttpHeaders.PRAGMA, "no-cache")
                    .header(HttpHeaders.EXPIRES, "0")
                    .contentType(MediaType.TEXT_HTML)
                    .body(html);

        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body("<h2>Unable to open document.</h2>");
        }
    }

    @GetMapping("/document/{token}/page/{pageNumber}")
    public ResponseEntity<?> getDocumentPage(
            @PathVariable String token,
            @PathVariable int pageNumber) {

        DocumentShare share = getValidShare(token);

        if (share == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Sharing link is invalid, expired or revoked");
        }

        try {
            Path filePath = Path.of(share.getDocument().getFilePath());

            if (!Files.exists(filePath)) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Document file not found");
            }

            String fileType = detectFileType(filePath);

            BufferedImage image;

            if ("application/pdf".equals(fileType)) {

                try (PDDocument pdf = Loader.loadPDF(filePath.toFile())) {

                    if (pageNumber < 0 ||
                            pageNumber >= pdf.getNumberOfPages()) {

                        return ResponseEntity.badRequest()
                                .body("Invalid page number");
                    }

                    PDFRenderer renderer = new PDFRenderer(pdf);

                    image = renderer.renderImageWithDPI(pageNumber, 150);
                }

            } else if ("image/jpeg".equals(fileType) ||
                    "image/png".equals(fileType)) {

                if (pageNumber != 0) {
                    return ResponseEntity.badRequest()
                            .body("Invalid page number");
                }

                image = ImageIO.read(filePath.toFile());

                if (image == null) {
                    return ResponseEntity.badRequest()
                            .body("Unable to read image");
                }

            } else {
                return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                        .body("Unsupported document format");
            }

            ByteArrayOutputStream output = new ByteArrayOutputStream();

            ImageIO.write(image, "PNG", output);

            return ResponseEntity.ok()
                    .contentType(MediaType.IMAGE_PNG)
                    .header(HttpHeaders.CACHE_CONTROL,
                            "no-store, no-cache, must-revalidate")
                    .header(HttpHeaders.PRAGMA, "no-cache")
                    .header(HttpHeaders.EXPIRES, "0")
                    .body(output.toByteArray());

        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity.internalServerError()
                    .body("Unable to render document page");
        }
    }

    private String detectFileType(Path filePath) throws Exception {

        byte[] header = new byte[8];

        try (var input = Files.newInputStream(filePath)) {
            input.read(header);
        }

        if (header[0] == '%' &&
                header[1] == 'P' &&
                header[2] == 'D' &&
                header[3] == 'F') {

            return "application/pdf";
        }

        if ((header[0] & 0xFF) == 0xFF &&
                (header[1] & 0xFF) == 0xD8) {

            return "image/jpeg";
        }

        if ((header[0] & 0xFF) == 0x89 &&
                header[1] == 'P' &&
                header[2] == 'N' &&
                header[3] == 'G') {

            return "image/png";
        }

        return "unsupported";
    }

    private DocumentShare getValidShare(String token) {

        LocalDateTime now = LocalDateTime.now();

        System.out.println("==================================");
        System.out.println("Java Current Time: " + now);
        System.out.println("Token: " + token);

        DocumentShare share = documentShareRepository.findByToken(token)
                .orElse(null);

        if (share != null) {
            System.out.println("Created At: " + share.getCreatedAt());
            System.out.println("Expires At: " + share.getExpiresAt());
            System.out.println("Revoked: " + share.isRevoked());
        } else {
            System.out.println("Share not found in database!");
            return null;
        }

        if (share.isRevoked()) {
            System.out.println("Share is revoked!");
            return null;
        }

        if (share.getExpiresAt() == null) {
            System.out.println("Expiry time is missing!");
            return null;
        }

        if (!now.isBefore(share.getExpiresAt())) {
            System.out.println("Share has expired!");
            return null;
        }

        System.out.println("Share is VALID!");
        System.out.println("==================================");

        return share;
    }

    @DeleteMapping("/revoke/{shareId}")
    public ResponseEntity<?> revokeShare(
            @PathVariable Long shareId,
            @AuthenticationPrincipal User currentUser) {

        DocumentShare share = documentShareRepository.findById(shareId)
                .orElse(null);

        if (share == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Share link not found");
        }

        if (currentUser == null ||
                !share.getDocument().getUser().getId()
                        .equals(currentUser.getId())) {

            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("You cannot revoke this share link");
        }

        share.setRevoked(true);
        documentShareRepository.save(share);

        return ResponseEntity.ok(
                "Sharing access revoked successfully"
        );
    }
}
