import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Navigation from "@/components/Navigation";
import FileUpload from "@/components/FileUpload";
import GradingInterface from "@/components/GradingInterface";
import GradingResults from "@/components/GradingResults";
import RubricManager from "@/components/RubricManager";
import EssayInputModal from "@/components/EssayInputModal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export default function Dashboard() {
  const [selectedEssay, setSelectedEssay] = useState<any>(null);
  const [gradingResults, setGradingResults] = useState<any>(null);
  const [showResults, setShowResults] = useState(false);
  const [showEssayModal, setShowEssayModal] = useState(false);

  // Fetch user profile
  const { data: user } = useQuery({
    queryKey: ["/api/user/profile"],
  });

  // Fetch analytics
  const { data: analytics } = useQuery({
    queryKey: ["/api/analytics"],
  });

  // Fetch recent essays
  const { data: essays } = useQuery({
    queryKey: ["/api/essays"],
  });

  const handleEssayUploaded = (essay: any) => {
    setSelectedEssay(essay);
    setShowResults(false);
    setGradingResults(null);
  };

  const handleEssayCreated = (essay: any) => {
    setSelectedEssay(essay);
    setShowResults(false);
    setGradingResults(null);
    setShowEssayModal(false);
  };

  const handleGradingComplete = (results: any) => {
    setGradingResults(results);
    setShowResults(true);
  };

  const handleGradeNewEssay = () => {
    setSelectedEssay(null);
    setShowResults(false);
    setGradingResults(null);
    setShowEssayModal(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation user={user} />
      
      <div className="pt-16 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          
          {/* Welcome Section */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold text-foreground mb-2">
                  Welcome back, {user?.username || "User"}!
                </h1>
                <p className="text-muted-foreground">
                  Grade essays with AI-powered precision and detailed feedback.
                </p>
              </div>
              <div className="mt-4 lg:mt-0">
                <Button 
                  className="flex items-center space-x-2"
                  data-testid="button-grade-new-essay"
                  onClick={handleGradeNewEssay}
                >
                  <i className="fas fa-plus"></i>
                  <span>Grade New Essay</span>
                </Button>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card data-testid="card-total-essays">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                      <i className="fas fa-file-alt text-accent"></i>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-total-essays">
                        {analytics?.totalEssays || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">Essays Graded</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-avg-time">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <i className="fas fa-clock text-primary"></i>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-avg-time">
                        {analytics?.avgGradingTime || 0}s
                      </p>
                      <p className="text-sm text-muted-foreground">Avg. Grading Time</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-credits">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-destructive/10 rounded-lg flex items-center justify-center">
                      <i className="fas fa-coins text-destructive"></i>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-credits">
                        {user?.credits || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">Credits Remaining</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Main Grading Interface */}
            <div className="lg:col-span-2 space-y-6">
              
              {!selectedEssay && (
                <FileUpload onEssayUploaded={handleEssayUploaded} />
              )}

              {selectedEssay && !showResults && (
                <GradingInterface 
                  essay={selectedEssay} 
                  onGradingComplete={handleGradingComplete}
                />
              )}

              {showResults && gradingResults && (
                <GradingResults 
                  results={gradingResults} 
                  essay={selectedEssay}
                />
              )}

            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              
              {/* Recent Essays */}
              <Card data-testid="card-recent-essays">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">Recent Essays</h3>
                  <div className="space-y-3">
                    {essays?.slice(0, 3).map((essay: any, index: number) => (
                      <div 
                        key={essay.id}
                        className="flex items-center space-x-3 p-3 hover:bg-muted rounded-lg transition-colors cursor-pointer"
                        data-testid={`row-essay-${index}`}
                        onClick={() => {
                          setSelectedEssay(essay);
                          setShowResults(false);
                        }}
                      >
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                          <i className="fas fa-file-alt text-primary text-sm"></i>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {essay.fileName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(essay.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <i className="fas fa-chevron-right text-muted-foreground text-xs"></i>
                      </div>
                    ))}
                  </div>
                  {essays?.length > 3 && (
                    <Button 
                      variant="ghost" 
                      className="w-full mt-4 text-primary"
                      data-testid="button-view-all-essays"
                    >
                      View All Essays →
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Rubric Manager */}
              <RubricManager />

              {/* Pricing Card */}
              <Card className="bg-gradient-to-br from-primary to-accent text-white" data-testid="card-pricing">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-2">Need More Credits?</h3>
                  <p className="text-sm text-white/80 mb-4">Upgrade to Pro for unlimited grading</p>
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-sm">
                      <i className="fas fa-check mr-2"></i>
                      Unlimited essays
                    </div>
                    <div className="flex items-center text-sm">
                      <i className="fas fa-check mr-2"></i>
                      Custom rubrics
                    </div>
                    <div className="flex items-center text-sm">
                      <i className="fas fa-check mr-2"></i>
                      Priority support
                    </div>
                  </div>
                  <Button 
                    className="w-full bg-white text-primary hover:bg-white/90"
                    data-testid="button-upgrade"
                  >
                    Upgrade Now - $9.99/month
                  </Button>
                </CardContent>
              </Card>

            </div>

          </div>

          {/* Analytics Section */}
          {analytics && (
            <Card className="mt-8" data-testid="card-analytics">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-foreground">Grading Analytics</h2>
                  <select className="px-3 py-1 border border-input rounded-lg bg-background text-foreground text-sm">
                    <option>Last 7 days</option>
                    <option>Last 30 days</option>
                    <option>Last 3 months</option>
                  </select>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                      Grade Distribution
                    </h3>
                    <div className="space-y-2">
                      {Object.entries(analytics.gradeDistribution || {}).map(([grade, count]) => {
                        const percentage = Math.round((count / analytics.totalEssays) * 100);
                        return (
                          <div key={grade} className="flex items-center justify-between">
                            <span className="text-sm text-foreground">{grade}</span>
                            <div className="flex-1 mx-3">
                              <Progress value={percentage} className="h-2" />
                            </div>
                            <span className="text-sm text-muted-foreground">{percentage}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                      Usage Summary
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-foreground">Credits Used</span>
                        <span className="text-sm font-medium text-foreground">
                          {(user?.credits || 0) > 1 ? `${50 - (user?.credits || 0)} / 50` : "1 / 1"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-foreground">Total Essays</span>
                        <span className="text-sm font-medium text-foreground">
                          {analytics.totalEssays}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-foreground">Avg. Grade Time</span>
                        <span className="text-sm font-medium text-foreground">
                          {analytics.avgGradingTime}s
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                      Recent Activity
                    </h3>
                    <div className="space-y-3">
                      {analytics.recentGrades?.slice(0, 3).map((grade: any, index: number) => (
                        <div key={grade.id} className="text-sm">
                          <span className="font-medium text-foreground">{grade.overallGrade}</span>
                          <span className="text-muted-foreground ml-2">
                            {new Date(grade.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

        </div>
      </div>
      
      {/* Essay Input Modal */}
      <EssayInputModal
        isOpen={showEssayModal}
        onClose={() => setShowEssayModal(false)}
        onEssayCreated={handleEssayCreated}
      />
    </div>
  );
}
