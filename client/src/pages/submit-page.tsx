import { RequestStoreModal } from '@/components';
import PostCard from '@/components/post-card';
import SubmitGuidelines from '@/components/submit-guidelines';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarInput } from '@/components/ui/dollar-input';
import { InlineTypeaheadSelect } from '@/components/ui/inline-typeahead-select';
import { Input } from '@/components/ui/input';
import { MarkdownEditor } from '@/components/wysiwyg-editor/markdown-editor';
import clientCategoryService from '@/helpers/client-category-service';
import { validateAndTransformDealSubmission } from '@/helpers/validate-and-transform-deal-submission';
import { useAuth } from '@/hooks/use-auth';
import { useCurrency } from '@/hooks/use-currency.tsx';
import { useDebounce } from '@/hooks/use-debounce';
import { useToast } from '@/hooks/use-toast';
import { useStores } from '@/lib/fetch-stores.ts';
import { formApiRequest } from '@/lib/queryClient';
import { DealFormValues } from '@/types';
import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import { CloudUpload, Loader2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation } from 'wouter';

export default function SubmitPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { currency } = useCurrency();
  const { user } = useAuth();

  // Local loading state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [isRequestStoreModalOpen, setIsRequestStoreModalOpen] = useState(false);

  // File input ref to allow resetting
  const fileInputRef = useRef<HTMLInputElement>(null);

  // React Hook Form setup
  const form = useForm<DealFormValues>({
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
    storesData?.stores.map((store) => ({
      label: store.name,
      value: store.slug,
    })) || [];

  // Form submission handler
  const onSubmit = async (data: DealFormValues) => {
    try {
      setIsSubmitting(true);

      const result = validateAndTransformDealSubmission(data);
      if (!result.valid) {
        toast(result.error);
        return;
      }
      const submissionData = result.submissionData;

      const formData = new FormData();
      formData.append('jsonData', JSON.stringify(submissionData));

      // Append images with their sequence numbers
      data.imageFiles.forEach((file, index) => {
        formData.append('images', file);
        formData.append(`sequence_${index}`, index.toString());
      });

      await formApiRequest('/api/posts', formData, 'POST');

      toast({
        title: 'Success',
        description: 'Thanks, your deal has been submitted.',
      });
      setLocation('/');
    } catch (error: any) {
      toast({
        title: 'Error creating post',
        description: error.message || 'Something went wrong.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Watchers for image files and selected category
  const watchImageFiles = form.watch('imageFiles');
  const selectedCategorySlug = form.watch('categorySlug');

  // Derive subcategory options from the selected category (if any)
  const subCategoryOptions =
    clientCategoryService.slugMap[selectedCategorySlug]?.subCategories?.map(
      (subCat) => ({
        label: subCat,
        value: subCat,
      }),
    ) || [];

  return (
    <div className="container mx-auto p-4">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main Submission Form */}
        <div className="flex-1">
          <Card className="bg-background">
            <CardHeader>
              <CardTitle>Submit a New Deal</CardTitle>
              <p className="text-sm text-muted-foreground">
                Share an amazing deal you've found with the community.
              </p>
            </CardHeader>
            <CardContent>
              {isPreview ? (
                <div>
                  <div className="max-w-sm mx-auto">
                    <PostCard
                      preview={true}
                      post={{
                        id: 0,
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
                        commentCount: 0,
                        isBookmarked: false,
                        isOwner: false,
                        edited: false,
                        subtitle: form.watch('subtitle'),
                        userVote: null,
                        userVoteUpdatedAt: null,
                        foundBy: user?.username || '',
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
                          Submitting...
                        </>
                      ) : (
                        'Submit Deal'
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  <Input
                    autoComplete="off"
                    type="text"
                    placeholder="Deal Link"
                    {...form.register('dealUrl', { required: true })}
                  />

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
                      placeholder="Subtitle (optional, max 100 characters)"
                      maxLength={100}
                      {...form.register('subtitle', {
                        maxLength: {
                          value: 100,
                          message: 'Subtitle must be less than 100 characters',
                        },
                      })}
                    />

                    {/* Price fields */}
                    <div className="grid grid-cols-2 gap-4">
                      <DollarInput
                        placeholder="Price (optional if subtitle provided)"
                        register={form.register('price', {
                          pattern: {
                            value: /^\d*\.?\d{0,2}$/,
                            message:
                              'Enter a valid price (up to two decimals).',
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
                      <DollarInput
                        placeholder="Original Price (optional)"
                        register={form.register('originalPrice', {
                          pattern: {
                            value: /^\d*\.?\d{0,2}$/,
                            message:
                              'Enter a valid price (up to two decimals).',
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
                  </div>

                  {/* Store and Category selection */}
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
                        // Reset subcategory if the category changes.
                        form.setValue('subCategorySlug', '');
                      }}
                    />
                  </div>

                  {/* Subcategory selection (only enabled if a category is selected) */}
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

                  {/* Add button to request new store */}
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

                  {/* Image upload and drag/drop ordering */}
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

                        // First, check if there are files in the drop event.
                        let files = Array.from(e.dataTransfer.files);

                        // If no files, try to get a URL.
                        if (files.length === 0) {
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
                              // Create a File from the blob.
                              const file = new File(
                                [blob],
                                'dragged-image.jpg',
                                { type: blob.type },
                              );
                              files = [file];
                            } catch (err) {
                              console.error(
                                'Failed to fetch remote image:',
                                err,
                              );
                            }
                          }
                        }

                        // Enforce the max image limit.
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
                        const filesToAdd = files.slice(0, availableSlots);
                        form.setValue('imageFiles', [
                          ...currentFiles,
                          ...filesToAdd,
                        ]);
                      }}
                      onPaste={async (e) => {
                        e.preventDefault();
                        // Get image files from the clipboard data.
                        const clipboardItems = e.clipboardData?.items;
                        const files = [];
                        if (clipboardItems) {
                          for (const item of Array.from(clipboardItems)) {
                            if (
                              item.kind === 'file' &&
                              item.type.startsWith('image/')
                            ) {
                              const file = item.getAsFile();
                              if (file) {
                                files.push(file);
                              }
                            }
                          }
                        }
                        if (files.length === 0) {
                          // Optionally, handle case where pasted content isn't a file.
                          return;
                        }
                        // Enforce the max image limit.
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
                        const filesToAdd = files.slice(0, availableSlots);
                        form.setValue('imageFiles', [
                          ...currentFiles,
                          ...filesToAdd,
                        ]);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-muted-foreground p-4 rounded cursor-pointer"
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
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                const remaining = form
                                                  .getValues('imageFiles')
                                                  .filter(
                                                    (_, i) => i !== index,
                                                  );
                                                form.setValue(
                                                  'imageFiles',
                                                  remaining,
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
                          Submitting...
                        </>
                      ) : (
                        'Submit Deal'
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Guidelines sidebar */}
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
