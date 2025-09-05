import { useEffect, useState } from "react";
import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Navigation from "@/components/Navigation";
import { useQuery } from "@tanstack/react-query";

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
const stripePromise = import.meta.env.VITE_STRIPE_PUBLIC_KEY 
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY)
  : null;

interface CheckoutFormProps {
  clientSecret: string;
  credits: number;
  amount: number;
}

const CheckoutForm = ({ clientSecret, credits, amount }: CheckoutFormProps) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/?payment=success`,
      },
    });

    setIsProcessing(false);

    if (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Payment Successful",
        description: `${credits} credits have been added to your account!`,
      });
    }
  };

  return (
    <Card className="max-w-md mx-auto" data-testid="card-payment-form">
      <CardContent className="p-6">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-foreground mb-2">Complete Your Purchase</h2>
          <div className="bg-muted p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Credits:</span>
              <span className="font-medium text-foreground">{credits}</span>
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-sm text-muted-foreground">Total:</span>
              <span className="font-bold text-foreground">${amount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <PaymentElement />
          </div>
          
          <Button 
            type="submit"
            className="w-full"
            disabled={!stripe || isProcessing}
            data-testid="button-complete-payment"
          >
            {isProcessing ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Processing...
              </>
            ) : (
              `Pay $${amount.toFixed(2)}`
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default function Checkout() {
  const [clientSecret, setClientSecret] = useState("");
  const [selectedPackage, setSelectedPackage] = useState<{credits: number, amount: number} | null>(null);
  const { toast } = useToast();

  // Fetch user profile
  const { data: user } = useQuery<{
    id: string;
    username: string;
    credits: number;
    isPro: boolean;
  }>({
    queryKey: ["/api/user/profile"],
  });

  // Credit packages
  const creditPackages = [
    { credits: 10, amount: 4.99, popular: false },
    { credits: 25, amount: 9.99, popular: true },
    { credits: 50, amount: 17.99, popular: false },
    { credits: 100, amount: 29.99, popular: false },
  ];

  const createPaymentIntent = async (credits: number, amount: number) => {
    if (!stripePromise) {
      toast({
        title: "Payment Unavailable",
        description: "Payment processing is currently unavailable. This is a demo version.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const response = await apiRequest("POST", "/api/create-payment-intent", { 
        credits, 
        amount 
      });
      const data = await response.json();
      setClientSecret(data.clientSecret);
      setSelectedPackage({ credits, amount });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (selectedPackage && clientSecret) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation user={user} />
        <div className="pt-16 min-h-screen">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold text-foreground mb-2">Complete Your Purchase</h1>
              <p className="text-muted-foreground">
                Secure payment powered by Stripe
              </p>
            </div>
            
            <Elements stripe={stripePromise} options={{ clientSecret }}>
              <CheckoutForm 
                clientSecret={clientSecret} 
                credits={selectedPackage.credits}
                amount={selectedPackage.amount}
              />
            </Elements>
            
            <div className="text-center mt-6">
              <Button 
                variant="ghost" 
                onClick={() => {
                  setSelectedPackage(null);
                  setClientSecret("");
                }}
                data-testid="button-back-to-packages"
              >
                ← Back to packages
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation user={user} />
      <div className="pt-16 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-foreground mb-2">Choose Your Credit Package</h1>
            <p className="text-muted-foreground">
              Purchase credits to grade more essays with AI-powered precision
            </p>
          </div>

          {/* Current Credits */}
          <Card className="max-w-md mx-auto mb-8" data-testid="card-current-credits">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-full flex items-center justify-center">
                <i className="fas fa-coins text-primary text-2xl"></i>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Current Balance</h3>
              <p className="text-3xl font-bold text-primary" data-testid="text-current-credits">
                {user?.credits || 0} Credits
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                {user?.isPro ? "Pro subscription active" : "Pay-per-credit pricing"}
              </p>
            </CardContent>
          </Card>

          {/* Credit Packages */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {creditPackages.map((pkg, index) => (
              <Card 
                key={index}
                className={`relative ${pkg.popular ? 'ring-2 ring-primary' : ''}`}
                data-testid={`card-package-${index}`}
              >
                {pkg.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-medium">
                      Most Popular
                    </span>
                  </div>
                )}
                
                <CardContent className="p-6 text-center">
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {pkg.credits} Credits
                  </h3>
                  
                  <div className="mb-4">
                    <span className="text-3xl font-bold text-foreground">
                      ${pkg.amount}
                    </span>
                    <span className="text-sm text-muted-foreground ml-1">
                      (${(pkg.amount / pkg.credits).toFixed(2)} per credit)
                    </span>
                  </div>
                  
                  <ul className="text-sm text-muted-foreground space-y-2 mb-6">
                    <li className="flex items-center">
                      <i className="fas fa-check text-accent mr-2"></i>
                      {pkg.credits} essay gradings
                    </li>
                    <li className="flex items-center">
                      <i className="fas fa-check text-accent mr-2"></i>
                      AI-powered feedback
                    </li>
                    <li className="flex items-center">
                      <i className="fas fa-check text-accent mr-2"></i>
                      Detailed reports
                    </li>
                    <li className="flex items-center">
                      <i className="fas fa-check text-accent mr-2"></i>
                      Never expires
                    </li>
                  </ul>
                  
                  <Button 
                    className={`w-full ${pkg.popular ? 'bg-primary hover:bg-primary/90' : ''}`}
                    variant={pkg.popular ? 'default' : 'outline'}
                    onClick={() => createPaymentIntent(pkg.credits, pkg.amount)}
                    data-testid={`button-buy-package-${index}`}
                  >
                    Buy Credits
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pro Subscription Option */}
          <Card className="max-w-2xl mx-auto mt-8 bg-gradient-to-br from-primary to-accent text-white" data-testid="card-pro-subscription">
            <CardContent className="p-8 text-center">
              <h3 className="text-2xl font-bold mb-4">
                <i className="fas fa-crown mr-2"></i>
                Upgrade to Pro
              </h3>
              
              <p className="text-white/90 mb-6">
                Get unlimited essay grading and advanced features
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="text-left">
                  <h4 className="font-semibold mb-2">Included:</h4>
                  <ul className="space-y-1 text-sm">
                    <li><i className="fas fa-infinity mr-2"></i>Unlimited essays</li>
                    <li><i className="fas fa-palette mr-2"></i>Custom rubrics</li>
                    <li><i className="fas fa-chart-line mr-2"></i>Advanced analytics</li>
                    <li><i className="fas fa-headset mr-2"></i>Priority support</li>
                  </ul>
                </div>
                <div className="text-left">
                  <h4 className="font-semibold mb-2">Benefits:</h4>
                  <ul className="space-y-1 text-sm">
                    <li><i className="fas fa-bolt mr-2"></i>Faster processing</li>
                    <li><i className="fas fa-download mr-2"></i>Export capabilities</li>
                    <li><i className="fas fa-users mr-2"></i>Team collaboration</li>
                    <li><i className="fas fa-shield-alt mr-2"></i>Enhanced security</li>
                  </ul>
                </div>
              </div>
              
              <div className="mb-6">
                <span className="text-3xl font-bold">$9.99</span>
                <span className="text-white/80">/month</span>
              </div>
              
              <Button 
                className="bg-white text-primary hover:bg-white/90 font-semibold px-8 py-3"
                data-testid="button-upgrade-pro"
              >
                Start Pro Subscription
              </Button>
              
              <p className="text-xs text-white/70 mt-4">
                Cancel anytime • No long-term commitments
              </p>
            </CardContent>
          </Card>

          {/* Security Notice */}
          <div className="text-center mt-8 text-sm text-muted-foreground">
            <i className="fas fa-lock mr-2"></i>
            Secure payments powered by Stripe • Your payment information is encrypted and secure
          </div>
        </div>
      </div>
    </div>
  );
}
