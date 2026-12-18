from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.api import router
from app.github.client import GitHubError
from app.links.migrate import migrate
from app.timeline import RepositoryCache


@asynccontextmanager
async def lifespan(app: FastAPI):
    migrate(check_only=True)
    app.state.repository_cache = RepositoryCache()
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(router)


@app.exception_handler(GitHubError)
async def github_unavailable(request: Request, exc: GitHubError):
    return JSONResponse(status_code=503, content={"detail": str(exc)})
