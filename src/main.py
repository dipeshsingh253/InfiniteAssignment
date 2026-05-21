from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from src.core.config import get_settings
from src.core.events import lifespan
from src.core.router import setup_routers
from src.exceptions.handlers import setup_exception_handlers
from src.middlewares.cors import setup_cors
from src.middlewares.request_id import setup_request_id_middleware
from src.middlewares.security_headers import setup_security_headers


def create_app() -> FastAPI:
    settings = get_settings()
    docs_url = "/docs" if settings.enable_docs else None
    redoc_url = "/redoc" if settings.enable_docs else None

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=settings.app_description,
        debug=settings.debug,
        lifespan=lifespan,
        docs_url=docs_url,
        redoc_url=redoc_url,
    )

    app.add_middleware(SessionMiddleware, secret_key=settings.secret_key)
    setup_request_id_middleware(app)
    setup_cors(app)
    setup_security_headers(app)
    setup_exception_handlers(app)

    app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")
    app.include_router(setup_routers())
    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    settings = get_settings()
    uvicorn.run(
        "src.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
    )
