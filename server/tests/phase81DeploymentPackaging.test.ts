import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('Phase 8.1 — Deployment Packaging & Production Artifact Hygiene', () => {
  it('1. validates Dockerfile multi-stage build, pinned Node 22 LTS + Bun lockfile, non-root user, dynamic PORT, and /api/ready healthcheck', () => {
    const dockerfilePath = path.resolve(ROOT, 'Dockerfile');
    expect(fs.existsSync(dockerfilePath)).toBe(true);

    const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');
    expect(dockerfile).toMatch(/FROM\s+node:22\.\d+\.\d+-bookworm-slim/);
    expect(dockerfile).toMatch(/FROM\s+oven\/bun:1\.4\.5-slim/);
    expect(dockerfile).toContain('bun install --frozen-lockfile --production');
    expect(dockerfile).toContain('bun install --frozen-lockfile');
    expect(dockerfile).toContain('bun run build');
    expect(dockerfile).toContain('USER node');
    expect(dockerfile).toContain('NODE_ENV=production');
    expect(dockerfile).toContain('/api/ready');
    expect(dockerfile).toContain('process.env.PORT');
    expect(dockerfile).toContain('CMD ["node", "server.ts"]');
    expect(dockerfile).toContain('server/assets');
    expect(dockerfile).toContain('public/assets/brand');
    expect(dockerfile).toContain('public/manifest.webmanifest');
    expect(dockerfile).not.toMatch(/mongodb(\+srv)?:\/\//i);
  });

  it('2. validates .dockerignore and .gitignore exclude workspace attachments, tests, logs, dumps, and env files while preserving required brand/font assets', () => {
    const dockerignore = fs.readFileSync(
      path.resolve(ROOT, '.dockerignore'),
      'utf8'
    );
    expect(dockerignore).toContain('node_modules/');
    expect(dockerignore).toContain('dist/');
    expect(dockerignore).toContain('.aistudio/');
    expect(dockerignore).toContain('public/assets/aistudio/');
    expect(dockerignore).toContain('.env');
    expect(dockerignore).toContain('!.env.example');
    expect(dockerignore).toContain('server/tests/');
    expect(dockerignore).toContain('*.log');

    const gitignore = fs.readFileSync(path.resolve(ROOT, '.gitignore'), 'utf8');
    expect(gitignore).toContain('.aistudio/');
    expect(gitignore).toContain('public/assets/aistudio/');
    expect(gitignore).toContain('.env*');
    expect(gitignore).toContain('!.env.example');
    expect(gitignore).toContain('*.archive.gz');

    // Original workspace assets on disk remain untouched & required runtime assets exist
    expect(
      fs.existsSync(
        path.resolve(ROOT, 'public/assets/brand/dailydoodh-logo-full.png')
      )
    ).toBe(true);
    expect(
      fs.existsSync(
        path.resolve(ROOT, 'public/assets/brand/dailydoodh-icon-pdf.png')
      )
    ).toBe(true);
    expect(
      fs.existsSync(path.resolve(ROOT, 'public/manifest.webmanifest'))
    ).toBe(true);
    expect(
      fs.existsSync(
        path.resolve(ROOT, 'server/assets/fonts/NotoSans-Regular.ttf')
      )
    ).toBe(true);
    expect(
      fs.existsSync(
        path.resolve(ROOT, 'server/assets/fonts/NotoSans-Bold.ttf')
      )
    ).toBe(true);
  });

  it('3. verifies vite.config.ts build cleanup excludes assets/aistudio from dist/ and server.ts blocks /assets/aistudio in production', () => {
    const viteConfig = fs.readFileSync(
      path.resolve(ROOT, 'vite.config.ts'),
      'utf8'
    );
    expect(viteConfig).toContain("path.resolve(distDir, 'assets/aistudio')");
    expect(viteConfig).toContain("path.resolve(distDir, 'src/assets/aistudio')");

    const serverTs = fs.readFileSync(path.resolve(ROOT, 'server.ts'), 'utf8');
    expect(serverTs).toContain("'/assets/aistudio'");

    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(ROOT, 'package.json'), 'utf8')
    ) as { engines?: { node?: string }; scripts?: Record<string, string> };
    expect(pkg.engines?.node).toBe('>=22.18.0');
    expect(pkg.scripts?.start).toBe('node server.ts');
    expect(pkg.scripts?.build).toBe('vite build');
  });
});
