import type { Metadata } from 'next';
import PricingPageClient from '@/components/PricingPageClient';

export const metadata: Metadata = {
  title: 'DZ PALM — Pricing & System Configuration',
  description: 'Configure your DZ PALM deployment. Select your SEO tier, chatbot integration, and website build options with our live pricing matrix.',
};

export default function PricingPage() {
  return <PricingPageClient />;
}
