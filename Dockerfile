#Base image
FROM  node:20-alpine AS base

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

#Install Dependencies
FROM base AS deps

COPY package.json pnpm-lock.yaml ./
RUN pnpm install 

#Build the app
FROM base AS builder

COPY package.json pnpm-lock.yaml ./
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN pnpm dlx prisma generate
RUN pnpm run build

#Run the app
FROM base AS runner

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 8888

CMD ["node", "dist/src/index.js"]