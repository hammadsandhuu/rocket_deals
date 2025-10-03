import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { Crown, Loader2, Medal, Trophy } from 'lucide-react';
import { useMemo } from 'react';

interface LeaderboardUser {
  username: string;
  points: number;
  // rank will be computed in the UI
  rank?: number;
}

function getRankIcon(rank: number) {
  switch (rank) {
    case 1:
      return <Crown className="h-4 w-4 text-yellow-500" />;
    case 2:
      return <Trophy className="h-4 w-4 text-gray-400" />;
    case 3:
      return <Medal className="h-4 w-4 text-amber-700" />;
    default:
      return (
        <span className="text-sm font-medium text-muted-foreground">
          {rank}
        </span>
      );
  }
}

export default function WeeklyLeaderboard() {
  const { data: scoresData, isLoading } = useQuery<LeaderboardUser[]>({
    queryKey: ['/api/scores/leaderboard'],
    queryFn: async () => {
      const res = await fetch('/api/scores/leaderboard');
      if (!res.ok) {
        throw new Error('Failed to fetch leaderboard');
      }
      return res.json();
    },
  });

  // Compute ranks based on points (highest points get rank 1)
  const rankedUsers = useMemo(() => {
    if (!scoresData) return [];
    const sorted = [...scoresData].sort((a, b) => b.points - a.points);
    return sorted.map((user, index) => ({
      ...user,
      rank: index + 1,
    }));
  }, [scoresData]);

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold">Weekly Leaderboard</h2>
          <p className="text-xs text-muted-foreground">
            Top deal hunters this week
          </p>
        </div>
        <Trophy className="h-5 w-5 text-yellow-500" />
      </div>

      {isLoading ? (
        <Loader2 className="h-6 w-6" />
      ) : (
        <div className="space-y-3">
          {rankedUsers.map((user) => (
            <div
              key={user.username}
              className={cn(
                'flex items-center gap-3 p-2 rounded-lg transition-colors',
                user.rank === 1 && 'bg-yellow-500/10',
                user.rank === 2 && 'bg-gray-500/10',
                user.rank === 3 && 'bg-amber-700/10',
              )}
            >
              <div className="flex items-center justify-center w-6">
                {getRankIcon(user.rank!)}
              </div>
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">
                  {user.username[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user.username}</p>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-sm font-semibold">
                  {user.points.toLocaleString()}
                </span>
                <span className="text-xs text-muted-foreground">pts</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
