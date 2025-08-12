FROM node:20.15-alpine AS base
WORKDIR /app

# 📦 Dependencies layer - cached heavily
FROM base AS dependencies

# Copy package files for workspace setup
COPY package.json yarn.lock ./
COPY apps/core/package.json ./apps/core/
COPY apps/bot/package.json ./apps/bot/  
COPY apps/scheduler/package.json ./apps/scheduler/

# Install all dependencies (this layer gets cached)
RUN yarn install --ignore-engines --production=false

# 🛠️ Development stage
FROM dependencies AS development
ARG APP_SERVICE
ENV APP_SERVICE=${APP_SERVICE}

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate


# Build specific service  
RUN yarn build ${APP_SERVICE}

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
ENV APP_MAIN_FILE=dist/apps/${APP_SERVICE}/src/main

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => { process.exit(r.statusCode === 200 ? 0 : 1) })"

# Run the application
CMD node ${APP_MAIN_FILE}