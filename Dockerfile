# DryRun app image. Keeps the full source so migrations, the seed and content scripts can run in-container.
FROM node:24-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build \
 && cp -r public .next/standalone/ \
 && mkdir -p .next/standalone/.next && cp -r .next/static .next/standalone/.next/static
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
EXPOSE 3000
CMD ["sh", "-c", "npm run db:migrate && npm run seed && node .next/standalone/server.js"]
