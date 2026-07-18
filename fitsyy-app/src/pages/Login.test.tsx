import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Login from './Login';

const mockNavigate = vi.fn();
const mockSignIn = vi.fn();
const mockSignUp = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ signIn: mockSignIn, signUp: mockSignUp }),
}));

describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('signs in with entered credentials and navigates on success', async () => {
    mockSignIn.mockResolvedValue({ error: null });
    render(<MemoryRouter><Login /></MemoryRouter>);

    await userEvent.type(screen.getByPlaceholderText('ornek@email.com'), 'user@fitsyy.com');
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'sifre123');
    await userEvent.click(screen.getByRole('button', { name: 'Giriş Yap' }));

    await waitFor(() => expect(mockSignIn).toHaveBeenCalledWith('user@fitsyy.com', 'sifre123'));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/'));
  });

  it('shows an error message and does not navigate on failed sign-in', async () => {
    mockSignIn.mockResolvedValue({ error: 'Invalid credentials' });
    render(<MemoryRouter><Login /></MemoryRouter>);

    await userEvent.type(screen.getByPlaceholderText('ornek@email.com'), 'user@fitsyy.com');
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'yanlis');
    await userEvent.click(screen.getByRole('button', { name: 'Giriş Yap' }));

    expect(await screen.findByText('E-posta veya şifre hatalı.')).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('switches to sign-up mode and calls signUp', async () => {
    mockSignUp.mockResolvedValue({ error: null, needsEmailConfirm: false });
    render(<MemoryRouter><Login /></MemoryRouter>);

    await userEvent.click(screen.getByText('Kayıt ol'));
    await userEvent.type(screen.getByPlaceholderText('Ahmet Yılmaz'), 'Yeni Kullanıcı');
    await userEvent.type(screen.getByPlaceholderText('ornek@email.com'), 'yeni@fitsyy.com');
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'sifre123');
    await userEvent.click(screen.getByRole('button', { name: 'Kayıt Ol' }));

    await waitFor(() => expect(mockSignUp).toHaveBeenCalledWith('yeni@fitsyy.com', 'sifre123', 'Yeni Kullanıcı'));
  });
});
