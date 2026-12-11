# syntax=docker/dockerfile:1

FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# ติดตั้ง espeak-ng (สร้างเสียงไทย Offline), curl (Healthcheck) และ su-exec (จัดการสิทธิ์ Volume อัตโนมัติ)
RUN apk add --no-cache espeak-ng curl su-exec && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# เตรียมโฟลเดอร์ storage เริ่มต้น
RUN mkdir -p /app/storage/media /app/storage/queue-voice-cache && \
    chown -R nextjs:nodejs /app/storage

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3000/api/queue/current || exit 1

# ปรับสิทธิ์โฟลเดอร์ /app/storage อัตโนมัติเมื่อ Mount Volume แล้วสลับไปรันด้วยสิทธิ์ user nextjs ทันที
CMD ["sh", "-c", "mkdir -p /app/storage/media /app/storage/queue-voice-cache && chown -R nextjs:nodejs /app/storage && exec su-exec nextjs:nodejs node server.js"]