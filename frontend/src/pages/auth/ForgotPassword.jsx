import { useState } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import AuthShell from "../../components/auth/AuthShell";
import Button from "../../components/common/Button";
import { useApp } from "../../hooks/useApp";
import { getAuthErrorMessage } from "../../services/authErrors";

function ForgotPassword() {
  const { resetPassword } = useApp();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <AuthShell
      title={<>Reset <span className="text-orange-500">Password</span></>}
      subtitle="Enter your email to request a password reset"
      footer={<Link to="/login" className="inline-flex items-center gap-2 text-orange-400 hover:underline"><ArrowLeft size={16} /> Back to sign in</Link>}
    >
      {status === "success" ? (
        <div role="status" className="rounded-2xl border border-orange-500/30 bg-orange-500/10 p-5 text-center">
          <p className="font-semibold text-orange-300">Reset request recorded</p>
          <p className="mt-2 text-sm text-gray-400">
            A password reset email was sent to <strong>{email}</strong> if an account exists.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatus("");
              setError("");
              setEmail("");
            }}
            className="mt-5 text-sm font-semibold text-orange-400 hover:underline"
          >
            Try another email
          </button>
        </div>
      ) : (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
              setStatus("error");
              setError("Enter a valid email address.");
              return;
            }
            setSubmitting(true);
            setError("");

            try {
              await resetPassword(email.trim());
              setStatus("success");
            } catch (authError) {
              setStatus("error");
              setError(
                getAuthErrorMessage(
                  authError,
                  "We could not send a password reset email. Please try again.",
                ),
              );
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-4"
        >
          <label className="relative block">
            <span className="sr-only">Email address</span>
            <Mail size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-orange-500" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (status === "error") {
                  setStatus("");
                  setError("");
                }
              }}
              placeholder="Email Address"
              className="w-full rounded-full border border-white/20 bg-white/[0.06] py-4 pl-12 pr-5 outline-none placeholder:text-gray-500 focus:border-orange-500"
            />
          </label>
          <Button type="submit" disabled={submitting} className="w-full disabled:cursor-wait disabled:opacity-70">
            {submitting ? "SENDING..." : "SEND RESET LINK"}
          </Button>
          {error && (
            <p role="alert" className="text-center text-sm text-red-300">
              {error}
            </p>
          )}
        </form>
      )}
    </AuthShell>
  );
}

export default ForgotPassword;
