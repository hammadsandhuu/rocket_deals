import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState } from 'react';

interface Permission {
  id: number;
  isSuperUser: boolean;
  isModerator: boolean;
  isStaff: boolean;
}

interface User {
  email: string;
  username: string;
  permissions: Permission[];
}

export default function UsersSection() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const { toast } = useToast();

  const [isPermissionsDialogOpen, setIsPermissionsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [permissions, setPermissions] = useState({
    isSuperUser: false,
    isModerator: false,
    isStaff: false,
  });

  const {
    data: usersData = {
      users: [],
      total: 0,
      page: currentPage,
      limit: pageSize,
    },
    isLoading,
    error,
  } = useQuery({
    queryKey: ['users', query, currentPage],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (query) {
        params.append('email', query);
      }
      params.append('page', currentPage.toString());
      params.append('limit', pageSize.toString());
      const res = await fetch(`/api/staff/users?${params.toString()}`);
      if (!res.ok) throw new Error('Error fetching stores');
      return res.json();
    },
  });

  const updatePermissionMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(
        `/api/staff/users/${selectedUser?.email}/permissions`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(permissions),
        },
      );
      if (!response.ok) {
        throw new Error('Failed to update permissions');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setSelectedUser(null);
      toast({
        title: 'Permissions Updated',
        description: 'User permissions updated successfully.',
      });
    },
  });

  const handlePermissionsDialog = (user: User) => {
    setSelectedUser(user);
    setPermissions({
      isSuperUser: user.permissions[0]?.isSuperUser || false,
      isModerator: user.permissions[0]?.isModerator || false,
      isStaff: user.permissions[0]?.isStaff || false,
    });
    setIsPermissionsDialogOpen(true);
  };

  const handlePermissionsSave = () => {
    if (selectedUser) {
      updatePermissionMutation.mutate();
      setIsPermissionsDialogOpen(false);
    }
  };

  const handleSearch = () => {
    setQuery(userSearch);
    setCurrentPage(1);
  };

  if (isLoading) return <div>Loading users...</div>;
  if (error) return <div>Error loading users</div>;

  const totalPages = Math.ceil(parseInt(usersData.total) / pageSize);

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">User Management</h2>
        <div className="flex items-center gap-4">
          <Input
            placeholder="Search users by email..."
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            className="w-[250px]"
          />
          <Button className="gap-2" onClick={handleSearch}>
            <Search className="h-4 w-4" />
            Search
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Username</TableHead>
            <TableHead>Roles</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {usersData.users.map((user: User) => (
            <TableRow key={user.email}>
              <TableCell>{user.email}</TableCell>
              <TableCell>{user.username || 'N/A'}</TableCell>
              <TableCell>
                {user.permissions[0]?.isSuperUser && (
                  <span className="mr-2">Admin</span>
                )}
                {user.permissions[0]?.isModerator && (
                  <span className="mr-2">Moderator</span>
                )}
                {user.permissions[0]?.isStaff && <span>Staff</span>}
              </TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handlePermissionsDialog(user)}
                >
                  Change Permissions
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog
        open={isPermissionsDialogOpen}
        onOpenChange={setIsPermissionsDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update User Permissions</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={permissions.isSuperUser}
                onCheckedChange={(checked) =>
                  setPermissions({ ...permissions, isSuperUser: !!checked })
                }
              />
              <label>Admin</label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={permissions.isModerator}
                onCheckedChange={(checked) =>
                  setPermissions({ ...permissions, isModerator: !!checked })
                }
              />
              <label>Moderator</label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                checked={permissions.isStaff}
                onCheckedChange={(checked) =>
                  setPermissions({ ...permissions, isStaff: !!checked })
                }
              />
              <label>Staff</label>
            </div>
            <Button onClick={handlePermissionsSave}>Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex items-center justify-between mt-4">
        <Button
          onClick={() => setCurrentPage((old) => Math.max(old - 1, 1))}
          disabled={currentPage === 1}
        >
          Previous
        </Button>
        <span>
          Page {currentPage} of {totalPages || 1}
        </span>
        <Button
          onClick={() =>
            setCurrentPage((old) => (old < totalPages ? old + 1 : old))
          }
          disabled={currentPage === totalPages || totalPages === 0}
        >
          Next
        </Button>
      </div>
    </Card>
  );
}
