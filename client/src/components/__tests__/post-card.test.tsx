import PostListCard from '@/components/post-list-card.tsx';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { vi } from 'vitest';

import PostCard from '../post-card.tsx';

// Create mock functions for the hooks.
const voteMock = vi.fn();
const bookmarkMock = vi.fn();

vi.mock('@/hooks/use-vote', () => ({
  useVote: () => ({
    voteScore: 10,
    userVote: null,
    vote: voteMock,
    isVoting: false,
  }),
}));

vi.mock('@/hooks/use-bookmark', () => ({
  useBookmark: () => ({
    isBookmarked: false,
    bookmark: bookmarkMock,
    isBookmarking: false,
  }),
}));

vi.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({ user: { id: '1', username: 'testuser' } }),
}));

// Reset mocks before each test.
beforeEach(() => {
  voteMock.mockReset();
  bookmarkMock.mockReset();
  // Reset navigator.share for tests that need to spy on it.
  navigator.share = vi.fn();
});

// Sample post object for testing.
const post = {
  id: 1,
  title: 'Test Post',
  foundBy: 'Alice',
  createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago (new)
  imageUrl: 'https://example.com/image.jpg',
  status: 'active',
  subtitle: 'Test Subtitle',
  price: '20',
  originalPrice: '50',
  storeSlug: 'test-store',
  commentCount: 5,
  votes: 10,
  userVote: null,
  isBookmarked: false,
};

describe('PostCard Component', () => {
  test('renders subtitle when both price and subtitle is provided', () => {
    // @ts-expect-error Refactor In Phase 2
    render(<PostCard post={post} />);
    expect(screen.getByText('Test Post')).toBeInTheDocument();
    expect(screen.getByText('Test Subtitle')).toBeInTheDocument();
    expect(screen.getByText(/Found by/)).toBeInTheDocument();
    expect(screen.getByAltText('Test Post')).toBeInTheDocument();
  });

  test('renders price block when subtitle is undefined', () => {
    // Create a new post object without a subtitle.
    const postNoSubtitle = { ...post, subtitle: undefined };
    // @ts-expect-error Refactor In Phase 2
    render(<PostListCard post={postNoSubtitle} />);
    // Expect that the price block is rendered.
    expect(screen.queryByText('List Post Subtitle')).toBeNull();
    expect(screen.getByText(/\$20/)).toBeInTheDocument();
    // Verify that the original price is rendered (with line-through styling).
    expect(screen.getByText(/\$50/)).toBeInTheDocument();
    // Since discount is (50-20)/50 * 100 = 60% (>=50%), the "hot deal" emoji should appear.
    expect(screen.getByRole('img', { name: /hot deal/i })).toBeInTheDocument();
  });

  test('renders price without original price when subtitle is undefined', () => {
    // Create a new post object without a subtitle.
    const postNoSubtitleNoOriginalPrice = {
      ...post,
      subtitle: undefined,
      originalPrice: undefined,
    };
    // @ts-expect-error Refactor In Phase 2
    render(<PostListCard post={postNoSubtitleNoOriginalPrice} />);
    // Expect that the price block is rendered.
    expect(screen.queryByText('List Post Subtitle')).toBeNull();
    expect(screen.getByText(/\$20/)).toBeInTheDocument();
  });

  test('renders "New" badge if the post is new', () => {
    // @ts-expect-error Refactor In Phase 2
    render(<PostCard post={post} />);
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  test('calls vote function on vote button click', () => {
    // @ts-expect-error Refactor In Phase 2
    render(<PostCard post={post} />);
    // The vote button displays the vote score (10) along with the Heart icon.
    // We can query by text "10" and get its closest button.
    const voteButton = screen.getByText('10').closest('button');
    fireEvent.click(voteButton!);
    expect(voteMock).toHaveBeenCalledWith(1);
  });

  test('calls navigator.share on share button click', async () => {
    const shareSpy = vi.spyOn(navigator, 'share').mockResolvedValue(undefined);
    // @ts-expect-error Refactor In Phase 2
    render(<PostCard post={post} />);
    // Assume the share button is the second button in the group.
    const buttons = screen.getAllByRole('button');
    // First button is vote, second is share.
    fireEvent.click(buttons[1]);
    await waitFor(() => {
      expect(shareSpy).toHaveBeenCalledWith({ url: window.location.href });
    });
    shareSpy.mockRestore();
  });

  test('renders preview mode without links and disables share and bookmark buttons', () => {
    // @ts-expect-error Refactor In Phase 2
    render(<PostCard post={post} preview />);
    // In preview mode, LinkWrapper renders a div instead of a Link.
    const title = screen.getByText('Test Post');
    expect(title.closest('a')).toBeNull();
    // Check that the share button is disabled.
    const buttons = screen.getAllByRole('button');
    expect(buttons[1]).toBeDisabled();
    // And the bookmark button should also be disabled.
    if (buttons.length > 2) {
      expect(buttons[2]).toBeDisabled();
    }
  });

  test('renders status badge when post status is not active', () => {
    const inactivePost = { ...post, status: 'expired' };
    // @ts-expect-error Refactor In Phase 2
    render(<PostCard post={inactivePost} />);
    expect(screen.getByText(/expired/i)).toBeInTheDocument();
  });
});
