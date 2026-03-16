from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from models import db, User

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/signup', methods=['POST'])
def signup():
    data = request.get_json()
    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    pin = (data.get('pin') or '').strip()

    if not name or not email or not password:
        return jsonify({'error': 'Name, email and password are required'}), 400

    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    if pin and (len(pin) != 4 or not pin.isdigit()):
        return jsonify({'error': 'PIN must be exactly 4 digits'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email already registered'}), 409

    hashed = generate_password_hash(password)
    user = User(name=name, email=email, password=hashed, pin=pin or None)
    db.session.add(user)
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    return jsonify({'token': token, 'user': user.to_dict()}), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return jsonify({'error': 'Email and password required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password, password):
        return jsonify({'error': 'Invalid email or password'}), 401

    token = create_access_token(identity=str(user.id))
    return jsonify({'token': token, 'user': user.to_dict()}), 200


@auth_bp.route('/pin-login', methods=['POST'])
def pin_login():
    data = request.get_json()
    email = (data.get('email') or '').strip().lower()
    pin = (data.get('pin') or '').strip()

    if not email or not pin:
        return jsonify({'error': 'Email and PIN required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user or user.pin != pin:
        return jsonify({'error': 'Invalid email or PIN'}), 401

    token = create_access_token(identity=str(user.id))
    return jsonify({'token': token, 'user': user.to_dict()}), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({'user': user.to_dict()}), 200


@auth_bp.route('/update-profile', methods=['PUT'])
@jwt_required()
def update_profile():
    user_id = get_jwt_identity()
    user = User.query.get(int(user_id))
    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json()
    if 'name' in data and data['name'].strip():
        user.name = data['name'].strip()
    if 'pin' in data:
        pin = data['pin'].strip()
        if pin and (len(pin) != 4 or not pin.isdigit()):
            return jsonify({'error': 'PIN must be exactly 4 digits'}), 400
        user.pin = pin or None
    if 'newPassword' in data and data['newPassword']:
        old_pw = data.get('oldPassword', '')
        if not check_password_hash(user.password, old_pw):
            return jsonify({'error': 'Old password is incorrect'}), 400
        if len(data['newPassword']) < 6:
            return jsonify({'error': 'New password must be at least 6 characters'}), 400
        user.password = generate_password_hash(data['newPassword'])

    db.session.commit()
    return jsonify({'user': user.to_dict()}), 200
