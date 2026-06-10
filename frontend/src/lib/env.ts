interface ClientEnv {
  VITE_API_URL: string;
  VITE_CLERK_PUBLISHABLE_KEY: string;
  VITE_IMAGEKIT_PUBLIC_KEY: string;
  VITE_IMAGEKIT_URL_ENDPOINT: string;
}

const requireValue = (name: keyof ClientEnv): string => {
  const value = import.meta.env[name];
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const requireUrl = (name: keyof ClientEnv): string => {
  const value = requireValue(name);
  try {
    return new URL(value).toString();
  } catch {
    throw new Error(`Environment variable ${name} must be a valid URL.`);
  }
};

const clerkPublishableKey = requireValue("VITE_CLERK_PUBLISHABLE_KEY");
if (!clerkPublishableKey.startsWith("pk_")) {
  throw new Error(
    "Environment variable VITE_CLERK_PUBLISHABLE_KEY must start with pk_.",
  );
}

export const clientEnv: ClientEnv = {
  VITE_API_URL: requireUrl("VITE_API_URL"),
  VITE_CLERK_PUBLISHABLE_KEY: clerkPublishableKey,
  VITE_IMAGEKIT_PUBLIC_KEY: requireValue("VITE_IMAGEKIT_PUBLIC_KEY"),
  VITE_IMAGEKIT_URL_ENDPOINT: requireUrl("VITE_IMAGEKIT_URL_ENDPOINT"),
};
