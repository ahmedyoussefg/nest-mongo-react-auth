import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';
import { AuthProvider } from './auth/AuthProvider';

function renderAt(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Auth frontend flows', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redirects unauthenticated root / to /signin', async () => {
    renderAt('/');
    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }),
    ).toBeInTheDocument();
  });

  it('blocks invalid signup client-side and surfaces 409 conflict from backend', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          statusCode: 409,
          message: 'An account with this email already exists',
        },
        409,
      ),
    );

    renderAt('/signup');

    // Invalid submission should not call fetch
    await user.type(screen.getByLabelText('Name'), 'Ab');
    await user.type(screen.getByLabelText('Email'), 'bad-email');
    await user.type(screen.getByLabelText('Password'), 'weak');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      screen.getByText('Name must be at least 3 characters long.'),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    // Fix fields and submit -> backend returns 409
    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), 'Jane Doe');
    await user.clear(screen.getByLabelText('Email'));
    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'StrongP@ss1');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('An account with this email already exists'),
    ).toBeInTheDocument();
  });

  it('signs in and navigates to /app showing exact welcome text', async () => {
    const user = userEvent.setup();
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ statusCode: 401, message: 'Invalid email or password' }, 401),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          accessToken: 'jwt-token-123',
          user: { id: 'u1', name: 'Jane Doe', email: 'jane@example.com' },
        }),
      );

    renderAt('/signin');

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'WrongPass1!');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText('Invalid email or password'),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'StrongP@ss1');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByRole('heading', { name: 'Welcome to the application.' }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('auth_access_token')).toBe(
      'jwt-token-123',
    );
  });

  it('hydrates /app via /auth/me, supports avatar easter egg, and logs out to /signin', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('auth_access_token', 'persisted-jwt');
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ id: 'u1', name: 'Jane Doe', email: 'jane@example.com' }),
    );

    renderAt('/app');

    expect(
      await screen.findByRole('heading', { name: 'Welcome to the application.' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Signed in as Jane Doe/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/auth/me'),
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer persisted-jwt' },
      }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Profile initials for Jane Doe' }),
    );
    expect(
      screen.getByText(/Good to have you here, Jane\./i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Log out' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Welcome back' }),
      ).toBeInTheDocument();
    });
    expect(window.localStorage.getItem('auth_access_token')).toBeNull();
  });
});
