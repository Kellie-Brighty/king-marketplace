/**
 * Paystack Inline Checkout Helper
 * Uses official Paystack Inline JS (https://js.paystack.co/v1/inline.js)
 * Zero external 3rd-party npm package vulnerabilities.
 */

declare global {
  interface Window {
    PaystackPop?: {
      setup: (options: PaystackSetupOptions) => {
        openIframe: () => void;
      };
    };
  }
}

export interface PaystackSetupOptions {
  key: string;
  email: string;
  amount: number; // in Kobo
  ref: string;
  currency?: string;
  channels?: string[];
  metadata?: any;
  callback: (response: {
    reference: string;
    trans?: string;
    status?: string;
    message?: string;
    transaction?: string;
    [key: string]: any;
  }) => void;
  onClose: () => void;
}

let scriptLoadingPromise: Promise<void> | null = null;

export function loadPaystackScript(): Promise<void> {
  if (window.PaystackPop) {
    return Promise.resolve();
  }

  if (scriptLoadingPromise) {
    return scriptLoadingPromise;
  }

  scriptLoadingPromise = new Promise((resolve, reject) => {
    // Check if script element already exists
    const existingScript = document.getElementById('paystack-inline-js');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve());
      existingScript.addEventListener('error', (e) => reject(new Error('Failed to load Paystack script')));
      return;
    }

    const script = document.createElement('script');
    script.id = 'paystack-inline-js';
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.async = true;

    script.onload = () => {
      resolve();
    };

    script.onerror = () => {
      scriptLoadingPromise = null;
      reject(new Error('Unable to connect to Paystack payment gateway. Please check your network connection.'));
    };

    document.head.appendChild(script);
  });

  return scriptLoadingPromise;
}

export async function openPaystackInline(options: PaystackSetupOptions): Promise<void> {
  await loadPaystackScript();

  if (!window.PaystackPop) {
    throw new Error('Paystack gateway was not initialized properly');
  }

  const handler = window.PaystackPop.setup(options);
  handler.openIframe();
}
