-- Smart Archive Database Schema
-- Run this in MySQL to create the database and tables

CREATE DATABASE IF NOT EXISTS smart_archive CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE smart_archive;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    pin VARCHAR(10) DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Documents table
CREATE TABLE IF NOT EXISTS documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    document_name VARCHAR(255) NOT NULL,
    document_type VARCHAR(50) NOT NULL DEFAULT 'others',
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT DEFAULT 0,
    mime_type VARCHAR(100) DEFAULT NULL,
    extracted_text LONGTEXT DEFAULT NULL,
    upload_status VARCHAR(20) DEFAULT 'pending',
    sync_status VARCHAR(20) DEFAULT 'synced',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_document_type (document_type),
    FULLTEXT INDEX ft_text (document_name, extracted_text)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- OCR Metadata table
CREATE TABLE IF NOT EXISTS ocr_metadata (
    id INT AUTO_INCREMENT PRIMARY KEY,
    document_id INT NOT NULL UNIQUE,
    name VARCHAR(150) DEFAULT NULL,
    dob VARCHAR(30) DEFAULT NULL,
    gender VARCHAR(20) DEFAULT NULL,
    aadhaar_number VARCHAR(20) DEFAULT NULL,
    pan_number VARCHAR(20) DEFAULT NULL,
    image_url VARCHAR(500) DEFAULT NULL,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
