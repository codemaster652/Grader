import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface FileUploadProps {
  onEssayUploaded: (essay: any) => void;
}

export default function FileUpload({ onEssayUploaded }: FileUploadProps) {
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await apiRequest("POST", "/api/essays/upload", formData);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Upload Successful",
        description: "Your essay has been uploaded and is ready for grading.",
      });
      onEssayUploaded(data.essay);
      queryClient.invalidateQueries({ queryKey: ["/api/essays"] });
    },
    onError: (error: any) => {
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload essay. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['.pdf', '.docx', '.txt'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowedTypes.includes(fileExtension)) {
      toast({
        title: "Invalid File Type",
        description: "Please upload a PDF, DOCX, or TXT file.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "File size must be less than 10MB.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append('essay', file);

    uploadMutation.mutate(formData);
  }, [toast, uploadMutation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    multiple: false,
  });

  return (
    <Card data-testid="card-file-upload">
      <CardContent className="p-6">
        <h2 className="text-xl font-semibold text-foreground mb-4">Upload Essay</h2>
        
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200 ${
            isDragActive
              ? "border-primary bg-muted"
              : "border-border hover:border-primary hover:bg-muted"
          }`}
          data-testid="zone-file-drop"
        >
          <input {...getInputProps()} data-testid="input-file" />
          
          <div className="w-16 h-16 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
            <i className="fas fa-cloud-upload-alt text-2xl text-muted-foreground"></i>
          </div>
          
          <h3 className="text-lg font-medium text-foreground mb-2">
            {isDragActive ? "Drop your essay here" : "Drop your essay here"}
          </h3>
          
          <p className="text-muted-foreground mb-4">or click to browse files</p>
          
          <p className="text-sm text-muted-foreground">
            Supports PDF, DOCX, TXT • Max 10MB
          </p>
          
          {uploadMutation.isPending && (
            <div className="mt-4">
              <Progress value={uploadProgress} className="w-full" />
              <p className="text-sm text-muted-foreground mt-2">Uploading...</p>
            </div>
          )}
        </div>

        {uploadMutation.isPending && (
          <div className="mt-4 flex justify-center">
            <Button disabled data-testid="button-uploading">
              <i className="fas fa-spinner fa-spin mr-2"></i>
              Processing...
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
