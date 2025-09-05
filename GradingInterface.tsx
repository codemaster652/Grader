import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface GradingInterfaceProps {
  essay: any;
  onGradingComplete: (results: any) => void;
}

export default function GradingInterface({ essay, onGradingComplete }: GradingInterfaceProps) {
  const [strictnessLevel, setStrictnessLevel] = useState("moderate");
  const [selectedRubric, setSelectedRubric] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch rubrics
  const { data: rubrics } = useQuery({
    queryKey: ["/api/rubrics"],
  });

  // Fetch user profile for credits
  const { data: user } = useQuery({
    queryKey: ["/api/user/profile"],
  });

  const gradingMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/essays/${essay.id}/grade`, {
        strictnessLevel,
        rubricId: selectedRubric || null,
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Grading Complete",
        description: "Your essay has been graded successfully!",
      });
      onGradingComplete(data);
      queryClient.invalidateQueries({ queryKey: ["/api/user/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
    },
    onError: (error: any) => {
      toast({
        title: "Grading Failed",
        description: error.message || "Failed to grade essay. Please try again.",
        variant: "destructive",
      });
    },
  });

  const allRubrics = [
    ...(rubrics?.defaultRubrics || []),
    ...(rubrics?.userRubrics || []),
  ];

  const hasCredits = user?.isPro || (user?.credits && user.credits > 0);

  return (
    <Card data-testid="card-grading-interface">
      <CardContent className="p-6">
        <h2 className="text-xl font-semibold text-foreground mb-4">Grading Settings</h2>
        
        {/* Essay Info */}
        <div className="mb-6 p-4 bg-muted rounded-lg">
          <h3 className="font-medium text-foreground mb-2">Selected Essay</h3>
          <p className="text-sm text-muted-foreground">
            <i className="fas fa-file-alt mr-2"></i>
            {essay.fileName}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {essay.fileType.toUpperCase()} • {new Date(essay.createdAt).toLocaleDateString()}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Grading Strictness
            </label>
            <Select value={strictnessLevel} onValueChange={setStrictnessLevel}>
              <SelectTrigger data-testid="select-strictness">
                <SelectValue placeholder="Select strictness level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lenient">Lenient</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="strict">Strict</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Rubric
            </label>
            <Select value={selectedRubric} onValueChange={setSelectedRubric}>
              <SelectTrigger data-testid="select-rubric">
                <SelectValue placeholder="Select rubric" />
              </SelectTrigger>
              <SelectContent>
                {allRubrics.map((rubric: any) => (
                  <SelectItem key={rubric.id} value={rubric.id}>
                    {rubric.name} {rubric.isDefault && "(Default)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {!hasCredits && (
          <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <div className="flex items-center space-x-2 text-destructive">
              <i className="fas fa-exclamation-triangle"></i>
              <span className="font-medium">Insufficient Credits</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              You need at least 1 credit to grade an essay. Purchase more credits or upgrade to Pro.
            </p>
          </div>
        )}

        <Button 
          className="w-full"
          onClick={() => gradingMutation.mutate()}
          disabled={gradingMutation.isPending || !hasCredits}
          data-testid="button-start-grading"
        >
          {gradingMutation.isPending ? (
            <>
              <i className="fas fa-spinner fa-spin mr-2"></i>
              Grading...
            </>
          ) : (
            <>
              Start Grading ({user?.isPro ? "Pro" : "1 Credit"})
            </>
          )}
        </Button>

        {gradingMutation.isPending && (
          <div className="mt-4 text-center">
            <p className="text-sm text-muted-foreground">
              AI is analyzing your essay... This usually takes 30-60 seconds.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
