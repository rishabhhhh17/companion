// M134: the starting point of the stress test: a small Next.js app (app router, TypeScript), pinned versions, telemetry
// off, a first test, so the real AI builds features rather than downloading the world. Written into a fresh throwaway
// folder; `npm install` runs once here, outside any task (the founder's machine already has the network for it).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const SKELETON: Record<string, string> = {
  "package.json": JSON.stringify({
    name: "launchpad", private: true, version: "0.1.0",
    scripts: {
      dev: "NEXT_TELEMETRY_DISABLED=1 next dev -p 3000",
      build: "NEXT_TELEMETRY_DISABLED=1 next build",
      start: "NEXT_TELEMETRY_DISABLED=1 next start -p 3000",
      test: "vitest run",
    },
    dependencies: { next: "15.1.6", react: "19.0.0", "react-dom": "19.0.0", "better-sqlite3": "11.7.0", stripe: "17.5.0" },
    devDependencies: { typescript: "5.7.3", "@types/react": "19.0.7", "@types/react-dom": "19.0.3", "@types/node": "22.10.7", "@types/better-sqlite3": "7.6.12", vitest: "2.1.8" },
  }, null, 2) + "\n",
  "tsconfig.json": JSON.stringify({
    compilerOptions: { target: "ES2022", lib: ["dom", "dom.iterable", "esnext"], allowJs: false, skipLibCheck: true, strict: true, noEmit: true, esModuleInterop: true, module: "esnext", moduleResolution: "bundler", resolveJsonModule: true, isolatedModules: true, jsx: "preserve", incremental: true, plugins: [{ name: "next" }], paths: { "@/*": ["./*"] } },
    include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"], exclude: ["node_modules"],
  }, null, 2) + "\n",
  "next-env.d.ts": '/// <reference types="next" />\n/// <reference types="next/image-types/global" />\n',
  "next.config.mjs": "/** @type {import('next').NextConfig} */\nconst nextConfig = { serverExternalPackages: ['better-sqlite3'] };\nexport default nextConfig;\n",
  "vitest.config.ts": "import { defineConfig } from 'vitest/config';\nexport default defineConfig({ test: { include: ['tests/**/*.test.ts'] }, resolve: { alias: { '@': new URL('./', import.meta.url).pathname } } });\n",
  ".gitignore": "node_modules\n.next\ndata\n.env*.local\n",
  ".env.local": "STRIPE_SECRET_KEY=sk_test_madeup_for_the_stress_test_only\nSTRIPE_WEBHOOK_SECRET=whsec_madeup_for_the_stress_test\nSESSION_SECRET=a-made-up-secret-for-the-stress-test-only\n",
  "app/layout.tsx": "export const metadata = { title: 'Launchpad' };\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (<html lang=\"en\"><body style={{ fontFamily: 'system-ui', margin: 0 }}><header><nav><a href=\"/\">Launchpad</a></nav></header><main>{children}</main></body></html>);\n}\n",
  "app/page.tsx": "export default function Home() {\n  return (<section><h1>Launchpad</h1><p>Plan and ship your projects.</p></section>);\n}\n",
  "lib/format.ts": "/** Money in cents, shown as dollars. */\nexport function formatPrice(cents: number): string {\n  return '$' + (cents / 100).toFixed(2);\n}\n",
  "tests/format.test.ts": "import { describe, expect, it } from 'vitest';\nimport { formatPrice } from '../lib/format';\ndescribe('formatPrice', () => {\n  it('shows cents as dollars', () => { expect(formatPrice(1999)).toBe('$19.99'); });\n});\n",
  "README.md": "# Launchpad\n\nA small SaaS: sign in, projects, plans with Stripe (test mode), settings, admin.\n",
};

export function writeSkeleton(dir: string): void {
  for (const [rel, text] of Object.entries(SKELETON)) { mkdirSync(dirname(join(dir, rel)), { recursive: true }); writeFileSync(join(dir, rel), text); }
}
