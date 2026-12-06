import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Entry from './components/Entry';
import api from './services/api';
import { clearStartMode } from './utils/startMode';

jest.mock('./services/api', () => {
    const mockApi = { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() };
    return {
        __esModule: true,
        default: mockApi,
        SESSION_EXPIRED_EVENT: 'freakcode:session-expired',
        getErrorMessage: (err, fallback = 'error') => err?.response?.data?.detail || fallback,
        getFieldErrors: (err) => err?.response?.data?.errors || {},
        getErrorCode: (err) => err?.response?.data?.code || null,
        getRetryAfter: () => null,
    };
});

const fakeToken = () => {
    const payload = btoa(JSON.stringify({ sub: 'om', exp: Math.floor(Date.now() / 1000) + 3600 }));
    return `header.${payload}.sig`;
};

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    clearStartMode();
    window.history.replaceState(null, '', '/');
});

test('first visit shows the landing page, not the login form', () => {
    render(<Entry />);
    expect(screen.getByRole('img', { name: 'FreakCode' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('See your placement prep add up.');
    expect(screen.getAllByRole('button', { name: 'Create free account' })[0]).toBeInTheDocument();
    expect(screen.queryByLabelText('Username or email')).not.toBeInTheDocument();
});

test('Create free account opens the create-account screen', async () => {
    render(<Entry />);
    await userEvent.click(screen.getAllByRole('button', { name: 'Create free account' })[0]);
    expect(screen.getByRole('tab', { name: 'Create account' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
});

test('"I already have an account" opens the log-in screen', async () => {
    render(<Entry />);
    await userEvent.click(screen.getAllByRole('button', { name: 'I already have an account' })[0]);
    expect(screen.getByRole('tab', { name: 'Log in' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('Username or email')).toBeInTheDocument();
});

test('someone with a valid session skips the landing page', async () => {
    api.get.mockImplementation((url) => {
        if (url === '/api/questions') return Promise.resolve({ data: [] });
        if (url === '/api/progress/my-status' || url === '/api/notes') return Promise.resolve({ data: {} });
        return Promise.reject({ response: { status: 404 } });
    });
    localStorage.setItem('token', fakeToken());
    localStorage.setItem('username', 'om');
    render(<Entry />);
    expect(await screen.findByText('@om')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create free account' })).not.toBeInTheDocument();
});

test('after the landing page was seen in this tab, a reload starts at login', () => {
    sessionStorage.setItem('freakcode:landing-seen', '1');
    render(<Entry />);
    expect(screen.queryByRole('button', { name: 'Create free account' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Log in' })).toHaveAttribute('aria-selected', 'true');
});

test('the header Log in button opens the log-in screen', async () => {
    render(<Entry />);
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByRole('tab', { name: 'Log in' })).toHaveAttribute('aria-selected', 'true');
});

test('the demo tracker updates the streak, today count and points when a row is ticked', async () => {
    render(<Entry />);
    const demo = screen.getByRole('region', { name: 'Try the tracker' });
    expect(within(demo).getByText(/6-day streak/, { selector: '.lp-streak' })).toBeInTheDocument();

    await userEvent.click(within(demo).getByLabelText('Merge k Sorted Lists')); // hard = 3 points
    expect(within(demo).getByText(/7-day streak/, { selector: '.lp-streak' })).toBeInTheDocument();
    expect(within(demo).getByText(/done today/, { selector: '.lp-stat' })).toHaveTextContent('1 done today');
    expect(within(demo).getByText(/points/, { selector: '.lp-stat' })).toHaveTextContent('189 points');

    await userEvent.click(within(demo).getByLabelText('Merge k Sorted Lists')); // untick
    expect(within(demo).getByText(/6-day streak/, { selector: '.lp-streak' })).toBeInTheDocument();
    expect(within(demo).getByText(/points/, { selector: '.lp-stat' })).toHaveTextContent('186 points');
});
