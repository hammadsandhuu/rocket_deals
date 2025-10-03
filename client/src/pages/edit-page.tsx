import PostCard from '@/components/post-card';
import RequestStoreModal from '@/components/request-store-modal';
import SubmitGuidelines from '@/components/submit-guidelines';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarInput } from '@/components/ui/dollar-input';
import { InlineTypeaheadSelect } from '@/components/ui/inline-typeahead-select';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/wysiwyg-editor/markdown-editor';
import clientCategoryService from '@/helpers/client-category-service';
import { validateAndTransformDealSubmission } from '@/helpers/validate-and-transform-deal-submission';
import { useAuth } from '@/hooks/use-auth';
import { useCurrency } from '@/hooks/use-currency';
import { useDebounce } from '@/hooks/use-debounce';
import { useToast } from '@/hooks/use-toast';
import { useStores } from '@/lib/fetch-stores.ts';
import { formApiRequest } from '@/lib/queryClient';
import { Image, Store } from '@/types';
import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import { CloudUpload, Info, Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useRoute } from 'wouter';

type FormValues = {
  dealUrl: string;
  title: string;
  content: string;
  price: string;
  originalPrice: string;
  storeSlug: string;
  categorySlug: string;
  subCategorySlug: string;
  imageFiles: File[];
  currency: string;
  subtitle: string;
};

