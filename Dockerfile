FROM node:20.15-alpine AS base
WORKDIR /app






FROM base AS dependencies
# Copy package files for workspace setup
COPY package.json yarn.lock ./


COPY apps/core/package.json ./apps/core/
COPY apps/bot/package.json ./apps/bot/ 
COPY apps/scheduler/package.json ./apps/scheduler/


# Install all dependencies (this layer gets cached)
RUN yarn install --ignore-engines --production==false
RUN yarn add -D @nestjs/cli -W --ignore-workspace-root-check




# 🛠️ Development stage
FROM dependencies AS development
ARG APP_SERVICE
ENV APP_SERVICE=${APP_SERVICE}


COPY . .


RUN npx prisma generate


RUN yarn build:${APP_SERVICE}


# 🚀 Production stage
FROM base AS production
ARG APP_SERVICE
ENV APP_SERVICE=${APP_SERVICE}


# Copy node_modules from dependencies layer (cached)
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=dependencies /app/apps ./apps


# Copy built artifacts
COPY --from=development /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=development /app/prisma ./prisma
COPY --from=development /app/dist ./dist


# Set main file path
ENV APP_MAIN_FILE=dist/apps/${APP_SERVICE}/apps/${APP_SERVICE}/src/main




# Health check check xem api co song khong, 3 lan retry =>failed, nay khong hieu viet nhu nao
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/health', (r) => { process.exit(r.statusCode === 200 ? 0 : 1) })"


# Run the application, container start thi se chay app theo file da set ben tren
CMD node ${APP_MAIN_FILE}
