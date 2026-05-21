import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ApiError, api } from "../lib/api";

export default function AuthCallbackScreen({ onAuthenticated }) {
  const navigate = useNavigate();
  const [message, setMessage] = useState("Finishing Google sign-in...");

  useEffect(() => {
    let active = true;

    async function finalizeGoogleLogin() {
      const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = fragment.get("access_token");

      if (!accessToken) {
        setMessage("Google login did not return an access token.");
        return;
      }

      try {
        await api.getProfile(accessToken);
        if (!active) {
          return;
        }

        onAuthenticated(accessToken);
        navigate("/app/coins", { replace: true });
      } catch (error) {
        if (!active) {
          return;
        }

        if (error instanceof ApiError) {
          setMessage(error.message);
        } else {
          setMessage("Could not finish Google sign-in.");
        }
      }
    }

    finalizeGoogleLogin();
    return () => {
      active = false;
    };
  }, [navigate, onAuthenticated]);

  return (
    <main className="auth-callback">
      <section className="callback-panel">
        <p className="eyebrow">Google OAuth</p>
        <h1>{message}</h1>
        <p className="intro-copy">
          This page validates the token returned by the backend before sending
          you into the dashboard.
        </p>
      </section>
    </main>
  );
}
