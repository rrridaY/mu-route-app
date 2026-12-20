# 1. 画面をビルドする
FROM node:22-alpine AS frontend
WORKDIR /app
COPY mu-route-app/package.json mu-route-app/package-lock.json ./
RUN npm ci
COPY mu-route-app/ ./
RUN npm run build

# 2. API と画面を配信する実行用イメージ
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY --from=frontend /app/build ./public
USER node
EXPOSE 3001
# 起動のたびに未適用のマイグレーションを実行する
CMD ["sh", "-c", "node db/migrate.js && exec node server.js"]
