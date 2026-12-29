import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <Suspense fallback={<div className="h-[420px] w-[360px] animate-pulse rounded-xl bg-surface" />}>
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          forceRedirectUrl="/workspace"
        />
      </Suspense>
    </main>
  );
}
