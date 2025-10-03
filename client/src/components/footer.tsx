import { CurrencySelector } from '@/components/currency-selector.tsx';
import { Rocket } from 'lucide-react';
import React from 'react';
import { Link } from 'wouter';

function Footer() {
  return (
    <footer className="mt-auto border-t">
      <div className="container mx-auto py-8">
        <div className="flex flex-col items-center justify-center text-center">
          <Link href="/" className="flex items-center gap-2 mb-4">
            <Rocket className="h-5 w-5 text-primary" />
            <span className="font-bold text-xl">
              Rocket Deals<span className="text-sm align-top">®</span>
            </span>
            <span className="inline text-sm px-2 py-1 cursor-pointer">
              <CurrencySelector />
            </span>
          </Link>
          <div className="flex gap-4 mb-4">
            <Link
              href="/terms-of-service"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Terms of Service
            </Link>
            <Link
              href="/privacy-policy"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              to="/bug-report"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Submit a Bug / Feature Request
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            Copyright 2025. Rocketdeals, LLC. All Rights Reserved
          </p>
        </div>
      </div>
    </footer>
  );
}

export default React.memo(Footer);