export default function EditPage() {
  const [, params] = useRoute('/edit-post/:id');
  const postId = params?.id;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { currency } = useCurrency();
  const { user } = useAuth();

  // Local loading state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRequestStoreModalOpen, setIsRequestStoreModalOpen] = useState(false);

  // File input ref to allow resetting
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Track server image IDs (if present)
  const [imageIds, setImageIds] = useState<(number | null)[]>([]);

  // Track existing images from server
  const [existingImages, setExistingImages] = useState<
    { id: number; url: string; sequence: number }[]
  >([]);

  // React Hook Form setup
  const form = useForm<FormValues>({
    defaultValues: {
      dealUrl: '',
      title: '',
      content: '',
      price: '',
      originalPrice: '',
      storeSlug: '',
      categorySlug: '',
      subCategorySlug: '',
      imageFiles: [],
      currency: currency,
      subtitle: '',
    },
  });

  // Add search state for stores
  const [storeSearch, setStoreSearch] = useState('');
  const debouncedStoreSearch = useDebounce(storeSearch, 300);

  // Update store loading to include search
  const { data: storesData } = useStores({
    page: 1,
    limit: 100,
    search: debouncedStoreSearch,
  });

  const storeOptions =
    storesData?.stores.map((store: Store) => ({
      label: store.name,
      value: store.slug,
    })) || [];

  const [latestFeedback, setLatestFeedback] = useState<{
    feedback: string;
    reviewedAt: string;
  } | null>(null);

  useEffect(() => {
    if (postId) {
      const fetchPost = async () => {
        try {
          const response = await fetch(`/api/posts/${postId}`);
          const postData = await response.json();
          // Populate form with fetched data
          form.reset({
            dealUrl: postData.dealUrl,
            title: postData.title,
            content: postData.content,
            price: postData.price,
            originalPrice: postData.originalPrice,
            storeSlug: postData.storeSlug,
            categorySlug: postData.categorySlug,
            subCategorySlug: postData.subCategorySlug || '',
            currency: postData.currency,
            imageFiles: [], // We'll handle images separately
            subtitle: postData.subtitle || '',
          });
          // Set image IDs from server
          const ids = postData.images.map((image: { id: number }) => image.id);
          setImageIds(ids);
          // Handle images
          if (postData.images && postData.images.length > 0) {
            setExistingImages(
              postData.images.map((img: Image, index: number) => ({
                id: img.id,
                url: img.imageUrl,
                sequence: index,
              })),
            );
            const imageFiles = await Promise.all(
              postData.images.map(async (image: { imageUrl: string }) => {
                try {
                  const response = await fetch(image.imageUrl);
                  if (!response.ok) {
                    throw new Error('Network response was not ok');
                  }
                  const blob = await response.blob();
                  return new File(
                    [blob],
                    image.imageUrl.split('/').pop() || 'image.jpg',
                    { type: blob.type },
                  );
                } catch (error: unknown) {
                  const err =
                    error instanceof Error ? error : new Error(String(error));
                  toast({
                    title: 'Error',
                    description: `Failed to fetch image: ${err.message}`,
                    variant: 'destructive',
                  });
                  return null;
                }
              }),
            );
            // Filter out any null files that may have resulted from errors
            form.setValue(
              'imageFiles',
              imageFiles.filter((f): f is File => f !== null),
            );
          }

          // Set latest feedback if available
          if (postData.latestPostReview) {
            setLatestFeedback(postData.latestPostReview);
          }
        } catch (error: unknown) {
          const err = error instanceof Error ? error : new Error(String(error));
          toast({
            title: 'Error fetching post',
            description: `Could not fetch the post data. ${err.message}`,
            variant: 'destructive',
          });
        }
      };
      fetchPost();
    }
  }, [postId, form, toast]);

  const handleDeleteImage = async (imageId: number): Promise<void> => {
    try {
      if (!postId) {
        throw new Error('No post ID provided for deleting image.');
      }
      const response = await fetch(`/api/posts/${postId}/images/${imageId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete image');
      }
      toast({
        title: 'Image Deleted',
        description: 'The image has been deleted successfully.',
      });
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast({
        title: 'Error Deleting Image',
        description: err.message || 'Something went wrong.',
        variant: 'destructive',
      });
    }
  };

  // Form submission handler for updates.
  const onSubmit = async (data: FormValues) => {
    try {
      setIsSubmitting(true);
      if (!postId) {
        toast({
          title: 'Error',
          description: 'No post ID provided for editing.',
          variant: 'destructive',
        });
        return;
      }

      // Check for at least one image (either existing or new)
      const totalImages =
        existingImages.length + form.getValues('imageFiles').length;
      if (totalImages === 0) {
        toast({
          title: 'Missing Image',
          description: 'Your post must have at least one image.',
          variant: 'destructive',
        });
        return;
      }

      const result = validateAndTransformDealSubmission(data);
      if (!result.valid) {
        toast(result.error);
        return;
      }
      const submissionData = result.submissionData;

      const updateData = {
        title: submissionData.title,
        content: submissionData.content,
        price: submissionData.price,
        originalPrice: submissionData.originalPrice,
        dealUrl: submissionData.dealUrl,
        storeSlug: submissionData.storeSlug,
        categorySlug: submissionData.categorySlug,
        subCategorySlug: submissionData.subCategorySlug || null,
        subtitle: submissionData.subtitle || null,
        imageSequence: [
          ...existingImages
            .map((img) => ({
              id: img.id,
              sequence: form
                .getValues('imageFiles')
                .findIndex((file) => file.name === img.url.split('/').pop()),
            }))
            .filter((img) => img.sequence !== -1),
        ],
      };
      const formData = new FormData();
      formData.append('jsonData', JSON.stringify(updateData));
      const existingImageNames = existingImages.map((img) =>
        img.url.split('/').pop(),
      );
      form.getValues('imageFiles').forEach((file, index) => {
        const fileName = file.name;
        if (!existingImageNames.includes(fileName)) {
          formData.append('images', file);
          formData.append(`sequence_${index}`, index.toString());
        }
      });
      await formApiRequest(`/api/posts/${postId}`, formData, 'PATCH');
      toast({
        title: 'Success',
        description: 'Your deal has been updated successfully.',
      });
      setLocation('/');
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast({
        title: 'Error updating post',
        description: err.message || 'Something went wrong.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const watchImageFiles = form.watch('imageFiles');
  const selectedCategorySlug = form.watch('categorySlug');

  const subCategoryOptions =
    clientCategoryService.slugMap[selectedCategorySlug]?.subCategories?.map(
      (subCat) => ({
        label: subCat,
        value: subCat,
      }),
    ) || [];

  const [isPreview, setIsPreview] = useState(false);

  return (
    <div className="container mx-auto p-4">
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1">
          <Card className="bg-background">
            <CardHeader>
              <CardTitle>Edit Deal</CardTitle>
              <p className="text-sm text-muted-foreground">
                Update the details of your deal.
              </p>
            </CardHeader>
            <CardContent>
              {isPreview ? (
                <div>
                  <div className="max-w-sm mx-auto">
                    <PostCard
                      preview={true}
                      post={{
                        id: Number(postId),
                        title: form.watch('title'),
                        content: form.watch('content'),
                        votes: 0,
                        voteAggregatedAt: new Date().toISOString(),
                        imageUrl:
                          watchImageFiles.length > 0
                            ? URL.createObjectURL(watchImageFiles[0])
                            : '',
                        dealUrl: form.watch('dealUrl'),
                        price: parseFloat(form.watch('price') || '0'),
                        originalPrice: parseFloat(
                          form.watch('originalPrice') || '0',
                        ),
                        storeSlug: form.watch('storeSlug'),
                        categorySlug: form.watch('categorySlug'),
                        status: 'active',
                        expiredAt: null,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                        currency: form.watch('currency'),
                        subtitle: form.watch('subtitle'),
                        commentCount: 0,
                        isBookmarked: false,
                        isOwner: true,
                        edited: true,
                        userVote: null,
                        foundBy: user?.username || '',
                        userVoteUpdatedAt: null,
                      }}
                    />
                  </div>
                  <div className="flex justify-end gap-2 mt-4">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setLocation('/')}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsPreview(false)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      onClick={form.handleSubmit(onSubmit)}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        'Update Deal'
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  {latestFeedback && (
                    <Alert>
                      <Info className="h-4 w-4" />
                      <AlertTitle>Moderator Feedback</AlertTitle>
                      <AlertDescription className="mt-2">
                        <div className="text-sm">
                          {latestFeedback.feedback}
                          <div className="text-xs text-muted-foreground mt-1">
                            Reviewed on{' '}
                            {new Date(
                              latestFeedback.reviewedAt,
                            ).toLocaleString()}
                          </div>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}
                  <div className="flex gap-2">
                    <Input
                      autoComplete="off"
                      type="text"
                      placeholder="Deal Link"
                      {...form.register('dealUrl', { required: true })}
                    />
                  </div>
                  <Input
                    autoComplete="off"
                    placeholder="Post Title"
                    {...form.register('title', { required: true })}
                  />
                  <div>
                    <label className="block text-sm font-medium text-muted-foreground mb-2">
                      Description
                    </label>
                    <MarkdownEditor
                      value={form.watch('content')}
                      onChange={(value) => form.setValue('content', value)}
                    />
                  </div>
                  <div className="space-y-4">
                    <Input
                      autoComplete="off"
                      placeholder="Subtitle (e.g., In Stock, Coming Soon)"
                      {...form.register('subtitle', {
                        maxLength: {
                          value: 100,
                          message: 'Subtitle must be less than 100 characters',
                        },
                      })}
                      onChange={(e) => {
                        form.setValue('subtitle', e.target.value);
                        if (e.target.value) {
                          form.setValue('price', '0');
                          form.setValue('originalPrice', '0');
                        }
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <DollarInput
                      placeholder="Price"
                      register={form.register('price', {
                        required: 'Price is required',
                        pattern: {
                          value: /^\d*\.?\d{0,2}$/,
                          message: 'Enter a valid price (up to two decimals).',
                        },
                        onChange: (e) => {
                          const value = e.target.value;
                          if (value.includes('.')) {
                            const [, decimals] = value.split('.');
                            if (decimals?.length > 2) {
                              e.target.value = value.slice(
                                0,
                                value.indexOf('.') + 3,
                              );
                            }
                          }
                          if (value && value !== '0') {
                            form.setValue('subtitle', '');
                          }
                        },
                      })}
                    />
                    <DollarInput
                      placeholder="Original Price (optional)"
                      register={form.register('originalPrice', {
                        pattern: {
                          value: /^\d*\.?\d{0,2}$/,
                          message: 'Enter a valid price (up to two decimals).',
                        },
                        onChange: (e) => {
                          const value = e.target.value;
                          if (value.includes('.')) {
                            const [, decimals] = value.split('.');
                            if (decimals?.length > 2) {
                              e.target.value = value.slice(
                                0,
                                value.indexOf('.') + 3,
                              );
                            }
                          }
                        },
                      })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <InlineTypeaheadSelect
                      placeholder="Select store"
                      options={storeOptions}
                      value={form.watch('storeSlug')}
                      onChange={(value) => {
                        form.setValue('storeSlug', value);
                        // Reset store search if selected store changes.
                        setStoreSearch('');
                      }}
                      onSearch={setStoreSearch}
                    />
                    <InlineTypeaheadSelect
                      placeholder="Select category"
                      options={Object.entries(
                        clientCategoryService.slugMap,
                      ).map(([slug, data]) => ({
                        label: data.name,
                        value: slug,
                      }))}
                      value={form.watch('categorySlug')}
                      onChange={(value) => {
                        form.setValue('categorySlug', value);
                        form.setValue('subCategorySlug', '');
                      }}
                    />
                  </div>
                  <div className="mt-2 text-right">
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      className="text-xs"
                      onClick={() => setIsRequestStoreModalOpen(true)}
                    >
                      Can't find the store? Request a new one
                    </Button>
                  </div>
                  <div className="mt-4">
                    <InlineTypeaheadSelect
                      placeholder="Select subcategory (optional)"
                      options={subCategoryOptions}
                      value={form.watch('subCategorySlug')}
                      onChange={(value) =>
                        form.setValue('subCategorySlug', value)
                      }
                      disabled={!selectedCategorySlug}
                    />
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <Input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          const currentFiles =
                            form.getValues('imageFiles') || [];
                          const availableSlots = 6 - currentFiles.length;
                          if (availableSlots <= 0) {
                            toast({
                              title: 'Image Limit Reached',
                              description:
                                'You can only upload up to 6 images.',
                              variant: 'destructive',
                            });
                            return;
                          }
                          const filesToAdd = files.slice(0, availableSlots);
                          form.setValue('imageFiles', [
                            ...currentFiles,
                            ...filesToAdd,
                          ]);
                        }}
                      />
                    </div>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                      }}
                      onDrop={async (e) => {
                        e.preventDefault();
                        let droppedFiles = Array.from(e.dataTransfer.files);
                        if (droppedFiles.length === 0) {
                          const urlData =
                            e.dataTransfer.getData('text/uri-list') ||
                            e.dataTransfer.getData('text/plain');
                          if (urlData) {
                            try {
                              const response = await fetch(urlData);
                              if (!response.ok) {
                                throw new Error('Network response was not ok');
                              }
                              const blob = await response.blob();
                              const file = new File(
                                [blob],
                                'dragged-image.jpg',
                                { type: blob.type },
                              );
                              droppedFiles = [file];
                            } catch (err) {
                              console.error(
                                'Failed to fetch remote image:',
                                err,
                              );
                            }
                          }
                        }
                        const currentFiles = form.getValues('imageFiles') || [];
                        const availableSlots = 6 - currentFiles.length;
                        if (availableSlots <= 0) {
                          toast({
                            title: 'Image Limit Reached',
                            description: 'You can only upload up to 6 images.',
                            variant: 'destructive',
                          });
                          return;
                        }
                        const filesToAdd = droppedFiles.slice(
                          0,
                          availableSlots,
                        );
                        form.setValue('imageFiles', [
                          ...currentFiles,
                          ...filesToAdd,
                        ]);
                      }}
                      onPaste={async (e) => {
                        e.preventDefault();
                        const clipboardItems = e.clipboardData?.items;
                        const pastedFiles: File[] = [];
                        if (clipboardItems) {
                          for (const item of Array.from(clipboardItems)) {
                            if (
                              item.kind === 'file' &&
                              item.type.startsWith('image/')
                            ) {
                              const file = item.getAsFile();
                              if (file) {
                                pastedFiles.push(file);
                              }
                            }
                          }
                        }
                        if (pastedFiles.length === 0) return;
                        const currentFiles = form.getValues('imageFiles') || [];
                        const availableSlots = 6 - currentFiles.length;
                        if (availableSlots <= 0) {
                          toast({
                            title: 'Image Limit Reached',
                            description: 'You can only upload up to 6 images.',
                            variant: 'destructive',
                          });
                          return;
                        }
                        const filesToAdd = pastedFiles.slice(0, availableSlots);
                        form.setValue('imageFiles', [
                          ...currentFiles,
                          ...filesToAdd,
                        ]);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 cursor-pointer border-dashed border-muted-foreground p-4 rounded"
                    >
                      {form.watch('imageFiles') &&
                      form.watch('imageFiles').length > 0 ? (
                        <DragDropContext
                          onDragEnd={(result) => {
                            if (!result.destination) return;
                            const files = Array.from(
                              form.getValues('imageFiles'),
                            );
                            const [reorderedItem] = files.splice(
                              result.source.index,
                              1,
                            );
                            files.splice(
                              result.destination.index,
                              0,
                              reorderedItem,
                            );
                            form.setValue('imageFiles', files);
                          }}
                        >
                          <Droppable droppableId="images">
                            {(provided) => (
                              <div
                                {...provided.droppableProps}
                                ref={provided.innerRef}
                                className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4"
                              >
                                {form
                                  .watch('imageFiles')
                                  ?.map((file, index) => (
                                    <Draggable
                                      key={index}
                                      draggableId={`image-${index}`}
                                      index={index}
                                    >
                                      {(provided) => (
                                        <div
                                          ref={provided.innerRef}
                                          {...provided.draggableProps}
                                          {...provided.dragHandleProps}
                                          className="relative aspect-square group"
                                        >
                                          <img
                                            src={URL.createObjectURL(file)}
                                            alt={`Preview ${index + 1}`}
                                            className="w-full h-full object-cover rounded-lg"
                                          />
                                          <div className="absolute top-2 right-2">
                                            <Button
                                              type="button"
                                              variant="destructive"
                                              size="icon"
                                              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                              onClick={async () => {
                                                // If this file corresponds to a server image, delete it.
                                                const imageId = imageIds[index];
                                                if (
                                                  imageId !== undefined &&
                                                  imageId !== null
                                                ) {
                                                  await handleDeleteImage(
                                                    imageId,
                                                  );
                                                }
                                                const currentFiles =
                                                  form.getValues('imageFiles');
                                                const remaining =
                                                  currentFiles.filter(
                                                    (_, i) => i !== index,
                                                  );
                                                form.setValue(
                                                  'imageFiles',
                                                  remaining,
                                                );
                                                setImageIds((prev) =>
                                                  prev.filter(
                                                    (_, i) => i !== index,
                                                  ),
                                                );
                                                if (
                                                  remaining.length === 0 &&
                                                  fileInputRef.current
                                                ) {
                                                  fileInputRef.current.value =
                                                    '';
                                                }
                                              }}
                                            >
                                              <X className="h-4 w-4" />
                                            </Button>
                                          </div>
                                          <div className="absolute bottom-2 left-2 bg-black/50 text-white px-2 py-1 rounded text-sm">
                                            {index === 0
                                              ? 'Main Image'
                                              : `Image ${index + 1}`}
                                          </div>
                                        </div>
                                      )}
                                    </Draggable>
                                  ))}
                                {provided.placeholder}
                              </div>
                            )}
                          </Droppable>
                        </DragDropContext>
                      ) : (
                        <div className="min-h-[150px] cursor-pointer flex items-center justify-center gap-2">
                          <span>Drag and Drop or Upload Media</span>
                          <CloudUpload className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setLocation('/')}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsPreview(true)}
                    >
                      Preview
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        'Update Deal'
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:w-[350px]">
          <div className="lg:sticky lg:top-4">
            <SubmitGuidelines />
          </div>
        </div>
      </div>

      <RequestStoreModal
        open={isRequestStoreModalOpen}
        onClose={() => setIsRequestStoreModalOpen(false)}
      />
    </div>
  );
}
