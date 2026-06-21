import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const distDirectory = fileURLToPath(new URL("../dist/", import.meta.url));
const blockedPatterns = [
  ["Stripe secret key", /\bsk_(?:live|test)_[A-Za-z0-9]+/],
  ["Stripe webhook secret", /\bwhsec_[A-Za-z0-9]+/],
  ["Clerk secret key", /\bsk_(?:live|test)_[A-Za-z0-9]{20,}/],
  ["ImageKit private key", /\bprivate_[A-Za-z0-9=_-]{16,}/],
  ["Resend API key", /\bre_[A-Za-z0-9_-]{20,}/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["AWS secret access key literal", /\baws_secret_access_key\b/i],
  ["MongoDB connection string", /mongodb(?:\+srv)?:\/\//i],
  ["Redis connection string", /rediss?:\/\//i],
  [
    "private environment identifier",
    /\b(?:CLERK_SECRET_KEY|IMAGEKIT_PRIVATE_KEY|STRIPE_SECRET_KEY|STRIPE_WEBHOOK_SECRET|RESEND_API_KEY|AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|MONGODB_URI|REDIS_URL|GUEST_SESSION_SECRET)\b/,
  ],
];

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? collectFiles(path) : [path];
    }),
  );
  return files.flat();
}

const files = (await collectFiles(distDirectory)).filter((file) =>
  [".css", ".html", ".js", ".json", ".map", ".txt"].includes(extname(file)),
);
const findings = [];

for (const file of files) {
  const content = await readFile(file, "utf8");
  for (const [label, pattern] of blockedPatterns) {
    if (pattern.test(content)) {
      findings.push(`${label}: ${file}`);
    }
  }
}

if (findings.length > 0) {
  console.error("Potential private values found in the client bundle:");
  console.error(findings.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Client bundle secret scan passed across ${files.length} files.`);
}
