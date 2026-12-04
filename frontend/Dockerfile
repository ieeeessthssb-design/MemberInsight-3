# Build stage: VITE_API_BASE_URL is baked into the static bundle at build
# time (Vite convention), so it must be supplied as a build arg, not a
# runtime env var — set it to wherever the backend is actually reachable
# from the browser, e.g. --build-arg VITE_API_BASE_URL=https://api.example.com
FROM node:20-slim AS build

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ .

ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# Serve stage: static files behind nginx, with SPA fallback so react-router
# routes resolve on a hard refresh instead of 404ing.
FROM nginx:1.27-alpine

COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
