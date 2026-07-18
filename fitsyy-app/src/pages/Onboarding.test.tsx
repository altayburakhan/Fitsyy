import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Onboarding from './Onboarding';

const mockNavigate = vi.fn();
const mockRefreshProfile = vi.fn();
const mockSignOut = vi.fn();
const mockRpc = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ refreshProfile: mockRefreshProfile, signOut: mockSignOut }),
}));

vi.mock('../lib/supabase', () => ({
  supabase: { rpc: (...args: unknown[]) => mockRpc(...args) },
}));

describe('Onboarding page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a gym with the default (fitness) type and navigates home', async () => {
    mockRpc.mockResolvedValue({ error: null });
    render(<MemoryRouter><Onboarding /></MemoryRouter>);

    await userEvent.type(screen.getByPlaceholderText('Örn: Atlas Fitness'), 'Atlas Fitness');
    await userEvent.click(screen.getByRole('button', { name: 'Salonu Oluştur' }));

    await waitFor(() => expect(mockRpc).toHaveBeenCalledWith('setup_gym', expect.objectContaining({
      gym_name: 'Atlas Fitness',
      gym_type: 'fitness',
      gym_slug: expect.stringMatching(/^atlas-fitness-\d+$/),
    })));
    await waitFor(() => expect(mockRefreshProfile).toHaveBeenCalled());
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/'));
  });

  it('creates a gym with the selected type (pilates)', async () => {
    mockRpc.mockResolvedValue({ error: null });
    render(<MemoryRouter><Onboarding /></MemoryRouter>);

    await userEvent.type(screen.getByPlaceholderText('Örn: Atlas Fitness'), 'Zen Pilates');
    await userEvent.click(screen.getByText('Pilates Stüdyosu'));
    await userEvent.click(screen.getByRole('button', { name: 'Salonu Oluştur' }));

    await waitFor(() => expect(mockRpc).toHaveBeenCalledWith('setup_gym', expect.objectContaining({
      gym_type: 'pilates',
    })));
  });

  it('shows an error and does not navigate when gym creation fails', async () => {
    mockRpc.mockResolvedValue({ error: { message: 'db error' } });
    render(<MemoryRouter><Onboarding /></MemoryRouter>);

    await userEvent.type(screen.getByPlaceholderText('Örn: Atlas Fitness'), 'Atlas Fitness');
    await userEvent.click(screen.getByRole('button', { name: 'Salonu Oluştur' }));

    expect(await screen.findByText('Salon oluşturulamadı. Lütfen tekrar dene.')).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
