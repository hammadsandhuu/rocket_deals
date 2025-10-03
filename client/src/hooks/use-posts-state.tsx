import React, { createContext, ReactNode, useContext, useState } from 'react';

interface PostState {
  voteScore?: number;
  userVote?: number | null;
  bookmarked?: boolean;
}

type PostsState = {
  [postId: number]: PostState;
};

interface PostsStateContextValue {
  postsState: PostsState;
  updatePostState: (postId: number, newState: Partial<PostState>) => void;
}

const PostsStateContext = createContext<PostsStateContextValue | undefined>(
  undefined,
);

export const PostsStateProvider = ({ children }: { children: ReactNode }) => {
  const [postsState, setPostsState] = useState<PostsState>({});

  const updatePostState = (postId: number, newState: Partial<PostState>) => {
    setPostsState((prev) => ({
      ...prev,
      [postId]: { ...prev[postId], ...newState },
    }));
  };

  return (
    <PostsStateContext.Provider value={{ postsState, updatePostState }}>
      {children}
    </PostsStateContext.Provider>
  );
};

export const usePostsState = () => {
  const context = useContext(PostsStateContext);
  if (!context) {
    throw new Error('usePostsState must be used within a PostsStateProvider');
  }
  return context;
};
