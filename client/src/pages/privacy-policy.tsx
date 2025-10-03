import { Card } from '@/components/ui/card';

export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto py-8 px-4">
      <Card className="p-6 max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>

        <div className="prose dark:prose-invert max-w-none">
          <p className="lead">
            This Privacy Policy describes how Rocket Deals ("we," "us," or
            "our") collects, uses, and shares your personal information when you
            use our service.
          </p>

          <h2>1. Information We Collect</h2>
          <h3>1.1 Information You Provide</h3>
          <ul>
            <li>Account information (username, email address, password)</li>
            <li>Profile information (display name, avatar)</li>
            <li>Content you post (deals, comments, discussions)</li>
            <li>Communications with other users</li>
          </ul>

          <h3>1.2 Automatically Collected Information</h3>
          <ul>
            <li>
              Device information (IP address, browser type, operating system)
            </li>
            <li>Usage data (pages visited, time spent, interactions)</li>
            <li>Cookies and similar tracking technologies</li>
          </ul>

          <h2>2. How We Use Your Information</h2>
          <p>We use collected information to:</p>
          <ul>
            <li>Provide and maintain the Service</li>
            <li>Personalize your experience</li>
            <li>Improve our Service</li>
            <li>Communicate with you</li>
            <li>Display relevant advertising</li>
            <li>Detect and prevent fraud</li>
          </ul>

          <h2>3. Information Sharing</h2>
          <p>We may share your information with:</p>
          <ul>
            <li>Other users (according to your privacy settings)</li>
            <li>Service providers and partners</li>
            <li>Advertisers (in aggregated, non-personal form)</li>
            <li>Law enforcement (when required by law)</li>
          </ul>

          <h2>4. Data Security</h2>
          <p>
            We implement appropriate security measures to protect your personal
            information. However, no method of transmission over the Internet is
            100% secure.
          </p>

          <h2>5. Your Rights</h2>
          <p>You have the right to:</p>
          <ul>
            <li>Access your personal information</li>
            <li>Correct inaccurate data</li>
            <li>Request deletion of your data</li>
            <li>Object to data processing</li>
            <li>Export your data</li>
          </ul>

          <h2>6. Cookies</h2>
          <p>
            We use cookies and similar tracking technologies to track activity
            and improve our Service. You can control cookie settings through
            your browser.
          </p>

          <h2>7. Third-Party Links</h2>
          <p>
            Our Service may contain links to third-party websites. We are not
            responsible for their privacy practices.
          </p>

          <h2>8. Children's Privacy</h2>
          <p>
            Our Service is not intended for children under 13. We do not
            knowingly collect information from children under 13.
          </p>

          <h2>9. Changes to Privacy Policy</h2>
          <p>
            We may update this Privacy Policy periodically. We will notify you
            of any changes by posting the new Privacy Policy on this page.
          </p>

          <h2>10. Contact Us</h2>
          <p>
            For questions about this Privacy Policy, please contact us at
            privacy@rocketdeals.com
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
