import { Card } from '@/components/ui/card';

export default function TermsOfServicePage() {
  return (
    <div className="container mx-auto py-8 px-4">
      <Card className="p-6 max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Terms of Service</h1>

        <div className="prose dark:prose-invert max-w-none">
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing and using Rocket Deals (the "Service"), you agree to be
            bound by these Terms of Service ("Terms"). If you do not agree to
            these Terms, do not use the Service.
          </p>

          <h2>2. Description of Service</h2>
          <p>
            Rocket Deals is a platform that enables users to share, discover,
            and discuss deals, discounts, and promotional offers. The Service
            includes deal posting, community discussions, sponsored content, and
            user-generated content.
          </p>

          <h2>3. User Accounts</h2>
          <p>
            To access certain features of the Service, you must register for an
            account. You agree to provide accurate information and maintain the
            security of your account credentials.
          </p>

          <h2>4. User Content</h2>
          <p>
            Users may post deals, comments, and participate in discussions
            ("User Content"). You retain ownership of your User Content but
            grant Rocket Deals a worldwide, non-exclusive license to use,
            modify, and display such content.
          </p>

          <h2>5. Prohibited Content</h2>
          <p>
            Users may not post content that is illegal, fraudulent, misleading,
            or violates third-party rights. Rocket Deals reserves the right to
            remove any content at its discretion.
          </p>

          <h2>6. Sponsored Content and Advertising</h2>
          <p>
            The Service may display sponsored posts and advertisements. These
            will be clearly labeled as such. Rocket Deals is not responsible for
            third-party advertisements or promotions.
          </p>

          <h2>7. Community Guidelines</h2>
          <p>
            Users must follow our community guidelines, which include being
            respectful to others, not spamming, and not engaging in harassment
            or abuse.
          </p>

          <h2>8. Intellectual Property</h2>
          <p>
            The Service and its original content are protected by copyright,
            trademark, and other laws. Our logo, brand features, and design
            elements are trademarks of Rocket Deals.
          </p>

          <h2>9. Limitation of Liability</h2>
          <p>
            Rocket Deals is not liable for any indirect, incidental, or
            consequential damages arising from your use of the Service.
          </p>

          <h2>10. Modifications to Service</h2>
          <p>
            We reserve the right to modify or discontinue the Service at any
            time, with or without notice.
          </p>

          <h2>11. Governing Law</h2>
          <p>
            These Terms shall be governed by the laws of the jurisdiction in
            which Rocket Deals operates, without regard to its conflict of law
            provisions.
          </p>

          <h2>12. Changes to Terms</h2>
          <p>
            We reserve the right to update these Terms at any time. Continued
            use of the Service after such changes constitutes acceptance of the
            new Terms.
          </p>

          <div className="mt-6">
            <p className="text-sm text-gray-500">
              Last updated: February 5, 2025
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
