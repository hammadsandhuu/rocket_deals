import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { vi } from 'vitest';

import PostListCard from '../post-list-card.tsx';

import '@testing-library/jest-dom';

// Mock the custom hooks.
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

// Mock the Link component from wouter to simply render its children.
vi.mock('wouter', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// Sample post object for testing.
const post = {
  id: 1,
  title: 'List Post Title',
  imageUrl: 'https://example.com/list-image.jpg',
  status: 'active',
  subtitle: 'List Post Subtitle',
  price: '20',
  originalPrice: '50',
  storeSlug: 'list-store',
  commentCount: 3,
  votes: 10,
  userVote: null,
  isBookmarked: false,
  createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago (new)
  content: 'This is a sample post content.',
};

describe('PostListCard Component', () => {
  beforeEach(() => {
    voteMock.mockReset();
    bookmarkMock.mockReset();
    // Reset navigator.share for tests that use it.
    navigator.share = vi.fn();
  });

  test('renders basic post list card information', () => {
    // @ts-expect-error Refactor In Phase 2
    render(<PostListCard post={post} />);
    // Check that the title, subtitle, price, and comment count are rendered.
    expect(screen.getByText('List Post Title')).toBeInTheDocument();
    expect(screen.getByText('List Post Subtitle')).toBeInTheDocument();
    // The comment button shows the comment count.
    expect(screen.getByText('3')).toBeInTheDocument();
    // Verify that the image with the correct alt text is rendered.
    expect(screen.getByAltText('List Post Title')).toBeInTheDocument();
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

  test('renders "New" badge if the post is new', () => {
    // @ts-expect-error Refactor In Phase 2
    render(<PostListCard post={post} />);
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  test('calls vote function on vote button click', () => {
    // @ts-expect-error Refactor In Phase 2
    render(<PostListCard post={post} />);
    // The vote button renders the vote score "10". Find its closest button.
    const voteButton = screen.getByText('10').closest('button');
    fireEvent.click(voteButton!);
    expect(voteMock).toHaveBeenCalledWith(1);
  });

  test('calls navigator.share on share button click', async () => {
    const shareSpy = vi.spyOn(navigator, 'share').mockResolvedValue(undefined);
    // @ts-expect-error Refactor In Phase 2
    render(<PostListCard post={post} />);
    // The component renders multiple buttons. Based on the order:
    // 1st: vote, 2nd: share, 3rd: bookmark, 4th: comment.
    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[1]);
    await waitFor(() => {
      expect(shareSpy).toHaveBeenCalledWith({ url: window.location.href });
    });
    shareSpy.mockRestore();
  });

  test('calls bookmark function on bookmark button click', () => {
    // @ts-expect-error Refactor In Phase 2
    render(<PostListCard post={post} />);
    // The bookmark button should be the third button.
    const buttons = screen.getAllByRole('button');
    fireEvent.click(buttons[2]);
    expect(bookmarkMock).toHaveBeenCalled();
  });

  test('renders expired badge when post status is expired', () => {
    const expiredPost = { ...post, status: 'expired' };
    // @ts-expect-error Refactor In Phase 2
    render(<PostListCard post={expiredPost} />);
    expect(screen.getByText(/expired/i)).toBeInTheDocument();
  });
});
