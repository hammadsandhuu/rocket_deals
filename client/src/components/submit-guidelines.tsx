import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  Camera,
  Check,
  CircleSlash,
  DollarSign,
  FileText,
  Lightbulb,
  Link,
  X,
} from 'lucide-react';

interface GuidelineProps {
  className?: string;
}

export default function SubmitGuidelines({ className }: GuidelineProps) {
  return (
    <Card className={cn('bg-muted/50', className)}>
      <div className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2 pb-2 border-b">
          <Lightbulb className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Submission Guidelines</h3>
        </div>

        {/* Steps */}
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <Link className="h-4 w-4 mt-0.5 text-primary" />
            <div>
              <p className="text-sm font-medium">Start with the deal URL</p>
              <p className="text-xs text-muted-foreground">
                Paste the direct link to the product or deal page
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <DollarSign className="h-4 w-4 mt-0.5 text-primary" />
            <div>
              <p className="text-sm font-medium">Include accurate pricing</p>
              <p className="text-xs text-muted-foreground">
                Current price and original price for comparison
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <FileText className="h-4 w-4 mt-0.5 text-primary" />
            <div>
              <p className="text-sm font-medium">Write a clear description</p>
              <p className="text-xs text-muted-foreground">
                Explain what makes this a good deal
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Camera className="h-4 w-4 mt-0.5 text-primary" />
            <div>
              <p className="text-sm font-medium">Add quality images</p>
              <p className="text-xs text-muted-foreground">
                Clear product photos help others evaluate the deal
              </p>
            </div>
          </div>
        </div>

        {/* Do's and Don'ts */}
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-green-600">
              <Check className="h-4 w-4" />
              Do's
            </div>
            <ul className="space-y-1.5">
              {[
                'Include shipping costs',
                'Mention any promo codes',
                'List item availability',
                'Compare to regular price',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 mt-0.5 text-green-600" />
                  <span className="text-xs">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-red-600">
              <X className="h-4 w-4" />
              Don'ts
            </div>
            <ul className="space-y-1.5">
              {[
                'Post expired deals',
                'Share affiliate links',
                'Submit duplicate deals',
                'Use misleading titles',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CircleSlash className="h-3.5 w-3.5 mt-0.5 text-red-600" />
                  <span className="text-xs">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Example */}
        <div className="pt-2">
          <div className="flex items-center gap-2 pb-2">
            <AlertCircle className="h-4 w-4 text-primary" />
            <p className="text-sm font-medium">Example of a good submission</p>
          </div>
          <div className="bg-background rounded-md p-3 text-xs space-y-1">
            <p className="font-medium">
              Sony WH-1000XM4 Wireless Headphones - $248 (Regular $349)
            </p>
            <p className="text-muted-foreground">
              Best Buy has the Sony WH-1000XM4 noise cancelling headphones on
              sale. Free shipping, available in black and silver. Matches the
              lowest price seen this year. Excellent noise cancellation and
              battery life.
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
