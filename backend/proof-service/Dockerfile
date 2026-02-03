# Use official Node.js LTS (includes npm)
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files first (better caching)
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy rest of the app
COPY . .

# Expose the port (Railway injects PORT)
EXPOSE 5001

# Start the server
CMD ["npm", "start"]
