import { useState } from "react";
import { Link } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import AuthModal from "@/components/AuthModal";

interface NavigationProps {
  user?: {
    id: string;
    username: string;
    credits: number;
    isPro: boolean;
    isAuthenticated?: boolean;
  };
}

export default function Navigation({ user }: NavigationProps) {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/logout");
      return response.json();
    },
    onSuccess: () => {
      localStorage.removeItem("auth_token");
      queryClient.invalidateQueries({ queryKey: ["/api/user/profile"] });
      toast({
        title: "Logged Out",
        description: "You have been logged out successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Logout Failed",
        description: error.message || "Failed to logout",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const handleAuthSuccess = () => {
    setShowAuthModal(false);
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-card border-b border-border backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <Link href="/" data-testid="link-home">
                <div className="flex items-center space-x-2 cursor-pointer">
                  <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                    <i className="fas fa-graduation-cap text-white text-sm"></i>
                  </div>
                  <span className="text-xl font-bold text-foreground">GradeCoach</span>
                </div>
              </Link>
              <div className="hidden md:flex items-center space-x-6">
                <Link href="/" data-testid="link-dashboard">
                  <span className="text-foreground hover:text-primary transition-colors cursor-pointer">
                    Dashboard
                  </span>
                </Link>
                <Link href="/rubrics" data-testid="link-rubrics">
                  <span className="text-muted-foreground hover:text-primary transition-colors cursor-pointer">
                    Rubrics
                  </span>
                </Link>
                {user?.isAuthenticated && (
                  <Link href="/history" data-testid="link-history">
                    <span className="text-muted-foreground hover:text-primary transition-colors cursor-pointer">
                      History
                    </span>
                  </Link>
                )}
                <Link href="/pricing" data-testid="link-pricing">
                  <span className="text-muted-foreground hover:text-primary transition-colors cursor-pointer">
                    Pricing
                  </span>
                </Link>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex items-center space-x-2 bg-muted px-3 py-1 rounded-full">
                <i className="fas fa-coins text-accent text-sm"></i>
                <span className="text-sm font-medium" data-testid="text-credits-nav">
                  {user?.credits || 0} Credits
                </span>
                {user?.isPro && (
                  <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full ml-2">
                    PRO
                  </span>
                )}
              </div>
              
              {user?.isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      size="sm" 
                      className="w-8 h-8 rounded-full p-0"
                      data-testid="button-user-menu"
                    >
                      <i className="fas fa-user text-sm"></i>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem disabled>
                      <div className="flex flex-col">
                        <span className="font-medium">{user.username}</span>
                        <span className="text-sm text-muted-foreground">
                          {user.isPro ? "Pro Account" : "Free Account"}
                        </span>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleLogout} data-testid="button-logout">
                      <i className="fas fa-sign-out-alt mr-2"></i>
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-muted-foreground hidden sm:block">Guest Mode</span>
                  <Button 
                    size="sm" 
                    onClick={() => setShowAuthModal(true)}
                    data-testid="button-login"
                  >
                    Login
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </>
  );
}
