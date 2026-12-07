interface ErrorBannerProps {
  messages: string[];
}

export function ErrorBanner({ messages }: ErrorBannerProps) {
  if (messages.length === 0) {
    return null;
  }

  return (
    <div className="error-banner" role="alert">
      {messages.length === 1 ? (
        <p>{messages[0]}</p>
      ) : (
        <ul className="error-banner-list">
          {messages.map((msg) => (
            <li key={msg}>{msg}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
