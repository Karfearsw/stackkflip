import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LeadsChart } from '../LeadsChart';
import { TasksChart } from '../TasksChart';
import { BuyersChart } from '../BuyersChart';
import { RevenuePipelineChart } from '../RevenuePipelineChart';

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
});

// Mock tRPC
jest.mock('@/lib/trpc-client', () => ({
  trpc: {
    analytics: {
      getLeadsChart: {
        useQuery: jest.fn(() => ({
          data: null,
          isLoading: false,
          error: null,
        })),
      },
      getTasksChart: {
        useQuery: jest.fn(() => ({
          data: null,
          isLoading: false,
          error: null,
        })),
      },
      getBuyersChart: {
        useQuery: jest.fn(() => ({
          data: null,
          isLoading: false,
          error: null,
        })),
      },
      getRevenuePipeline: {
        useQuery: jest.fn(() => ({
          data: null,
          isLoading: false,
          error: null,
        })),
      },
    },
  },
}));

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

const renderWithQueryClient = (component: React.ReactElement) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      {component}
    </QueryClientProvider>
  );
};

describe('Chart Components', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Guest User Mode', () => {
    beforeEach(() => {
      mockLocalStorage.getItem.mockReturnValue('true');
    });

    test('LeadsChart shows demo data badge for guest users', () => {
      renderWithQueryClient(<LeadsChart />);
      expect(screen.getByText('Demo Data')).toBeInTheDocument();
      expect(screen.getByText('Leads Over Time')).toBeInTheDocument();
    });

    test('TasksChart shows demo data badge for guest users', () => {
      renderWithQueryClient(<TasksChart />);
      expect(screen.getByText('Demo Data')).toBeInTheDocument();
      expect(screen.getByText('Task Analytics')).toBeInTheDocument();
    });

    test('BuyersChart shows demo data badge for guest users', () => {
      renderWithQueryClient(<BuyersChart />);
      expect(screen.getByText('Demo Data')).toBeInTheDocument();
      expect(screen.getByText('Buyer Engagement')).toBeInTheDocument();
    });

    test('RevenuePipelineChart shows demo data badge for guest users', () => {
      renderWithQueryClient(<RevenuePipelineChart />);
      expect(screen.getByText('Demo Data')).toBeInTheDocument();
      expect(screen.getByText('Revenue Pipeline')).toBeInTheDocument();
    });

    test('Charts have time period selectors', () => {
      renderWithQueryClient(<LeadsChart />);
      expect(screen.getByDisplayValue('30 days')).toBeInTheDocument();
      
      renderWithQueryClient(<TasksChart />);
      expect(screen.getAllByDisplayValue('30 days')).toHaveLength(2);
    });
  });

  describe('Authenticated User Mode', () => {
    beforeEach(() => {
      mockLocalStorage.getItem.mockReturnValue(null);
    });

    test('Charts do not show demo data badge for authenticated users', () => {
      renderWithQueryClient(<LeadsChart />);
      expect(screen.queryByText('Demo Data')).not.toBeInTheDocument();
      expect(screen.getByText('Leads Over Time')).toBeInTheDocument();
    });

    test('Charts show loading state for authenticated users', () => {
      const mockUseQuery = jest.fn(() => ({
        data: null,
        isLoading: true,
        error: null,
      }));

      jest.doMock('@/lib/trpc-client', () => ({
        trpc: {
          analytics: {
            getLeadsChart: { useQuery: mockUseQuery },
          },
        },
      }));

      renderWithQueryClient(<LeadsChart />);
      expect(screen.getByRole('status')).toBeInTheDocument(); // Loading spinner
    });
  });

  describe('Time Period Selection', () => {
    beforeEach(() => {
      mockLocalStorage.getItem.mockReturnValue('true');
    });

    test('Can change time period in LeadsChart', () => {
      renderWithQueryClient(<LeadsChart />);
      
      const select = screen.getByDisplayValue('30 days');
      fireEvent.click(select);
      
      // Should show dropdown options
      expect(screen.getByText('7 days')).toBeInTheDocument();
      expect(screen.getByText('90 days')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      mockLocalStorage.getItem.mockReturnValue(null);
    });

    test('Charts show error state when API fails', () => {
      const mockUseQuery = jest.fn(() => ({
        data: null,
        isLoading: false,
        error: new Error('API Error'),
      }));

      jest.doMock('@/lib/trpc-client', () => ({
        trpc: {
          analytics: {
            getLeadsChart: { useQuery: mockUseQuery },
          },
        },
      }));

      renderWithQueryClient(<LeadsChart />);
      expect(screen.getByText('Error loading chart data')).toBeInTheDocument();
    });
  });
});