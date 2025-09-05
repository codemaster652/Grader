import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface Criterion {
  name: string;
  weight: number;
  description: string;
}

export default function RubricManager() {
  const [isCreating, setIsCreating] = useState(false);
  const [rubricName, setRubricName] = useState("");
  const [rubricDescription, setRubricDescription] = useState("");
  const [gradingScale, setGradingScale] = useState("letter");
  const [criteria, setCriteria] = useState<Criterion[]>([
    { name: "Content Quality", weight: 30, description: "Relevance and depth of content" },
    { name: "Organization", weight: 25, description: "Structure and flow of ideas" },
    { name: "Grammar & Style", weight: 25, description: "Language mechanics and writing style" },
    { name: "Citations", weight: 20, description: "Proper use of sources and citations" },
  ]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch rubrics
  const { data: rubrics } = useQuery({
    queryKey: ["/api/rubrics"],
  });

  const createRubricMutation = useMutation({
    mutationFn: async (rubricData: any) => {
      const response = await apiRequest("POST", "/api/rubrics", rubricData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Rubric Created",
        description: "Your custom rubric has been created successfully.",
      });
      setIsCreating(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["/api/rubrics"] });
    },
    onError: (error: any) => {
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create rubric. Please try again.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setRubricName("");
    setRubricDescription("");
    setGradingScale("letter");
    setCriteria([
      { name: "Content Quality", weight: 30, description: "Relevance and depth of content" },
      { name: "Organization", weight: 25, description: "Structure and flow of ideas" },
      { name: "Grammar & Style", weight: 25, description: "Language mechanics and writing style" },
      { name: "Citations", weight: 20, description: "Proper use of sources and citations" },
    ]);
  };

  const addCriterion = () => {
    setCriteria([...criteria, { name: "", weight: 10, description: "" }]);
  };

  const removeCriterion = (index: number) => {
    setCriteria(criteria.filter((_, i) => i !== index));
  };

  const updateCriterion = (index: number, field: keyof Criterion, value: string | number) => {
    const updated = [...criteria];
    updated[index] = { ...updated[index], [field]: value };
    setCriteria(updated);
  };

  const handleCreateRubric = () => {
    // Validate form
    if (!rubricName.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a rubric name.",
        variant: "destructive",
      });
      return;
    }

    const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);
    if (Math.abs(totalWeight - 100) > 1) {
      toast({
        title: "Validation Error",
        description: "Criterion weights must add up to 100%.",
        variant: "destructive",
      });
      return;
    }

    const rubricData = {
      name: rubricName,
      description: rubricDescription,
      gradingScale,
      criteria: criteria.filter(c => c.name.trim() !== ""),
    };

    createRubricMutation.mutate(rubricData);
  };

  const allRubrics = [
    ...(rubrics?.defaultRubrics || []),
    ...(rubrics?.userRubrics || []),
  ];

  return (
    <Card data-testid="card-rubric-manager">
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Rubric Library</h3>
        
        <div className="space-y-3 mb-4">
          {allRubrics.slice(0, 3).map((rubric: any, index: number) => (
            <div 
              key={rubric.id}
              className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                rubric.isDefault 
                  ? "bg-muted" 
                  : "hover:bg-muted"
              }`}
              data-testid={`row-rubric-${index}`}
            >
              <div>
                <p className="text-sm font-medium text-foreground">
                  {rubric.name}
                  {rubric.isDefault && (
                    <span className="ml-2 text-xs bg-primary/20 text-primary px-2 py-1 rounded">
                      Default
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {rubric.gradingScale === "letter" ? "Letter grades" :
                   rubric.gradingScale === "percentage" ? "Percentage" : "Points"}
                  {rubric.criteria && ` • ${rubric.criteria.length} criteria`}
                </p>
              </div>
              {rubric.isDefault ? (
                <i className="fas fa-star text-accent"></i>
              ) : (
                <i className="fas fa-edit text-muted-foreground"></i>
              )}
            </div>
          ))}
        </div>

        <Dialog open={isCreating} onOpenChange={setIsCreating}>
          <DialogTrigger asChild>
            <Button 
              variant="secondary" 
              className="w-full"
              data-testid="button-create-rubric"
            >
              <i className="fas fa-plus mr-2"></i>
              Create New Rubric
            </Button>
          </DialogTrigger>
          
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Custom Rubric</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="rubric-name">Rubric Name</Label>
                <Input
                  id="rubric-name"
                  value={rubricName}
                  onChange={(e) => setRubricName(e.target.value)}
                  placeholder="Enter rubric name"
                  data-testid="input-rubric-name"
                />
              </div>
              
              <div>
                <Label htmlFor="rubric-description">Description (Optional)</Label>
                <Textarea
                  id="rubric-description"
                  value={rubricDescription}
                  onChange={(e) => setRubricDescription(e.target.value)}
                  placeholder="Describe the purpose of this rubric"
                  data-testid="input-rubric-description"
                />
              </div>
              
              <div>
                <Label htmlFor="grading-scale">Grading Scale</Label>
                <Select value={gradingScale} onValueChange={setGradingScale}>
                  <SelectTrigger data-testid="select-grading-scale">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="letter">Letter Grades (A-F)</SelectItem>
                    <SelectItem value="percentage">Percentage (0-100)</SelectItem>
                    <SelectItem value="points">Points (1-10)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Criteria</Label>
                <div className="space-y-3 mt-2">
                  {criteria.map((criterion, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <Input
                        value={criterion.name}
                        onChange={(e) => updateCriterion(index, 'name', e.target.value)}
                        placeholder="Criterion name"
                        className="flex-1"
                        data-testid={`input-criterion-name-${index}`}
                      />
                      <Input
                        type="number"
                        value={criterion.weight}
                        onChange={(e) => updateCriterion(index, 'weight', parseInt(e.target.value) || 0)}
                        placeholder="Weight %"
                        className="w-20"
                        min="0"
                        max="100"
                        data-testid={`input-criterion-weight-${index}`}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeCriterion(index)}
                        className="text-destructive"
                        data-testid={`button-remove-criterion-${index}`}
                      >
                        <i className="fas fa-trash"></i>
                      </Button>
                    </div>
                  ))}
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={addCriterion}
                  className="mt-3 text-primary"
                  data-testid="button-add-criterion"
                >
                  <i className="fas fa-plus mr-1"></i>
                  Add Criterion
                </Button>
                
                <div className="mt-2 text-sm text-muted-foreground">
                  Total weight: {criteria.reduce((sum, c) => sum + c.weight, 0)}% 
                  {Math.abs(criteria.reduce((sum, c) => sum + c.weight, 0) - 100) > 1 && (
                    <span className="text-destructive ml-2">
                      (Must equal 100%)
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <Button 
                variant="secondary" 
                className="flex-1"
                onClick={() => setIsCreating(false)}
                data-testid="button-cancel-rubric"
              >
                Cancel
              </Button>
              <Button 
                className="flex-1"
                onClick={handleCreateRubric}
                disabled={createRubricMutation.isPending}
                data-testid="button-save-rubric"
              >
                {createRubricMutation.isPending ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Creating...
                  </>
                ) : (
                  "Create Rubric"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
