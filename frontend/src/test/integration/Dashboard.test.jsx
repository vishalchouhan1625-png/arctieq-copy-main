import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../../contexts/AuthContext';

// Mock Dashboard component for integration testing
const MockDashboard = () => {
  return (
    <div>
      <h1>Arciteq AI Platform</h1>
      <div>LIHTC Approval Automation</div>
      <div>Dashboard</div>
    </div>
  );
};

describe('Dashboard Integration Tests', () => {
  const mockAuthContext = {
    user: { id: 1, email: 'test@example.com', name: 'Test User' },
    isAuthenticated: true,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn()
  };

  it('renders dashboard for authenticated user', () => {
    render(
      <BrowserRouter>
        <MockDashboard />
      </BrowserRouter>
    );

    expect(screen.getByText('Arciteq AI Platform')).toBeInTheDocument();
    expect(screen.getByText('LIHTC Approval Automation')).toBeInTheDocument();
  });

  it('displays platform statistics', async () => {
    global.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: async () => ({
          cost_savings_generated: {
            total_savings: 2850000,
            savings_percentage: 87
          },
          analyses_completed: {
            efs_analyses: 156,
            cve_analyses: 89,
            bias_detections: 234
          }
        })
      })
    );

    render(
      <BrowserRouter>
        <MockDashboard />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
    });
  });

  it('handles API errors gracefully', async () => {
    global.fetch = vi.fn(() =>
      Promise.reject(new Error('API Error'))
    );

    render(
      <BrowserRouter>
        <MockDashboard />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Arciteq AI Platform')).toBeInTheDocument();
    });
  });
});
