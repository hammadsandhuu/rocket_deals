import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState } from 'react';

interface AddUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (userData: {
    email: string;
    permissions: {
      isSuperUser: boolean;
      isStaff: boolean;
      isModerator: boolean;
    };
  }) => void;
}

const defaultPermissions = {
  isSuperUser: false,
  isModerator: false,
  isStaff: false,
};

export function AddUserDialog({
  open,
  onOpenChange,
  onSave,
}: AddUserDialogProps) {
  const [email, setEmail] = useState('');
  const [permissions, setPermissions] = useState(defaultPermissions);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ email, permissions });
    setEmail('');
    setPermissions(defaultPermissions);
  };

  const handleCancel = () => {
    setEmail('');
    setPermissions(defaultPermissions);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New User</DialogTitle>
          <DialogDescription>
            Enter the email and set permissions for the new user.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-4">
              <Label>Permissions</Label>
              <div className="flex flex-col gap-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isSuperUser"
                    checked={permissions.isSuperUser}
                    onCheckedChange={(checked) =>
                      setPermissions({ ...permissions, isSuperUser: !!checked })
                    }
                  />
                  <Label htmlFor="isSuperUser">Super User</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isStaff"
                    checked={permissions.isStaff}
                    onCheckedChange={(checked) =>
                      setPermissions({ ...permissions, isStaff: !!checked })
                    }
                  />
                  <Label htmlFor="isStaff">Staff</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isModerator"
                    checked={permissions.isModerator}
                    onCheckedChange={(checked) =>
                      setPermissions({ ...permissions, isModerator: !!checked })
                    }
                  />
                  <Label htmlFor="isModerator">Moderator</Label>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit">Add User</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
