FROM node:22-bookworm-slim

WORKDIR /app

# Install Chrome system dependencies
RUN apt-get update && apt-get install -y \
    libnss3 \
    libdbus-1-3 \
    libatk1.0-0 \
    libgbm-dev \
    libasound2 \
    libxrandr2 \
    libxkbcommon-dev \
    libxfixes3 \
    libxcomposite1 \
    libxdamage1 \
    libatk-bridge2.0-0 \
    libpango-1.0-0 \
    libcairo2 \
    libcups2 \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

# Install Remotion's pinned Chrome Headless Shell
RUN npx remotion browser ensure

COPY src ./src

RUN mkdir -p /app/out

CMD ["./node_modules/.bin/remotion", "compositions"]