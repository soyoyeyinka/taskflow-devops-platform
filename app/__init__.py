from flask import Flask, jsonify
import redis

from app.config import Config
from app.extensions import db, migrate, cors
import app.extensions as extensions
from app.routes.tasks import tasks_bp

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    migrate.init_app(app, db)
    cors.init_app(app)

    extensions.redis_client = redis.from_url(app.config["REDIS_URL"])

    app.register_blueprint(tasks_bp, url_prefix="/api")

    @app.route("/")
    def home():
        return jsonify({
            "message": "TaskFlow DevOps API is running",
            "project": "Containerized Flask API with PostgreSQL, Redis, Nginx and CI/CD",
            "status": "online"
        }), 200

    @app.route("/health")
    def health():
        database_status = "healthy"
        redis_status = "healthy"

        try:
            db.session.execute(db.text("SELECT 1"))
        except Exception:
            database_status = "unhealthy"

        try:
            extensions.redis_client.ping()
        except Exception:
            redis_status = "unhealthy"

        overall_status = "healthy" if database_status == "healthy" and redis_status == "healthy" else "degraded"

        return jsonify({
            "status": overall_status,
            "database": database_status,
            "redis": redis_status
        }), 200

    return app
