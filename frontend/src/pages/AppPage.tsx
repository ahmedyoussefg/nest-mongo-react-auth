import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';

function getEasterEggMessage(clicks: number, firstName: string): string {
  const messages = [
    `Good to have you here, ${firstName}.`,
    'Fun fact: your session was verified cleanly with JWT + MongoDB.',
    'Sending a virtual coffee your way ☕',
    'Built with NestJS, Mongoose, React & TypeScript — thanks for reviewing!',
    `You found the secret badge ✨ (${clicks} taps)`,
  ];

  const index = Math.min(clicks - 1, messages.length - 1);
  return messages[index];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'U';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [avatarClicks, setAvatarClicks] = useState(0);

  const handleLogout = () => {
    signOut();
    navigate('/signin', { replace: true });
  };

  const handleAvatarClick = () => {
    setAvatarClicks((prev) => prev + 1);
  };

  const displayName = user?.name ?? 'User';
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  const isUnlocked = avatarClicks >= 5;

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <span className="brand-mark">latch</span>

        <div className="app-topbar-actions">
          <span className="topbar-user">{user?.email}</span>
          <button
            type="button"
            className="secondary-btn"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </header>

      <main className="app-main">
        <section className="app-card" aria-labelledby="welcome-heading">
          <div className="app-card-head">
            <button
              type="button"
              className={`avatar-badge ${isUnlocked ? 'avatar-badge--party' : ''}`}
              onClick={handleAvatarClick}
              title="Tap me"
              aria-label={`Profile initials for ${displayName}`}
            >
              {isUnlocked ? '✨' : getInitials(displayName)}
            </button>
            <div>
              <p className="eyebrow">Signed in as {displayName}</p>
              <h1 id="welcome-heading" className="app-title">
                Welcome to the application.
              </h1>
            </div>
          </div>

          <p className="app-copy">
            Hey {firstName}, your account ({user?.email}) is active and ready.
          </p>

          {avatarClicks > 0 && (
            <p className="avatar-easter-egg" role="status">
              {getEasterEggMessage(avatarClicks, firstName)}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
