import os
import uuid
from flask import Blueprint, request, jsonify, send_file, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from models import db, Document, OcrMetadata, User
from services.ocr_service import (
    extract_text_from_file, classify_document,
    extract_metadata, allowed_file
)

document_bp = Blueprint('documents', __name__)


def _get_user():
    user_id = get_jwt_identity()
    return User.query.get(int(user_id))


# ─── Upload ────────────────────────────────────────────────────────────────────

@document_bp.route('/upload', methods=['POST'])
@jwt_required()
def upload_document():
    user = _get_user()
    if not user:
        return jsonify({'error': 'User not found'}), 404

    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    allowed = current_app.config['ALLOWED_EXTENSIONS']
    if not allowed_file(file.filename, allowed):
        return jsonify({'error': f'Only {", ".join(allowed).upper()} files are allowed'}), 400

    # Save file
    ext = file.filename.rsplit('.', 1)[1].lower()
    unique_name = f"{uuid.uuid4().hex}.{ext}"
    upload_folder = current_app.config['UPLOAD_FOLDER']
    os.makedirs(upload_folder, exist_ok=True)
    file_path = os.path.join(upload_folder, unique_name)
    file.save(file_path)

    file_size = os.path.getsize(file_path)
    mime_type = file.content_type or f'application/{ext}'

    # Create DB record
    doc = Document(
        user_id=user.id,
        document_name=secure_filename(file.filename),
        document_type='others',
        file_path=file_path,
        file_size=file_size,
        mime_type=mime_type,
        upload_status='processing',
        sync_status='synced'
    )
    db.session.add(doc)
    db.session.commit()

    # OCR + classification
    try:
        extracted_text = extract_text_from_file(file_path)
        doc_type = classify_document(file.filename, extracted_text)
        meta_dict = extract_metadata(doc_type, extracted_text)

        doc.extracted_text = extracted_text
        doc.document_type = doc_type
        doc.upload_status = 'completed'

        if meta_dict:
            ocr_meta = OcrMetadata(
                document_id=doc.id,
                name=meta_dict.get('name'),
                dob=meta_dict.get('dob'),
                gender=meta_dict.get('gender'),
                aadhaar_number=meta_dict.get('aadhaar_number'),
                pan_number=meta_dict.get('pan_number'),
                image_url=f'/api/file/{doc.id}'
            )
            db.session.add(ocr_meta)

    except Exception as e:
        print(f'OCR processing error: {e}')
        doc.upload_status = 'error'

    db.session.commit()
    return jsonify({'document': doc.to_dict()}), 201


# ─── List documents ────────────────────────────────────────────────────────────

@document_bp.route('/documents', methods=['GET'])
@jwt_required()
def list_documents():
    user = _get_user()
    if not user:
        return jsonify({'error': 'User not found'}), 404

    docs = Document.query.filter_by(user_id=user.id).order_by(Document.created_at.desc()).all()
    return jsonify({'documents': [d.to_dict() for d in docs]}), 200


# ─── Single document ───────────────────────────────────────────────────────────

@document_bp.route('/document/<int:doc_id>', methods=['GET'])
@jwt_required()
def get_document(doc_id):
    user = _get_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'error': 'Document not found'}), 404
    return jsonify({'document': doc.to_dict()}), 200


# ─── Delete document ───────────────────────────────────────────────────────────

@document_bp.route('/document/<int:doc_id>', methods=['DELETE'])
@jwt_required()
def delete_document(doc_id):
    user = _get_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'error': 'Document not found'}), 404

    # Remove file from disk
    try:
        if os.path.exists(doc.file_path):
            os.remove(doc.file_path)
    except Exception as e:
        print(f'Could not delete file: {e}')

    db.session.delete(doc)
    db.session.commit()
    return jsonify({'message': 'Document deleted'}), 200


# ─── Serve file ────────────────────────────────────────────────────────────────

@document_bp.route('/file/<int:doc_id>', methods=['GET'])
@jwt_required()
def serve_file(doc_id):
    user = _get_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'error': 'File not found'}), 404
    if not os.path.exists(doc.file_path):
        return jsonify({'error': 'File not on disk'}), 404
    return send_file(doc.file_path, mimetype=doc.mime_type, as_attachment=False,
                     download_name=doc.document_name)


# ─── Process OCR (reprocess existing) ─────────────────────────────────────────

@document_bp.route('/process-ocr', methods=['POST'])
@jwt_required()
def process_ocr():
    user = _get_user()
    data = request.get_json()
    doc_id = data.get('documentId')
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'error': 'Document not found'}), 404

    try:
        extracted_text = extract_text_from_file(doc.file_path)
        doc_type = classify_document(doc.document_name, extracted_text)
        meta_dict = extract_metadata(doc_type, extracted_text)

        doc.extracted_text = extracted_text
        doc.document_type = doc_type
        doc.upload_status = 'completed'

        if doc.ocr_metadata:
            ocr = doc.ocr_metadata
        else:
            ocr = OcrMetadata(document_id=doc.id)
            db.session.add(ocr)

        ocr.name = meta_dict.get('name')
        ocr.dob = meta_dict.get('dob')
        ocr.gender = meta_dict.get('gender')
        ocr.aadhaar_number = meta_dict.get('aadhaar_number')
        ocr.pan_number = meta_dict.get('pan_number')

        db.session.commit()
    except Exception as e:
        return jsonify({'error': str(e)}), 500

    return jsonify({'document': doc.to_dict()}), 200


# ─── Search ────────────────────────────────────────────────────────────────────

@document_bp.route('/search', methods=['GET'])
@jwt_required()
def search_documents():
    user = _get_user()
    q = request.args.get('q', '').strip()
    if not q:
        return jsonify({'documents': []}), 200

    like = f'%{q}%'
    docs = Document.query.filter(
        Document.user_id == user.id,
        db.or_(
            Document.document_name.ilike(like),
            Document.extracted_text.ilike(like),
            Document.document_type.ilike(like)
        )
    ).order_by(Document.created_at.desc()).all()

    return jsonify({'documents': [d.to_dict() for d in docs]}), 200


# ─── Dashboard stats ───────────────────────────────────────────────────────────

@document_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_stats():
    user = _get_user()
    docs = Document.query.filter_by(user_id=user.id).all()

    total = len(docs)
    storage_used = sum(d.file_size or 0 for d in docs)
    synced = sum(1 for d in docs if d.sync_status == 'synced')

    # By type
    by_type = {}
    for d in docs:
        by_type[d.document_type] = by_type.get(d.document_type, 0) + 1

    # By month
    by_month = {}
    for d in docs:
        month = d.created_at.strftime('%b %y')
        by_month[month] = by_month.get(month, 0) + 1

    recent = [d.to_dict() for d in sorted(docs, key=lambda x: x.created_at, reverse=True)[:5]]

    return jsonify({
        'total': total,
        'storageUsed': storage_used,
        'synced': synced,
        'byType': by_type,
        'byMonth': by_month,
        'recent': recent
    }), 200
