import StoreRequestsSection from '@/components/staff/store-requests/StoreRequestsSection';
import StoresSectionInline from '@/components/staff/stores/store-section';
import UsersSection from '@/components/staff/users/users-section';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Edit, PackagePlus, UserCheck } from 'lucide-react';

export default function StaffDashboard() {
  return (
    <div className="container max-w-7xl mx-auto p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Staff Dashboard</h1>
          <p className="text-muted-foreground mt-1">Manage Users and Stores</p>
        </div>
      </div>

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList>
          <TabsTrigger value="users" className="gap-2">
            <UserCheck className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="stores" className="gap-2">
            <Edit className="h-4 w-4" />
            Stores
          </TabsTrigger>
          <TabsTrigger value="store-requests" className="gap-2">
            <PackagePlus className="h-4 w-4" />
            Store Requests
          </TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users">
          <UsersSection />
        </TabsContent>

        {/* Stores Tab */}
        <TabsContent value="stores">
          <StoresSectionInline />
        </TabsContent>

        {/* Store Requests Tab */}
        <TabsContent value="store-requests">
          <StoreRequestsSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
