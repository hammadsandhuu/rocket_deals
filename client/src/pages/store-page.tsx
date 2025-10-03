import PopularDealsSidebar from '@/components/popular-deals-sidebar';
import { PostsSection } from '@/components/store-page/posts-section.tsx';
import { useStore } from '@/lib/fetch-stores';
import { useRoute } from 'wouter';

// Components for loading and error states
function StoreLoading() {
  return <div className="p-4 text-center">Loading store details…</div>;
}

function StoreError() {
  return <div className="p-4 text-center">Error loading store details.</div>;
}

function StoreNotFound() {
  return <div className="p-4 text-center">Store not found.</div>;
}

// Component for rendering the store header
function StoreHeader({
  store,
}: {
  store: { iconUrl?: string; name: string; description: string };
}) {
  let iconUrl = undefined;
  if (store.iconUrl) {
    // If iconUrl doesn't start with http, use the current site's origin.
    iconUrl = store.iconUrl.startsWith('http')
      ? store.iconUrl
      : `${window.location.origin}/${store.iconUrl}`;
  }

  return (
    <div className="mb-8 px-4">
      <div className="shadow rounded-lg p-6 flex items-center gap-6">
        {iconUrl && (
          <img
            src={iconUrl}
            className="w-16 h-16 object-contain"
            alt={`${store.name} logo`}
          />
        )}
        <div>
          <h1 className="text-3xl font-bold">{store.name}</h1>
          <p className="mt-2 text-muted-foreground">{store.description}</p>
        </div>
      </div>
    </div>
  );
}

export default function StorePage() {
  const [, params] = useRoute('/store/:slug');
  const storeSlug = params?.slug;

  // Always call the store hook, even if storeSlug is empty.
  const {
    data: store,
    isLoading: isLoadingStore,
    error,
  } = useStore(storeSlug || '', {
    enabled: Boolean(storeSlug),
  });

  // Render store loading/error states first.
  if (!storeSlug) return <StoreNotFound />;
  if (isLoadingStore) return <StoreLoading />;
  if (error) return <StoreError />;
  if (!store) return <StoreNotFound />;

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-grow pb-8">
        <StoreHeader store={store} />
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main deals feed */}
          <div className="flex-1 lg:max-w-[80%]">
            <PostsSection storeSlug={store.slug} />
          </div>
          {/* Sidebar */}
          <div className="w-full lg:w-80">
            <PopularDealsSidebar />
          </div>
        </div>
      </div>
    </div>
  );
}
