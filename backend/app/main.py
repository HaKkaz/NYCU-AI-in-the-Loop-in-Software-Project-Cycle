from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import router
from app.links.migrate import migrate


@asynccontextmanager
async def lifespan(app: FastAPI):
    migrate(check_only=True)
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(router)
