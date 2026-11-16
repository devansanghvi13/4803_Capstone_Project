# Backend

## Run with Docker

Start Docker Desktop, then run these commands from the repository root:

```sh
cd Backend
docker build -t stocksavvy-backend .
docker run --rm --name stocksavvy-backend -p 8000:8000 stocksavvy-backend
```

Open http://localhost:8000 for the API, or http://localhost:8000/docs for the
interactive FastAPI documentation. The current root endpoint returns `"hello"`.
Press Ctrl+C to stop the container.

To supply the variables in your local `.env` file, use this run command instead:

```sh
docker run --rm --name stocksavvy-backend -p 8000:8000 --env-file .env stocksavvy-backend
```

The `.env` file is excluded from the image. Environment variables are passed at
runtime. Rebuild the image after changing backend code or requirements.

The container uses Python 3.13 and starts Uvicorn with `server:app`, matching the
`app` object in `server.py`. It runs as a non-root user without development reload.

Reference: [FastAPI Docker guide](https://fastapi.tiangolo.com/deployment/docker/).
