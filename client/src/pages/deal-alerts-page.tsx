import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { BellRing, Plus, Settings2, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface DealAlert {
  id: number;
  keywords: string[];
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  notificationMethod: 'email' | 'sms' | 'both';
  enabled: boolean;
}

// Sample data for demonstration
const sampleAlerts: DealAlert[] = [
  {
    id: 1,
    keywords: ['Nintendo Switch', 'Switch OLED'],
    category: 'Gaming',
    minPrice: 200,
    maxPrice: 350,
    notificationMethod: 'email',
    enabled: true,
  },
  {
    id: 2,
    keywords: ['iPad Pro', 'iPad Air'],
    category: 'Electronics',
    minPrice: 500,
    maxPrice: 800,
    notificationMethod: 'both',
    enabled: true,
  },
];

export default function DealAlertsPage() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<DealAlert[]>(sampleAlerts);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newKeywords, setNewKeywords] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newMinPrice, setNewMinPrice] = useState('');
  const [newMaxPrice, setNewMaxPrice] = useState('');
  const [newNotificationMethod, setNewNotificationMethod] = useState<
    'email' | 'sms' | 'both'
  >('email');

  // Toggle this flag to disable/enable functionality.
  const isComingSoon = true;

  const handleCreateAlert = () => {
    const newAlert: DealAlert = {
      id: alerts.length + 1,
      keywords: newKeywords.split(',').map((k) => k.trim()),
      category: newCategory || undefined,
      minPrice: newMinPrice ? Number(newMinPrice) : undefined,
      maxPrice: newMaxPrice ? Number(newMaxPrice) : undefined,
      notificationMethod: newNotificationMethod,
      enabled: true,
    };

    setAlerts([...alerts, newAlert]);
    setIsCreateDialogOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setNewKeywords('');
    setNewCategory('');
    setNewMinPrice('');
    setNewMaxPrice('');
    setNewNotificationMethod('email');
  };

  const handleDeleteAlert = (id: number) => {
    setAlerts(alerts.filter((alert) => alert.id !== id));
  };

  const handleToggleAlert = (id: number) => {
    setAlerts(
      alerts.map((alert) =>
        alert.id === id ? { ...alert, enabled: !alert.enabled } : alert,
      ),
    );
  };

  if (!user) {
    return (
      <div className="container max-w-4xl mx-auto p-4">
        <Card className="p-8 text-center">
          <h2 className="text-2xl font-semibold mb-4">Deal Alerts</h2>
          <p className="text-muted-foreground mb-6">
            Please sign in to create and manage your deal alerts.
          </p>
          <Button asChild>
            <a href="/login">Sign In</a>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    // Wrapping in a relative container to position the overlay
    <div className="relative">
      <div className="container max-w-4xl mx-auto p-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-1">Deal Alerts</h1>
            <p className="text-muted-foreground">
              Get notified when deals matching your criteria are posted
            </p>
          </div>
          <Dialog
            open={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
          >
            <DialogTrigger asChild>
              <Button disabled={isComingSoon}>
                <Plus className="mr-2 h-4 w-4" />
                Create Alert
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Deal Alert</DialogTitle>
                <DialogDescription>
                  Set up your criteria for deal notifications
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="keywords">Keywords (comma-separated)</Label>
                  <Input
                    id="keywords"
                    placeholder="e.g., Nintendo Switch, Switch OLED"
                    value={newKeywords}
                    onChange={(e) => setNewKeywords(e.target.value)}
                    disabled={isComingSoon}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category (optional)</Label>
                  <Select
                    value={newCategory}
                    onValueChange={setNewCategory}
                    disabled={isComingSoon}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Gaming">Gaming</SelectItem>
                      <SelectItem value="Electronics">Electronics</SelectItem>
                      <SelectItem value="Fashion">Fashion</SelectItem>
                      <SelectItem value="Home">Home</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="minPrice">Min Price</Label>
                    <Input
                      id="minPrice"
                      type="number"
                      placeholder="$"
                      value={newMinPrice}
                      onChange={(e) => setNewMinPrice(e.target.value)}
                      disabled={isComingSoon}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxPrice">Max Price</Label>
                    <Input
                      id="maxPrice"
                      type="number"
                      placeholder="$"
                      value={newMaxPrice}
                      onChange={(e) => setNewMaxPrice(e.target.value)}
                      disabled={isComingSoon}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notificationMethod">
                    Notification Method
                  </Label>
                  <Select
                    value={newNotificationMethod}
                    onValueChange={(value: 'email' | 'sms' | 'both') =>
                      setNewNotificationMethod(value)
                    }
                    disabled={isComingSoon}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email only</SelectItem>
                      <SelectItem value="sms">SMS only</SelectItem>
                      <SelectItem value="both">Email & SMS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="ghost"
                  onClick={() => setIsCreateDialogOpen(false)}
                  disabled={isComingSoon}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateAlert} disabled={isComingSoon}>
                  Create Alert
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
          {alerts.map((alert) => (
            <Card key={alert.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <BellRing className="h-4 w-4 text-primary" />
                    <h3 className="font-medium">{alert.keywords.join(', ')}</h3>
                  </div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    {alert.category && <p>Category: {alert.category}</p>}
                    {(alert.minPrice || alert.maxPrice) && (
                      <p>
                        Price Range:
                        {alert.minPrice ? ` $${alert.minPrice}` : ' $0'}
                        {' - '}
                        {alert.maxPrice ? `$${alert.maxPrice}` : 'Any'}
                      </p>
                    )}
                    <p>
                      Notifications:{' '}
                      {alert.notificationMethod === 'both'
                        ? 'Email & SMS'
                        : alert.notificationMethod === 'email'
                          ? 'Email only'
                          : 'SMS only'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={alert.enabled}
                    onCheckedChange={() => handleToggleAlert(alert.id)}
                    disabled={isComingSoon}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteAlert(alert.id)}
                    disabled={isComingSoon}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                  <Button variant="ghost" size="icon" disabled={isComingSoon}>
                    <Settings2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}

          {alerts.length === 0 && (
            <Card className="p-8 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <BellRing className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-medium mb-2">No Deal Alerts</h3>
              <p className="text-muted-foreground mb-4">
                Create your first deal alert to get notified when matching deals
                are posted
              </p>
              <Button
                onClick={() => setIsCreateDialogOpen(true)}
                disabled={isComingSoon}
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Alert
              </Button>
            </Card>
          )}
        </div>
      </div>

      {/* Overlay that disables all interactions and displays "Coming Soon" */}
      {isComingSoon && (
        <div className="absolute inset-0 bg-white/15 flex items-center justify-center z-50 pointer-events-auto">
          <h1 className="text-4xl font-bold text-primary">Coming Soon</h1>
        </div>
      )}
    </div>
  );
}
