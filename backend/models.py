from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    pin = db.Column(db.String(10), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    documents = db.relationship('Document', backref='user', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'pin': self.pin,
            'created_at': self.created_at.isoformat()
        }


class Document(db.Model):
    __tablename__ = 'documents'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    document_name = db.Column(db.String(255), nullable=False)
    document_type = db.Column(db.String(50), nullable=False, default='others')
    file_path = db.Column(db.String(500), nullable=False)
    file_size = db.Column(db.BigInteger, default=0)
    mime_type = db.Column(db.String(100), nullable=True)
    extracted_text = db.Column(db.Text, nullable=True)
    upload_status = db.Column(db.String(20), default='pending')  # pending|processing|completed|error
    sync_status = db.Column(db.String(20), default='synced')     # synced|pending|offline
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    ocr_metadata = db.relationship('OcrMetadata', backref='document', lazy=True,
                                   cascade='all, delete-orphan', uselist=False)

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'documentName': self.document_name,
            'documentType': self.document_type,
            'filePath': f'/api/file/{self.id}',
            'fileSize': self.file_size,
            'mimeType': self.mime_type,
            'extractedText': self.extracted_text or '',
            'uploadStatus': self.upload_status,
            'syncStatus': self.sync_status,
            'createdAt': self.created_at.isoformat(),
            'ocrMetadata': self.ocr_metadata.to_dict() if self.ocr_metadata else None
        }


class OcrMetadata(db.Model):
    __tablename__ = 'ocr_metadata'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    document_id = db.Column(db.Integer, db.ForeignKey('documents.id'), nullable=False)
    name = db.Column(db.String(150), nullable=True)
    dob = db.Column(db.String(30), nullable=True)
    gender = db.Column(db.String(20), nullable=True)
    aadhaar_number = db.Column(db.String(20), nullable=True)
    pan_number = db.Column(db.String(20), nullable=True)
    image_url = db.Column(db.String(500), nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'documentId': self.document_id,
            'name': self.name,
            'dob': self.dob,
            'gender': self.gender,
            'aadhaarNumber': self.aadhaar_number,
            'panNumber': self.pan_number,
            'imageUrl': self.image_url
        }
