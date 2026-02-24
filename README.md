## Overview

This repository contains a full-stack CRUD application built with the **MEAN stack** (MongoDB, Express, Angular 15, and Node.js) and a complete **DevOps setup**:

- **Backend**: Node.js + Express REST API with MongoDB.
- **Frontend**: Angular 15 SPA.
- **Database**: MongoDB (official Docker image).
- **Containerization**: Docker + Docker Compose.
- **Reverse proxy**: Nginx on the Ubuntu VM, exposing the whole app on port 80.
- **CI/CD**: GitHub Actions building and pushing Docker images to Docker Hub, then deploying to the VM.

The application manages a collection of tutorials (ID, title, description, published status) with full CRUD and search by title.

---

## Repository structure

- `backend/` – Node.js + Express API (REST endpoints under `/api/tutorials`).
- `frontend/` – Angular 15 SPA.
- `docker-compose.yml` – Orchestrates MongoDB, backend, and frontend containers.
- `nginx-host.conf` – Example Nginx reverse proxy config for the Ubuntu VM.
- `.github/workflows/cicd.yml` – GitHub Actions CI/CD pipeline.

> Note: The `docker-compose.yml` expects a `DOCKERHUB_USERNAME` environment variable on the VM (see deployment section).

---

## Local development (optional)

You can still run the backend and frontend locally without Docker if needed.

### Node.js Server (backend)

```bash
cd backend
npm install
node server.js
```

By default, the backend listens on port `8080` and connects to MongoDB at:

```text
mongodb://localhost:27017/dd_db
```

You can override this in development by setting `MONGO_URL`:

```bash
export MONGO_URL="mongodb://localhost:27017/dd_db"
node server.js
```

### Angular Client (frontend)

```bash
cd frontend
npm install
ng serve --port 8081
```

Navigate to `http://localhost:8081/`.

The frontend expects the API at `/api/tutorials`. For local dev, you can either:

- Run Nginx locally as a reverse proxy, or
- Use Angular dev-server proxy configuration (not required for the assignment).

---

## Docker images

### Backend image

- Context: `backend/`
- Dockerfile: `backend/Dockerfile`
- Exposes port: `8080`
- Command: `node server.js`

### Frontend image

- Context: `frontend/`
- Dockerfile: `frontend/Dockerfile`
- Multi-stage build:
  - Stage 1: Build Angular app with Node 18.
  - Stage 2: Serve built assets using Nginx.
- Exposes port: `80`

---

## Docker Compose deployment

The `docker-compose.yml` file orchestrates:

- `mongo`: MongoDB database.
- `backend`: Node.js + Express API.
- `frontend`: Angular 15 app served by Nginx.

Key points:

- `backend` service gets `MONGO_URL=mongodb://mongo:27017/dd_db`.
- `frontend` and `backend` images are pulled from Docker Hub using your username.
- Ports:
  - `8080` → backend container `8080`
  - `8081` → frontend container `80`

### docker-compose.yml (summary)

```yaml
services:
  mongo:
    image: mongo:6

  backend:
    image: ${DOCKERHUB_USERNAME}/dd-mean-backend:latest
    environment:
      - MONGO_URL=mongodb://mongo:27017/dd_db
      - PORT=8080
    ports:
      - "8080:8080"

  frontend:
    image: ${DOCKERHUB_USERNAME}/dd-mean-frontend:latest
    ports:
      - "8081:80"
```

On the VM, create a `.env` file alongside `docker-compose.yml`:

```bash
DOCKERHUB_USERNAME=your-dockerhub-username
```

Then run:

```bash
docker compose pull
docker compose up -d
```

---

## Nginx reverse proxy (on the Ubuntu VM)

Nginx is installed on the VM (not inside Docker) and forwards all traffic to the containers. Example config (`nginx-host.conf` in this repo):

```nginx
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:8081;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Install and configure Nginx on Ubuntu

```bash
sudo apt update
sudo apt install -y nginx

sudo tee /etc/nginx/sites-available/mean-app << 'EOF'
<contents of nginx-host.conf>
EOF

sudo ln -s /etc/nginx/sites-available/mean-app /etc/nginx/sites-enabled/mean-app
sudo nginx -t
sudo systemctl restart nginx
```

Now the entire application is accessible via:

- `http://<your-vm-public-ip>/`

---

## CI/CD with GitHub Actions

The workflow file is at `.github/workflows/cicd.yml`.

**Pipeline steps:**

1. Trigger on push to `main`/`master`.
2. Build and push Docker images:
   - `${DOCKERHUB_USERNAME}/dd-mean-backend:latest`
   - `${DOCKERHUB_USERNAME}/dd-mean-frontend:latest`
3. SSH into the Ubuntu VM and run:
   - `docker compose pull`
   - `docker compose up -d`

### Required GitHub Secrets

Set these secrets in your GitHub repository:

- `DOCKERHUB_USERNAME` – Your Docker Hub username.
- `DOCKERHUB_TOKEN` – Docker Hub access token or password.
- `VM_HOST` – Public IP or DNS of your Ubuntu VM.
- `VM_USER` – SSH username (e.g. `ubuntu` for AWS).
- `VM_SSH_KEY` – Private SSH key for the VM (PEM content).
- `VM_SSH_PORT` – SSH port (usually `22`).

### Expected VM directory layout

On your VM, place `docker-compose.yml` in a directory, for example:

```bash
sudo mkdir -p /opt/dd-mean-app
cd /opt/dd-mean-app
# copy docker-compose.yml here and create .env with DOCKERHUB_USERNAME
```

The GitHub Actions workflow assumes this path:

```bash
cd /opt/dd-mean-app
docker compose pull
docker compose up -d
```

---

## Screenshots to include (for the assignment)

Please capture and attach the following in your submission (or in the GitHub repo `screenshots/` folder):

- **CI/CD configuration and execution**
  - Screenshot of GitHub Actions workflow file in the repo.
  - Screenshot of a successful workflow run in the Actions tab.
- **Docker image build and push**
  - Screenshot of GitHub Actions logs showing Docker build and push steps.
  - Screenshot of Docker Hub repositories showing `dd-mean-backend` and `dd-mean-frontend` images.
- **Application deployment and UI**
  - Screenshot of the running app in the browser (`http://<vm-ip>/`) showing tutorials list/CRUD UI.
- **Nginx and infrastructure**
  - Screenshot of Nginx config on the VM (or the file open in an editor).
  - Screenshot of `docker compose ps` on the VM showing `mongo`, `dd-backend`, `dd-frontend` containers running.

These will demonstrate containerization, CI/CD, deployment, and Nginx reverse proxy setup end-to-end.

