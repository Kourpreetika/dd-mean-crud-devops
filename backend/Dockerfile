FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install --only=production

# Copy application source
COPY . .

# Environment
ENV PORT=8080
EXPOSE 8080

CMD ["node", "server.js"]


