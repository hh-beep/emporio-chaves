FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

# O builder "application" do Angular 19 gera o index.html em dist/<proj>/browser
COPY --from=build /app/dist/emporio-chaves/browser/ /usr/share/nginx/html/

# Template processado pelo entrypoint oficial do Nginx (envsubst) ao subir.
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
    CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
