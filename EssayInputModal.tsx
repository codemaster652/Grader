import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface EssayInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEssayCreated: (essay: any) => void;
}

export default function EssayInputModal({ isOpen, onClose, onEssayCreated }: EssayInputModalProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createEssayMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/essays/text", {
        title: title.trim() || "Untitled Essay",
        content: content.trim(),
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Essay Created",
        description: "Your essay is ready for grading!",
      });
      onEssayCreated(data.essay);
      queryClient.invalidateQueries({ queryKey: ["/api/essays"] });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create essay. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setTitle("");
    setContent("");
    onClose();
  };

  const handleSubmit = () => {
    if (!content.trim()) {
      toast({
        title: "Missing Content",
        description: "Please enter your essay content.",
        variant: "destructive",
      });
      return;
    }

    if (content.trim().length < 50) {
      toast({
        title: "Content Too Short",
        description: "Essay must be at least 50 characters long.",
        variant: "destructive",
      });
      return;
    }

    createEssayMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="modal-essay-input">
        <DialogHeader>
          <DialogTitle>Write Your Essay</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="essay-title">Essay Title (Optional)</Label>
            <Input
              id="essay-title"
              placeholder="Enter a title for your essay..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              data-testid="input-essay-title"
            />
          </div>
          
          <div>
            <Label htmlFor="essay-content">Essay Content</Label>
            <Textarea
              id="essay-content"
              placeholder="Type or paste your essay here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={15}
              className="resize-none"
              data-testid="textarea-essay-content"
            />
            <p className="text-sm text-muted-foreground mt-1">
              Minimum 50 characters • Current: {content.length}
            </p>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <Button 
            variant="outline" 
            onClick={handleClose}
            data-testid="button-cancel-essay"
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={createEssayMutation.isPending || !content.trim()}
            data-testid="button-create-essay"
          >
            {createEssayMutation.isPending ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Creating...
              </>
            ) : (
              <>
                <i className="fas fa-check mr-2"></i>
                Create Essay
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}