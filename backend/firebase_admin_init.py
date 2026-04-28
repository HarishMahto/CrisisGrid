import firebase_admin
from firebase_admin import credentials, auth, firestore, messaging
from config import settings
import os

_app = None

def get_firebase_app():
    global _app
    if _app is None:
        service_account_path = settings.FIREBASE_SERVICE_ACCOUNT
        if os.path.exists(service_account_path):
            cred = credentials.Certificate(service_account_path)
        else:
            # Use default credentials (GCP environment)
            cred = credentials.ApplicationDefault()
        _app = firebase_admin.initialize_app(cred)
    return _app

def get_firestore():
    get_firebase_app()
    return firestore.client()

def get_auth():
    get_firebase_app()
    return auth

def get_messaging():
    get_firebase_app()
    return messaging
