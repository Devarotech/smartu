FROM node:22-slim AS base
WORKDIR /app

# Install dependencies cleanly
COPY package.json ./
RUN npm install --no-audit --no-fund

# Copy application source and build the Vite frontend
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]
