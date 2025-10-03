import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Currency, Store } from '@/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState } from 'react';

export default function StoresSectionInline() {
  const queryClient = useQueryClient();
  // Input value for the search field
  const [storeSearch, setStoreSearch] = useState('');
  // The actual search query used by the backend call
  const [query, setQuery] = useState('');
  // State for currency filter (empty string means no filter)
  const [storeCurrency, setStoreCurrency] = useState('');
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);

  // New store inline state (for adding a store)
  const [newStore, setNewStore] = useState<Store>({
    slug: '',
    name: '',
    currency: 'USD',
    url: '',
    iconUrl: '',
    description: '',
  });
  // Editing store inline state (only one row can be edited at a time)
  const [editingStore, setEditingStore] = useState<Store | null>(null);

  // Fetch stores with pagination and search query (including currency filter)
  const {
    data: storeData = {
      data: [],
      total: 0,
      page: currentPage,
      limit: pageSize,
    },
    isLoading,
    error,
  } = useQuery({
    queryKey: ['stores', query, storeCurrency, currentPage],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (query) {
        params.append('search', query);
      }
      // Add currency parameter if a filter is selected.
      if (storeCurrency) {
        params.append('currency', storeCurrency);
      }
      params.append('page', currentPage.toString());
      params.append('limit', pageSize.toString());
      const res = await fetch(`/api/stores?${params.toString()}`);
      if (!res.ok) throw new Error('Error fetching stores');
      return res.json();
    },
  });

  // Mutation to add a new store
  const addStoreMutation = useMutation({
    mutationFn: async (store: Store) => {
      const res = await fetch('/api/stores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(store),
      });
      if (!res.ok) throw new Error('Error creating store');
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['stores'] });
      setNewStore({
        slug: '',
        name: '',
        currency: 'USD',
        url: '',
        iconUrl: '',
        description: '',
      });
    },
  });

  // Mutation to update an existing store
  const updateStoreMutation = useMutation({
    mutationFn: async (store: Store) => {
      const { slug, ...rest } = store;
      const res = await fetch(`/api/stores/${slug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rest),
      });
      if (!res.ok) throw new Error('Error updating store');
      return res.json();
    },
    onSuccess: (updatedStore: Store) => {
      queryClient.setQueryData(['stores'], (oldData: any) => {
        if (!oldData) return;
        return {
          ...oldData,
          data: oldData.data.map((store: Store) =>
            store.slug === updatedStore.slug ? updatedStore : store,
          ),
        };
      });
      setEditingStore(null);
    },
  });

  const handleAddStore = (e: React.FormEvent) => {
    e.preventDefault();
    addStoreMutation.mutate(newStore);
  };

  const handleUpdateStore = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStore) {
      updateStoreMutation.mutate(editingStore);
    }
  };

  // When search is clicked, update both the search query and currency filter, and reset page to 1.
  const handleSearch = () => {
    setQuery(storeSearch);
    setCurrentPage(1);
  };

  if (isLoading) return <div>Loading stores...</div>;
  if (error) return <div>Error loading stores</div>;

  const totalPages = Math.ceil(storeData.total / pageSize);

  return (
    <Card className="p-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-4 mb-6">
        <h2 className="text-xl font-semibold">Store Management</h2>
        <div className="flex items-center gap-4">
          <Input
            placeholder="Search stores by name..."
            value={storeSearch}
            onChange={(e) => setStoreSearch(e.target.value)}
            className="w-[250px]"
          />
          {/* Currency Filter */}
          <Select
            value={storeCurrency}
            onValueChange={(value) => setStoreCurrency(value)}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All currencies" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="CAD">CAD</SelectItem>
            </SelectContent>
          </Select>
          <Button className="gap-2" onClick={handleSearch}>
            <Search className="h-4 w-4" />
            Search
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Store Slug</TableHead>
            <TableHead>Store Name</TableHead>
            <TableHead>Currency</TableHead>
            <TableHead>Base URL</TableHead>
            <TableHead>Icon URL</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {/* Inline Add New Store Row */}
          <TableRow>
            <TableCell>
              <Input
                placeholder="Slug"
                value={newStore.slug}
                onChange={(e) =>
                  setNewStore({ ...newStore, slug: e.target.value })
                }
              />
            </TableCell>
            <TableCell>
              <Input
                placeholder="Name"
                value={newStore.name}
                onChange={(e) =>
                  setNewStore({ ...newStore, name: e.target.value })
                }
              />
            </TableCell>
            <TableCell>
              <Select
                value={newStore.currency}
                onValueChange={(value) =>
                  setNewStore({ ...newStore, currency: value as Currency })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="CAD">CAD</SelectItem>
                </SelectContent>
              </Select>
            </TableCell>
            <TableCell>
              <Input
                placeholder="Base URL"
                value={newStore.url}
                onChange={(e) =>
                  setNewStore({ ...newStore, url: e.target.value })
                }
              />
            </TableCell>
            <TableCell>
              <Input
                placeholder="Icon URL"
                value={newStore.iconUrl}
                onChange={(e) =>
                  setNewStore({ ...newStore, iconUrl: e.target.value })
                }
              />
            </TableCell>
            <TableCell>
              <Input
                placeholder="Description"
                value={newStore.description}
                onChange={(e) =>
                  setNewStore({ ...newStore, description: e.target.value })
                }
              />
            </TableCell>
            <TableCell>
              <Button
                variant="ghost"
                onClick={handleAddStore}
                disabled={addStoreMutation.isPending}
              >
                {addStoreMutation.isPending ? 'Saving...' : 'Save'}
              </Button>
            </TableCell>
          </TableRow>

          {/* Existing Stores Rows */}
          {storeData.stores.map((store: Store) => {
            const isEditing = editingStore && editingStore.slug === store.slug;
            return (
              <TableRow key={store.slug}>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={editingStore?.slug || ''}
                      onChange={(e) =>
                        setEditingStore({
                          ...editingStore!,
                          slug: e.target.value,
                        })
                      }
                      disabled
                    />
                  ) : (
                    store.slug
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={editingStore?.name || ''}
                      onChange={(e) =>
                        setEditingStore({
                          ...editingStore!,
                          name: e.target.value,
                        })
                      }
                    />
                  ) : (
                    store.name
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Select
                      value={editingStore?.currency || 'USD'}
                      onValueChange={(value) =>
                        setEditingStore({
                          ...editingStore!,
                          currency: value as Currency,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="CAD">CAD</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    store.currency
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={editingStore?.url || ''}
                      onChange={(e) =>
                        setEditingStore({
                          ...editingStore!,
                          url: e.target.value,
                        })
                      }
                    />
                  ) : (
                    store.url
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={editingStore?.iconUrl || ''}
                      onChange={(e) =>
                        setEditingStore({
                          ...editingStore!,
                          iconUrl: e.target.value,
                        })
                      }
                    />
                  ) : (
                    store.iconUrl
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <Input
                      value={editingStore?.description || ''}
                      onChange={(e) =>
                        setEditingStore({
                          ...editingStore!,
                          description: e.target.value,
                        })
                      }
                    />
                  ) : (
                    store.description
                  )}
                </TableCell>
                <TableCell>
                  {isEditing ? (
                    <>
                      <Button
                        onClick={handleUpdateStore}
                        disabled={updateStoreMutation.isPending}
                      >
                        {updateStoreMutation.isPending ? 'Saving...' : 'Save'}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => setEditingStore(null)}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="ghost"
                      onClick={() => setEditingStore(store)}
                    >
                      Edit
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Pagination Controls */}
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
