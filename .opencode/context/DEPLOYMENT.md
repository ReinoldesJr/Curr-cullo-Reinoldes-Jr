# Deployment

## Build

```bash
npm run build    # Production build
npm run export   # Static export (if using Next.js)
```

## Hosting Options

- **Vercel** (recommended): Automatic deploys from Git
- **Netlify**: Drag-and-drop or Git integration
- **GitHub Pages**: Static export deploy

## CI/CD

Automated pipeline via `.opencode/workflows/release.yml`:
1. Lint and type check
2. Run tests
3. Build production bundle
4. Deploy to hosting
5. Notify on completion
