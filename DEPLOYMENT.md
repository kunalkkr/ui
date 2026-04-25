# Vyomira UI – Build & Deployment Guide

## Prerequisites

| Tool     | Minimum Version |
|----------|-----------------|
| Node.js  | 18.19+          |
| npm      | 9+              |

Verify with:

```bash
node -v
npm -v
```

## 1. Install Dependencies

```bash
npm install
```

## 2. Environment Configuration

Environment files are in `src/environments/`:

| File                   | Purpose                      | API Base URL |
|------------------------|------------------------------|--------------|
| `environment.ts`       | Local development            | `http://localhost:8080/api/v1` |
| `environment.prod.ts`  | Production                   | `/api/v1` (relative – same origin) |

**Before building**, update `src/environments/environment.prod.ts` if your API is hosted at a different URL:

```typescript
export const environment = {
  production: true,
  apiBaseUrl: '/api/v1',  // Change this if your backend is at a different origin
};
```

### Enable Production Environment in Build

Add `fileReplacements` to the production configuration in `angular.json` so the build uses `environment.prod.ts`:

In `angular.json` → `projects.vyomira-ui.architect.build.configurations.production`, add:

```json
"fileReplacements": [
  {
    "replace": "src/environments/environment.ts",
    "with": "src/environments/environment.prod.ts"
  }
]
```

## 3. Build for Production

```bash
npm run build
```

or equivalently:

```bash
npx ng build --configuration production
```

This will output the production-ready files to:

```
dist/vyomira-ui/browser/
```

The build applies:
- Ahead-of-Time (AOT) compilation
- Tree-shaking & dead-code elimination
- Output hashing for cache-busting
- Bundle budgets (warning > 1MB, error > 2MB initial)

## 4. Deployment

### Option A: Nginx (Recommended)

Copy the build output to your server:

```bash
scp -r dist/vyomira-ui/browser/* user@your-server:/var/www/vyomira-ui/
```

Sample Nginx configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /var/www/vyomira-ui;
    index index.html;

    # Serve static files with cache headers
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Angular SPA fallback – all routes return index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Reverse proxy API requests to backend
    location /api/v1 {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Then reload Nginx:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

### Option B: Apache

Copy build output to your document root, then add a `.htaccess` file:

```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^.*$ /index.html [L]

# Proxy API to backend
ProxyPass /api/v1 http://localhost:8080/api/v1
ProxyPassReverse /api/v1 http://localhost:8080/api/v1
```

### Option C: Docker

Create a `Dockerfile` in the project root:

```dockerfile
# Stage 1: Build
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build --configuration production

# Stage 2: Serve
FROM nginx:alpine
COPY --from=build /app/dist/vyomira-ui/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Build and run:

```bash
docker build -t vyomira-ui .
docker run -d -p 80:80 vyomira-ui
```

## 5. Important Notes

- **SPA Routing**: The server must return `index.html` for all non-file routes (the `try_files` / rewrite rules above). Without this, refreshing on any route other than `/` will return a 404.
- **API Proxy**: In production, `environment.prod.ts` uses `/api/v1` (relative URL). Your web server must proxy `/api/v1` requests to the backend (default `http://localhost:8080`). If the backend runs on a different host, update the proxy target accordingly.
- **HTTPS**: For production, configure SSL/TLS on your web server. All auth tokens are stored in the browser and must be transmitted securely.
- **Cache Busting**: The production build uses output hashing (`main.abc123.js`), so you can set long cache lifetimes for JS/CSS assets. Only `index.html` should be served with no-cache or short TTL.
