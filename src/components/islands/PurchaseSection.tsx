import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ShoppingCart, Download, CheckCircle, Loader2 } from 'lucide-react';

const PRICE = 49; // US dollars
const productInfo = {
  name: 'First Steps',
  price: PRICE,
  quantity: 1,
  sku: 'p001',
};

const PAYMENT_TIMEOUT_MS = 120000; // 2 minutes

const PurchaseSection = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [customerData, setCustomerData] = useState({
    name: '',
    email: '',
    phone: '+1',
    discountCode: '',
  });
  const [loading, setLoading] = useState(false);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState('');
  const [emailError, setEmailError] = useState('');

  // Download state
  const [downloadToken, setDownloadToken] = useState<string | null>(null);
  const [paymentTimedOut, setPaymentTimedOut] = useState(false);

  // Discount state
  const [finalPrice, setFinalPrice] = useState<number | null>(null);
  const [discountApplied, setDiscountApplied] = useState<{
    code: string;
    percentage: number;
  } | null>(null);
  const [discountValidating, setDiscountValidating] = useState(false);
  const [discountValidation, setDiscountValidation] = useState<{
    checked: boolean;
    valid: boolean;
    newPrice: number | null;
  }>({ checked: false, valid: false, newPrice: null });

  // Refs for cleanup
  const socketRef = useRef<Socket | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup function
  const cleanup = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Setup WebSocket when invoice is created
  useEffect(() => {
    if (!invoiceId || step !== 2) return;

    const backendUrl = import.meta.env.PUBLIC_BACKEND_URL;
    const socket = io(backendUrl, {
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('WebSocket connected, subscribing to invoice:', invoiceId);
      socket.emit('subscribe-invoice', invoiceId);
    });

    socket.on(
      'payment-success',
      (data: { token: string; invoiceId: string }) => {
        console.log('Payment success received:', data);
        setDownloadToken(data.token);
        setStep(3);

        // Auto-trigger download
        const downloadUrl = `${backendUrl}/api/download/${data.token}`;
        window.location.href = downloadUrl;
      },
    );

    socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    socket.on('connect_error', (error: Error) => {
      console.error('WebSocket connection error:', error);
    });

    // Set timeout for fallback message
    timeoutRef.current = setTimeout(() => {
      setPaymentTimedOut(true);
    }, PAYMENT_TIMEOUT_MS);

    return () => {
      cleanup();
    };
  }, [invoiceId, step, cleanup]);

  // Cleanup on unmount or modal close
  useEffect(() => {
    if (!isOpen) {
      cleanup();
    }
  }, [isOpen, cleanup]);

  const handleOpenModal = () => {
    setIsOpen(true);
    setStep(1);
    setCustomerData({ name: '', email: '', phone: '+1', discountCode: '' });
    setPhoneError('');
    setEmailError('');
    setPaymentUrl(null);
    setInvoiceId(null);
    setOrderId(null);
    setDownloadToken(null);
    setPaymentTimedOut(false);
    setFinalPrice(null);
    setDiscountApplied(null);
    setDiscountValidating(false);
    setDiscountValidation({ checked: false, valid: false, newPrice: null });
  };

  const handleValidateDiscount = async () => {
    if (!customerData.discountCode.trim()) {
      return;
    }

    setDiscountValidating(true);
    setDiscountValidation({ checked: false, valid: false, newPrice: null });

    try {
      const response = await fetch(
        `${import.meta.env.PUBLIC_BACKEND_URL}/api/validate-discount`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code: customerData.discountCode,
            amount: PRICE,
          }),
        },
      );

      const data = await response.json();

      setDiscountValidation({
        checked: true,
        valid: data.valid,
        newPrice: data.finalAmount || null,
      });
    } catch (error) {
      console.error('Error validating discount:', error);
      setDiscountValidation({
        checked: true,
        valid: false,
        newPrice: null,
      });
    } finally {
      setDiscountValidating(false);
    }
  };

  const getDownloadUrl = () => {
    if (!downloadToken) return '#';
    return `${import.meta.env.PUBLIC_BACKEND_URL}/api/download/${downloadToken}`;
  };

  const handleStepOneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Basic validation
    let hasError = false;
    if (!customerData.email || !/\S+@\S+\.\S+/.test(customerData.email)) {
      setEmailError('Please enter a valid email');
      hasError = true;
    } else {
      setEmailError('');
    }

    // US number: exactly 10 digits after +1
    const phoneDigits = customerData.phone.slice(2);
    if (!customerData.phone.startsWith('+1') || !/^\d{10}$/.test(phoneDigits)) {
      setPhoneError('Please enter a valid phone number');
      hasError = true;
    } else {
      setPhoneError('');
    }

    if (hasError) return;

    setLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.PUBLIC_BACKEND_URL}/api/create-invoice`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: PRICE,
            customerData: customerData,
            productInfo: {
              items: [{ ...productInfo }],
            },
          }),
        },
      );

      if (!response.ok) {
        throw new Error('Failed to create invoice');
      }

      const data = await response.json();

      setPaymentUrl(data.pageUrl);
      setInvoiceId(data.invoiceId);
      setOrderId(data.orderId);
      setFinalPrice(data.finalAmount);
      setDiscountApplied(data.discountApplied);
      setStep(2);
      console.log('Invoice created successfully:', data);
      console.log('Invoice ID:', data.invoiceId);
      console.log('Order ID:', data.orderId);
      if (data.discountApplied) {
        console.log('Discount applied:', data.discountApplied);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to create payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-soft">
        <div className="container mx-auto max-w-3xl text-center">
          <div className="bg-card p-8 sm:p-12 rounded-3xl shadow-card">
            <p className="text-muted-foreground mb-8">
              Get the speech launch program now
            </p>
            <Button
              variant="hero"
              size="xl"
              className="group text-base sm:text-xl px-6 sm:px-12 py-4 sm:py-6 h-auto w-full sm:w-auto"
              onClick={handleOpenModal}
            >
              <ShoppingCart className="mr-2 sm:mr-3 h-5 w-5 sm:h-6 sm:w-6" />
              Buy — ${PRICE}
            </Button>
          </div>
        </div>
      </section>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent
          className={
            step === 2
              ? 'sm:max-w-xl h-[95vh] max-h-[95vh] flex flex-col'
              : 'sm:max-w-xl'
          }
        >
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl text-center">
                {step === 1 && 'Your information'}
                {step === 2 && 'Payment for the "First Steps" program'}
                {step === 3 && 'Thank you for your purchase!'}
              </DialogTitle>
              <DialogDescription className="text-center">
                {step === 1 && 'Fill in your contact details'}
                {step === 2 && 'Review and confirm your information'}
                {step === 3 && 'Your program is ready to download'}
              </DialogDescription>
            </DialogHeader>

            {step === 1 && (
              <form onSubmit={handleStepOneSubmit}>
                <div className="space-y-2 pb-2">
                  <Label htmlFor="name">Your name</Label>
                  <Input
                    id="name"
                    placeholder="Enter your name"
                    value={customerData.name}
                    onChange={e =>
                      setCustomerData({
                        ...customerData,
                        name: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="space-y-2 pb-2">
                  <Label htmlFor="email">
                    Email <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Email"
                    value={customerData.email}
                    onChange={e =>
                      setCustomerData({
                        ...customerData,
                        email: e.target.value,
                      })
                    }
                    className={emailError ? 'border-destructive' : ''}
                  />
                  {emailError && (
                    <p className="text-sm text-destructive">{emailError}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">
                      Phone number <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+1XXXXXXXXXX"
                      value={customerData.phone}
                      onChange={e => {
                        // Keep the +1 (US) prefix and allow up to 10 digits after it
                        const value = e.target.value;
                        const digits = (value.startsWith('+1') ? value.slice(2) : '')
                          .replace(/\D/g, '')
                          .slice(0, 10);
                        setCustomerData({
                          ...customerData,
                          phone: '+1' + digits,
                        });
                      }}
                      className={phoneError ? 'border-destructive' : ''}
                    />
                    {phoneError && (
                      <p className="text-sm text-destructive">{phoneError}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="discountCode">Discount code</Label>
                    <div className="relative">
                      <Input
                        id="discountCode"
                        type="text"
                        placeholder="Enter code"
                        value={customerData.discountCode}
                        onChange={e => {
                          setCustomerData({
                            ...customerData,
                            discountCode: e.target.value.toUpperCase(),
                          });
                          setDiscountValidation({
                            checked: false,
                            valid: false,
                            newPrice: null,
                          });
                        }}
                        className="pr-24"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleValidateDiscount}
                        disabled={
                          discountValidating ||
                          !customerData.discountCode.trim()
                        }
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2 text-xs"
                      >
                        {discountValidating ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          'Apply'
                        )}
                      </Button>
                    </div>
                    {discountValidation.checked && discountValidation.valid && (
                      <div>
                        <p className="text-sm text-green-600">
                          Discount code is valid!
                        </p>
                        <p className="text-sm text-muted-foreground">
                          New price: ${discountValidation.newPrice}
                        </p>
                      </div>
                    )}
                    {discountValidation.checked &&
                      !discountValidation.valid && (
                        <p className="text-sm text-destructive">
                          Invalid discount code!
                        </p>
                      )}
                  </div>
                </div>

                <Button type="submit" variant="hero" className="w-full mt-6">
                  Proceed to payment
                </Button>
              </form>
            )}

            {step === 2 && (
              /* Step 2: MONOBANK's form in iframe */
              <div className="flex flex-col flex-1 min-h-0">
                <div className="text-sm text-muted-foreground mb-4">
                  <p>
                    <strong>Name:</strong> {customerData.name}
                  </p>
                  <p>
                    <strong>Email:</strong> {customerData.email}
                  </p>
                  <p>
                    <strong>Phone:</strong> {customerData.phone}
                  </p>
                  {discountApplied && (
                    <p className="text-green-600">
                      <strong>Discount:</strong> {discountApplied.percentage}%
                      (code: {discountApplied.code})
                    </p>
                  )}
                  <p>
                    <strong>Amount due:</strong>{' '}
                    {discountApplied ? (
                      <>
                        <span className="line-through text-muted-foreground mr-2">
                          ${PRICE}
                        </span>
                        <span className="text-green-600 font-bold">
                          ${finalPrice}
                        </span>
                      </>
                    ) : (
                      <span>${PRICE}</span>
                    )}
                  </p>
                  <p>
                    <strong>After payment</strong>, the file will download{' '}
                    <strong>automatically</strong> to your device
                  </p>
                </div>

                {paymentUrl ? (
                  <iframe
                    src={paymentUrl}
                    className="w-full flex-1 min-h-0 rounded-md border"
                    title="Monobank Payment"
                    allow="payment"
                  />
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    Loading payment form...
                  </div>
                )}

                {/* Timeout fallback message */}
                {paymentTimedOut && (
                  <div className="mt-4 p-4 bg-muted rounded-lg text-center">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      We are processing your payment. You will receive a
                      download link by email shortly.
                    </p>
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              /* Step 3: Download success */
              <div className="flex flex-col items-center justify-center py-8 space-y-6">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-10 w-10 text-green-600" />
                </div>

                <div className="text-center space-y-2">
                  <p className="text-muted-foreground">
                    Your download should start automatically.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    If the download did not start,{' '}
                    <a
                      href={getDownloadUrl()}
                      className="text-primary underline hover:no-underline"
                    >
                      click here to download it
                    </a>
                    .
                  </p>
                </div>

                <Button
                  variant="outline"
                  onClick={() => {
                    window.location.href = getDownloadUrl();
                  }}
                  className="gap-2"
                >
                  <Download className="h-4 w-4" />
                  Download the program
                </Button>

                <p className="text-xs text-muted-foreground text-center max-w-sm">
                  You can download the program up to 5 times within 48 hours.
                  Save the file in a safe place.
                </p>
              </div>
            )}
          </>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PurchaseSection;
