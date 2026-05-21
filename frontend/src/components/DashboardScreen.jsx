import { useCallback, useDeferredValue, useEffect, useState } from "react";
import {
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ApiError, api } from "../lib/api";

const navigationItems = [
  {
    to: "/app/coins",
    label: "Coins",
    description: "Browse the market list and open coin charts.",
  },
  {
    to: "/app/weather",
    label: "Weather",
    description: "See the protected air-temperature feed.",
  },
  {
    to: "/app/profile",
    label: "Profile",
    description: "Manage account details and profile photo.",
  },
];

function toProfileForm(user) {
  return {
    name: user?.name || "",
    email: user?.email || "",
    bio: user?.bio || "",
    phone: user?.phone || "",
    password: "",
  };
}

function pageMeta(pathname) {
  if (pathname.startsWith("/app/weather")) {
    return {
      eyebrow: "Weather",
      title: "Protected weather feed",
      description: "Temperature stations and place-level readings from the backend.",
    };
  }

  if (pathname.startsWith("/app/profile")) {
    return {
      eyebrow: "Profile",
      title: "Your account",
      description: "Edit your identity details and upload a fresh profile photo.",
    };
  }

  if (pathname.startsWith("/app/coins/")) {
    return {
      eyebrow: "Coin detail",
      title: "Coin chart view",
      description: "Inspect the current status, trend, and chart for a selected coin.",
    };
  }

  return {
    eyebrow: "Coins",
    title: "Market explorer",
    description: "Filter the protected market feed and open a chart for any coin.",
  };
}

function formatMoney(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return "--";
  }

  if (Math.abs(numeric) >= 1000) {
    return numeric.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }

  return numeric.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
}

