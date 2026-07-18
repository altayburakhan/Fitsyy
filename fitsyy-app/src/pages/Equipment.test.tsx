import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { chain } from '../test/supabaseMock';
import Equipment from './Equipment';

const mockFrom = vi.fn();

vi.mock('../lib/supabase', () => ({
  supabase: { from: (...args: unknown[]) => mockFrom(...args) },
}));

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ profile: { gym_id: 'gym-1' } }),
}));

describe('Equipment page (CRUD)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows an empty state when there is no equipment yet', async () => {
    mockFrom.mockImplementationOnce(() => chain({ data: [] }));
    render(<Equipment />);

    expect(await screen.findByText('Henüz ekipman yok')).toBeInTheDocument();
    expect(mockFrom).toHaveBeenCalledWith('equipment');
  });

  it('adds a new equipment item and shows it in the list', async () => {
    mockFrom.mockImplementationOnce(() => chain({ data: [] }));
    render(<Equipment />);
    await screen.findByText('Henüz ekipman yok');

    const newRow = {
      id: 'eq-1', name: 'Koşu Bandı', category: 'cardio', quantity: 2,
      status: 'active', location: 'Ana Salon', purchase_date: null, notes: null,
    };
    const insertChain = chain({ data: newRow, error: null });
    mockFrom.mockImplementationOnce(() => insertChain);

    await userEvent.click(screen.getAllByRole('button', { name: 'Ekipman Ekle' })[0]);
    await userEvent.type(screen.getByPlaceholderText('Koşu Bandı'), 'Koşu Bandı');
    await userEvent.click(screen.getAllByRole('button', { name: 'Ekipman Ekle' })[1]);

    await waitFor(() => expect(insertChain.insert).toHaveBeenCalledWith(expect.objectContaining({
      gym_id: 'gym-1',
      name: 'Koşu Bandı',
      category: 'cardio',
      status: 'active',
      quantity: 1,
    })));

    expect(await screen.findByText('Koşu Bandı')).toBeInTheDocument();
  });
});
