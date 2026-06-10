import { SignIn } from "@clerk/react";

export function SignInPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas-cream px-4 py-10 text-black">
      <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" />
    </main>
  );
}
