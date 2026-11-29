"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/lib/auth-context.tsx";

export default function Login() {
  const router = useRouter();
  const { user, loading, signInWithGoogle } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && user) {
      router.replace("/profile");
    }
  }, [loading, user, router]);

  async function handleGoogleSignIn() {
    if (submitting) return;
    setError("");
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.push("/profile");
    } catch (err: any) {
      if (err?.code === "auth/popup-closed-by-user") {
        setError("Sign-in popup was closed before completing.");
      } else {
        setError("Unable to sign in with Google right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="mb-8">
          <p className="eyebrow">Your fragrance identity</p>
          <h1 className="display-lg">
            A shelf that
            <br />
            <span>knows you.</span>
          </h1>
          <p className="mt-4 text-sm leading-6 text-ink/55">
            Sign in with Google to save what you own, build a want-to-buy list, compare scents and sync your collection across devices.
          </p>
        </div>

        {error && <p className="mb-4 text-xs text-red-600">{error}</p>}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting || loading}
          className="primary-btn w-full"
        >
          {submitting ? "Signing in..." : "Continue with Google ↗"}
        </button>

        <p className="mt-5 text-[11px] leading-5 text-ink/55">
          Your shelf, wishlist, deal alerts and market preferences are securely stored to your account.
        </p>
      </div>
    </section>
  );
}
