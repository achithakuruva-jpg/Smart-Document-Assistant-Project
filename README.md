# Smart Document Assistant

## 1. Objective

The primary objective of Smart Document Assistant is to develop a simple, accessible, and user-friendly digital document management system, especially for people with limited digital literacy.

The application eliminates complicated navigation and manual document searching through a Telugu voice assistant that understands user commands, automatically retrieves the requested document, and generates a QR code when the user requests sharing or printing.

It also aims to protect sensitive documents during printing by providing temporary QR-based access instead of requiring users to leave permanent document copies on public printing devices.

## 2. Project Description

Smart Document Assistant is a full-stack web application designed to simplify digital document management while maintaining user privacy and security.

Users can interact with the application through simple Telugu voice commands instead of manually searching through folders.

**Example voice commands:**
- "నా ఆధార్ కార్డు చూపించు" – Automatically retrieves the Aadhaar card.
- "నా పాన్ కార్డు చూపించు" – Automatically retrieves the PAN card.
- "నా ఆధార్ కార్డు ప్రింట్ చేయాలి" – Identifies the Aadhaar card and generates a QR code for temporary printing access.

The QR code allows the printing shop to access the required document through a temporary browser-based viewer.

The system is designed to avoid permanent document downloads or storage on the printing device. Shared access automatically expires or can be revoked by the user.

## 3. Technologies Used

**Frontend:**
- React.js
- JavaScript
- HTML
- CSS
- Vite
- Web Speech API
- QRCode React

**Backend:**
- Java 21
- Spring Boot
- Spring Security
- Spring Data JPA
- JWT Authentication
- BCrypt
- Apache PDFBox

**Database:**
- MySQL 8.0

**Development Tools:**
- IntelliJ IDEA
- Visual Studio Code
- MySQL Workbench
- Postman
- Git and GitHub

## 4. Key Features

- Simple and user-friendly interface for people with limited digital literacy.
- Telugu voice-based interaction.
- Automatic document retrieval based on voice commands.
- Automatic QR code generation based on user requests for sharing or printing.
- Secure document upload and management.
- Document categorization.
- Temporary QR-code-based document sharing.
- Secure printing through temporary browser-based document access.
- Designed to prevent permanent document downloads or storage on public printing devices.
- Automatic sharing link expiration.
- Ability to revoke shared links.
- Privacy-focused document access to reduce the risk of unauthorized access.

## 5. Project Structure

```text
Smart-Document-Assistant/
├── backend/
├── frontend/
└── README.md
