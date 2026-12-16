import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { KpiCards } from '../components/KpiCards';
import { WorkItemModal } from '../components/WorkItemModal';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';

describe('OpsBoard Frontend Components', () => {
  it('renders KPI summary cards with computed resolution rate', () => {
    render(
      <KpiCards
        summary={{
          total: 10,
          open: 3,
          inProgress: 2,
          resolved: 5,
          incidents: 4,
          tasks: 6,
          criticalActive: 1,
        }}
      />
    );

    expect(screen.getByText('Total Items')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('50% completion rate')).toBeInTheDocument();
    expect(screen.getByText('4 incidents · 6 tasks')).toBeInTheDocument();
  });

  it('auto-fills seeded demo credentials on LoginPage', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Lead Account/i }));
    expect(screen.getByLabelText(/Email Address/i)).toHaveValue('praneeta@opsboard.dev');
    expect(screen.getByLabelText(/Password/i)).toHaveValue('Password123!');
  });

  it('validates required title and description in WorkItemModal before submitting', () => {
    const onSubmit = vi.fn();
    render(
      <WorkItemModal
        isOpen
        initialItem={null}
        members={[]}
        submitting={false}
        serverError=""
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Create Item/i }));
    expect(screen.getByText('Title must be at least 3 characters.')).toBeInTheDocument();
    expect(screen.getByText('Description must be at least 5 characters.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Title/i), {
      target: { value: 'Fix ingress timeout' },
    });
    fireEvent.change(screen.getByLabelText(/Description/i), {
      target: { value: 'Increase upstream timeout to 30 seconds.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Item/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Fix ingress timeout',
        description: 'Increase upstream timeout to 30 seconds.',
        type: 'task',
        priority: 'medium',
        status: 'open',
      })
    );
  });
});
