import { Navigate, Route, Routes } from "react-router-dom";
import { useState } from "react";

import AuthCallbackScreen from "./components/AuthCallbackScreen";
import AuthScreen from "./components/AuthScreen";
import DashboardScreen from "./components/DashboardScreen";
import { clearStoredToken, getStoredToken, storeToken } from "./lib/auth";

function ProtectedRoute({ token, children }) {
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  const [token, setToken] = useState(getStoredToken());

  const handleAuthenticated = (nextToken) => {
    storeToken(nextToken);
    setToken(nextToken);
  };

  const handleSignedOut = () => {
    clearStoredToken();
    setToken("");
  };

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={token ? "/app/coins" : "/login"} replace />}
      />
      <Route
        path="/login"
        element={
          token ? (
            <Navigate to="/app/coins" replace />
          ) : (
            <AuthScreen onAuthenticated={handleAuthenticated} />
          )
        }
      />
      <Route
        path="/auth/callback"
        element={<AuthCallbackScreen onAuthenticated={handleAuthenticated} />}
      />
      <Route
        path="/app/*"
        element={
          <ProtectedRoute token={token}>
            <DashboardScreen token={token} onSignOut={handleSignedOut} />
          </ProtectedRoute>
        }
      />
      <Route
        path="*"
        element={<Navigate to={token ? "/app/coins" : "/login"} replace />}
      />
    </Routes>
  );
}
