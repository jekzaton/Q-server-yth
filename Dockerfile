# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ==========================================
# Stage 1: ติดตั้ง Dependencies พร้อม Cache
# ==========================================
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --prefer-offline --no-audit --no-fund

# ==========================================
# Stage 2: Build แอปพลิเคชัน Next.js
# ==========================================
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_DEFAULT_SERVICE_POINT_ID=1
ENV NEXT_PUBLIC_DEFAULT_SERVICE_POINT_ID=$NEXT_PUBLIC_DEFAULT_SERVICE_POINT_ID
# จำกัด RAM ตอน Build ไม่ให้ Raspberry Pi 4 ค้าง
ENV NODE_OPTIONS="--max-old-space-size=1024"

RUN --mount=type=cache,target=/app/.next/cache \
    npm run build

# ==========================================
# Stage 3: Production Runner (เบาและเร็วที่สุด)
# ==========================================
FROM base AS runner
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
# ปรับแต่งประสิทธิภาพ Node.js บน ARM64 / Raspberry Pi 4
ENV NODE_OPTIONS="--max-old-space-size=512"
ENV UV_THREADPOOL_SIZE=4

# เตรียมโฟลเดอร์เก็บสื่อและแคชเสียงล่วงหน้า
RUN mkdir -p /app/storage/media /app/storage/queue-voice-cache \
    && chown -R node:node /app

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/queue/service-points >/dev/null 2>&1 || exit 1

CMD ["node", "server.js"]