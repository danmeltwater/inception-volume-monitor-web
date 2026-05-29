# Multi-stage build: Node builds the SPA, nginx serves it.

FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runtime
# nginx:alpine ships /docker-entrypoint.d/20-envsubst-on-templates.sh which renders
# every file in /etc/nginx/templates/*.template through envsubst into
# /etc/nginx/conf.d/<basename without .template>, using ${VAR} (default $${VAR}) syntax.
# We pin NGINX_ENVSUBST_TEMPLATE_SUFFIX so it picks up our .template extension.
ENV NGINX_ENVSUBST_TEMPLATE_SUFFIX=.template
ENV BACKEND_HOST=inception-volume-monitor:80
ENV BACKEND_MGMT_HOST=inception-volume-monitor:8082
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
# Remove the stock default.conf so it doesn't compete with the rendered one.
RUN rm -f /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
CMD ["nginx", "-g", "daemon off;"]