function formatChartLabel(timestamp) {
  return new Date(timestamp).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getChartDomain(points) {
  if (!points.length) {
    return ["auto", "auto"];
  }

  const lows = points.map((point) => Number(point.low));
  const highs = points.map((point) => Number(point.high));
  const minValue = Math.min(...lows);
  const maxValue = Math.max(...highs);

  if (!Number.isFinite(minValue) || !Number.isFinite(maxValue)) {
    return ["auto", "auto"];
  }

  const range = maxValue - minValue;
  const padding = range === 0 ? Math.max(Math.abs(minValue) * 0.002, 0.000001) : range * 0.12;

  return [minValue - padding, maxValue + padding];
}

function Avatar({ profile, className = "avatar" }) {
  if (profile?.photo_url) {
    return <img className={className} src={profile.photo_url} alt={profile.name} />;
  }

  return (
    <div className={`${className} avatar-fallback`}>
      {(profile?.name || "U").slice(0, 1).toUpperCase()}
    </div>
  );
}

function StatusMessage({ tone = "error", text }) {
  if (!text) {
    return null;
  }

  return <p className={`inline-message inline-message--${tone}`}>{text}</p>;
}

function StatRow({ label, value }) {
  return (
    <div className="stat-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ProfilePage({
  profile,
  profileLoading,
  profileForm,
  profileFile,
  profileMessage,
  profileSaving,
  onFieldChange,
  onFileChange,
  onSave,
}) {
  return (
    <div className="content-split content-split--profile">
      <section className="panel panel-profile-card">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Current profile</p>
            <h3>Account snapshot</h3>
          </div>
        </div>

        <div className="profile-card">
          <Avatar profile={profile} className="avatar avatar-large" />
          <div>
            <strong>{profile?.name || "Loading user..."}</strong>
            <p>{profile?.email || "Waiting for profile"}</p>
          </div>
        </div>

        <dl className="detail-list">
          <div>
            <dt>Phone</dt>
            <dd>{profile?.phone || "Not added yet"}</dd>
          </div>
          <div>
            <dt>Bio</dt>
            <dd>{profile?.bio || "No bio added yet"}</dd>
          </div>
        </dl>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Edit details</p>
            <h3>Update your profile</h3>
          </div>
        </div>

        <form className="profile-form" onSubmit={onSave}>
          <label>
            <span>Name</span>
            <input
              value={profileForm.name}
              onChange={(event) => onFieldChange("name", event.target.value)}
            />
          </label>
          <label>
            <span>Email</span>
            <input
              type="email"
              value={profileForm.email}
              onChange={(event) => onFieldChange("email", event.target.value)}
            />
          </label>
          <label>
            <span>Phone</span>
            <input
              value={profileForm.phone}
              onChange={(event) => onFieldChange("phone", event.target.value)}
            />
          </label>
          <label className="profile-form__full">
            <span>Bio</span>
            <textarea
              rows="5"
              value={profileForm.bio}
              onChange={(event) => onFieldChange("bio", event.target.value)}
            />
          </label>
          <label>
            <span>New password</span>
            <input
              type="password"
              value={profileForm.password}
              onChange={(event) => onFieldChange("password", event.target.value)}
              placeholder="Leave empty to keep current password"
            />
          </label>
          <label>
            <span>Photo upload</span>
            <input
              type="file"
              accept="image/*"
              onChange={(event) => onFileChange(event.target.files?.[0] || null)}
            />
          </label>

          {profileFile ? (
            <p className="field-note profile-form__full">Selected file: {profileFile.name}</p>
          ) : null}

          <div className="profile-actions">
            <button type="submit" className="primary-button" disabled={profileSaving}>
              {profileSaving ? "Saving..." : "Save profile"}
            </button>
            {profileLoading ? <p className="muted">Loading profile...</p> : null}
          </div>

          <StatusMessage tone={profileMessage.tone} text={profileMessage.text} />
        </form>
      </section>
    </div>
  );
}

function CoinsPage({ token, runProtected }) {
  const navigate = useNavigate();
  const { symbol } = useParams();
  const selectedSymbol = symbol?.toUpperCase() || "";

  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput.trim());
  const [quote, setQuote] = useState("USDT");
  const [limit, setLimit] = useState(20);
  const [chartInterval, setChartInterval] = useState("1h");

  const [coins, setCoins] = useState([]);
  const [coinsLoading, setCoinsLoading] = useState(true);
  const [coinsError, setCoinsError] = useState("");

  const [selectedCoin, setSelectedCoin] = useState(null);
  const [chartPoints, setChartPoints] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const chartDomain = getChartDomain(chartPoints);

  useEffect(() => {
    let active = true;

    async function loadCoins() {
      setCoinsLoading(true);
      setCoinsError("");

      try {
        const payload = await runProtected(
          () => api.getCoins(token, { limit, search: deferredSearch, quote })
        );

        if (!active || !payload) {
          return;
        }

        setCoins(payload.coins || []);
      } catch (error) {
        if (!active) {
          return;
        }

        setCoinsError(
          error instanceof ApiError ? error.message : "Could not load the coin list."
        );
      } finally {
        if (active) {
          setCoinsLoading(false);
        }
      }
    }

    loadCoins();
    return () => {
      active = false;
    };
  }, [deferredSearch, limit, quote, runProtected, token]);

  useEffect(() => {
    let active = true;

    async function loadSelectedCoin() {
      if (!selectedSymbol) {
        setSelectedCoin(null);
        setChartPoints([]);
        setDetailError("");
        return;
      }

      setDetailLoading(true);
      setDetailError("");

      try {
        const [coinData, chartData] = await Promise.all([
          runProtected(() => api.getCoin(token, selectedSymbol)),
          runProtected(() =>
            api.getCoinChart(token, selectedSymbol, {
              interval: chartInterval,
              limit: 24,
            })
          ),
        ]);

        if (!active) {
          return;
        }

        if (coinData) {
          setSelectedCoin(coinData);
        }

        if (chartData) {
          setChartPoints(chartData.points || []);
        }
      } catch (error) {
        if (!active) {
          return;
        }

        setDetailError(
          error instanceof ApiError ? error.message : "Could not load the coin detail."
        );
      } finally {
        if (active) {
          setDetailLoading(false);
        }
      }
    }

    loadSelectedCoin();
    return () => {
      active = false;
    };
  }, [chartInterval, runProtected, selectedSymbol, token]);

  return (
    <div className="content-split content-split--coins">
      <section className="panel panel-coin-list">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Coins</p>
            <h3>Protected market feed</h3>
          </div>
          <span className="badge">{coins.length} loaded</span>
        </div>

        <div className="filters">
          <label>
            <span>Search</span>
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="BTC, ETH, SOL..."
            />
          </label>
          <label>
            <span>Quote</span>
            <input
              value={quote}
              onChange={(event) => setQuote(event.target.value.toUpperCase())}
              placeholder="USDT"
            />
          </label>
          <label>
            <span>Limit</span>
            <select value={limit} onChange={(event) => setLimit(Number(event.target.value))}>
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
            </select>
          </label>
        </div>

        {coinsLoading ? <p className="muted">Loading coins...</p> : null}
        <StatusMessage text={coinsError} />

        <div className="coin-list">
          {coins.map((coin) => (
            <button
              key={coin.symbol}
              type="button"
              className={`coin-row ${selectedSymbol === coin.symbol ? "coin-row--active" : ""}`}
              onClick={() => navigate(`/app/coins/${coin.symbol}`)}
            >
              <div className="coin-row__meta">
                <strong>{coin.symbol}</strong>
                <span>{coin.status}</span>
              </div>
              <div className="coin-row__numbers">
                <strong>{formatMoney(coin.last_price)}</strong>
                <span
                  className={
                    coin.price_change_percent >= 0 ? "trend-positive" : "trend-negative"
                  }
                >
                  {coin.price_change_percent.toFixed(2)}%
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="panel panel-coin-detail">
        <div className="panel-heading panel-heading--stacked">
          <div>
            <p className="eyebrow">Coin detail</p>
            <h3>{selectedCoin?.symbol || selectedSymbol || "Open a chart"}</h3>
          </div>
          <label className="interval-control">
            <span>Chart interval</span>
            <select
              value={chartInterval}
              onChange={(event) => setChartInterval(event.target.value)}
              disabled={!selectedSymbol}
            >
              <option value="15m">15m</option>
              <option value="1h">1h</option>
              <option value="4h">4h</option>
              <option value="1d">1d</option>
            </select>
          </label>
        </div>

        {!selectedSymbol ? (
          <div className="empty-state">
            <h4>Select a coin</h4>
            <p>Choose a symbol from the left and this page will open its chart view.</p>
          </div>
        ) : null}

        {detailLoading ? <p className="muted">Loading coin detail...</p> : null}
        <StatusMessage text={detailError} />

        {selectedCoin ? (
          <>
            <div className="stats-grid">
              <StatRow label="Last price" value={formatMoney(selectedCoin.last_price)} />
              <StatRow label="Price change" value={formatMoney(selectedCoin.price_change)} />
              <StatRow
                label="Change %"
                value={`${selectedCoin.price_change_percent.toFixed(2)}%`}
              />
              <StatRow label="High" value={formatMoney(selectedCoin.high_price)} />
              <StatRow label="Low" value={formatMoney(selectedCoin.low_price)} />
              <StatRow label="Trend" value={selectedCoin.trend} />
            </div>

            <div className="chart-shell">
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={chartPoints}>
                  <CartesianGrid stroke="#d7dfdb" strokeDasharray="2 4" />
                  <XAxis
                    dataKey="open_time"
                    tickFormatter={formatChartLabel}
                    minTickGap={28}
                    stroke="#52615d"
                  />
                  <YAxis
                    domain={chartDomain}
                    allowDataOverflow
                    allowDecimals
                    tickCount={6}
                    stroke="#52615d"
                    tickFormatter={(value) => formatMoney(value)}
                    width={90}
                  />
                  <Tooltip
                    formatter={(value) => formatMoney(value)}
                    labelFormatter={formatChartLabel}
                  />
                  <Line
                    type="monotone"
                    dataKey="close"
                    stroke="#0f766e"
                    dot={false}
                    strokeWidth={2.5}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}

function WeatherPage({ token, runProtected }) {
  const [weather, setWeather] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadWeather() {
      setLoading(true);
      setError("");

      try {
        const payload = await runProtected(() => api.getWeather(token));
        if (!active || !payload) {
          return;
        }

        setWeather(payload.places || []);
      } catch (requestError) {
        if (!active) {
          return;
        }

        setError(
          requestError instanceof ApiError
            ? requestError.message
            : "Could not load weather data."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadWeather();
    return () => {
      active = false;
    };
  }, [runProtected, token]);

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Weather</p>
          <h3>Air temperature places</h3>
        </div>
        <span className="badge">{weather.length} places</span>
      </div>

      {loading ? <p className="muted">Loading weather data...</p> : null}
      <StatusMessage text={error} />

      <div className="weather-table">
        <div className="weather-table__header">
          <span>Place</span>
          <span>Temperature</span>
          <span>Coordinates</span>
        </div>
        {weather.map((place) => (
          <div key={place.station_id} className="weather-table__row">
            <span>{place.name}</span>
            <strong>
              {place.temperature} {place.unit}
            </strong>
            <span>
              {place.latitude}, {place.longitude}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function DashboardScreen({ token, onSignOut }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState(toProfileForm(null));
  const [profileFile, setProfileFile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState({
    text: "",
    tone: "info",
  });

  const currentPage = pageMeta(location.pathname);

  const runProtected = useCallback(async (task) => {
    try {
      return await task();
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        onSignOut();
        navigate("/login", { replace: true });
        return null;
      }
      throw error;
    }
  }, [navigate, onSignOut]);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setProfileLoading(true);
      setProfileMessage({ text: "", tone: "info" });

      try {
        const profileData = await runProtected(() => api.getProfile(token));
        if (!active || !profileData) {
          return;
        }

        setProfile(profileData);
        setProfileForm(toProfileForm(profileData));
      } catch (error) {
        if (!active) {
          return;
        }

        setProfileMessage({
          text:
            error instanceof ApiError
              ? error.message
              : "Could not load your profile.",
          tone: "error",
        });
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [runProtected, token]);

  const handleProfileField = (key, value) => {
    setProfileForm((current) => ({ ...current, [key]: value }));
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    if (!profile) {
      return;
    }

    const formData = new FormData();
    const original = toProfileForm(profile);

    for (const fieldName of ["name", "email", "bio", "phone"]) {
      if (profileForm[fieldName] !== original[fieldName]) {
        formData.append(fieldName, profileForm[fieldName]);
      }
    }

    if (profileForm.password.trim()) {
      formData.append("password", profileForm.password.trim());
    }

    if (profileFile) {
      formData.append("photo", profileFile);
    }

    if (Array.from(formData.keys()).length === 0) {
      setProfileMessage({
        text: "No profile changes to save yet.",
        tone: "info",
      });
      return;
    }

    setProfileSaving(true);
    setProfileMessage({ text: "", tone: "info" });

    try {
      const updatedProfile = await runProtected(() => api.updateProfile(token, formData));
      if (!updatedProfile) {
        return;
      }

      setProfile(updatedProfile);
      setProfileForm(toProfileForm(updatedProfile));
      setProfileFile(null);
      setProfileMessage({
        text: "Profile updated successfully.",
        tone: "success",
      });
    } catch (error) {
      setProfileMessage({
        text:
          error instanceof ApiError
            ? error.message
            : "Could not update your profile.",
        tone: "error",
      });
    } finally {
      setProfileSaving(false);
    }
  };

  async function handleLogout() {
    try {
      await api.logout(token);
    } catch {
      // Clear local auth even if the server token is already expired or revoked.
    } finally {
      onSignOut();
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar">
        <div className="sidebar-brand">
          <h1>Infinite Assignment</h1>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "sidebar-link--active" : ""}`
              }
            >
              <strong>{item.label}</strong>
              <span>{item.description}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="sidebar-user__identity">
            <Avatar profile={profile} className="avatar avatar-sidebar" />
            <div>
              <strong>{profile?.name || "Loading user..."}</strong>
              <p>{profile?.email || "Waiting for profile"}</p>
            </div>
          </div>
          <button type="button" className="secondary-button sidebar-signout" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="workspace-main">
        <header className="page-header">
          <div>
            <p className="eyebrow">{currentPage.eyebrow}</p>
            <h2>{currentPage.title}</h2>
            <p className="page-copy">{currentPage.description}</p>
          </div>
        </header>

        <div className="page-content">
          <Routes>
            <Route index element={<Navigate to="coins" replace />} />
            <Route
              path="profile"
              element={
                <ProfilePage
                  profile={profile}
                  profileLoading={profileLoading}
                  profileForm={profileForm}
                  profileFile={profileFile}
                  profileMessage={profileMessage}
                  profileSaving={profileSaving}
                  onFieldChange={handleProfileField}
                  onFileChange={setProfileFile}
                  onSave={handleProfileSave}
                />
              }
            />
            <Route path="coins" element={<CoinsPage token={token} runProtected={runProtected} />} />
            <Route
              path="coins/:symbol"
              element={<CoinsPage token={token} runProtected={runProtected} />}
            />
            <Route
              path="weather"
              element={<WeatherPage token={token} runProtected={runProtected} />}
            />
            <Route path="*" element={<Navigate to="coins" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
