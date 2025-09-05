import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_SECRET_KEY || "default_key"
});

export interface GradingCriteria {
  name: string;
  weight: number;
  description?: string;
}

export interface GradingRequest {
  content: string;
  rubric: {
    name: string;
    criteria: GradingCriteria[];
    gradingScale: "letter" | "percentage" | "points";
  };
  strictnessLevel: "lenient" | "moderate" | "strict";
}

export interface GradingResult {
  overallGrade: string;
  overallScore: number;
  criteriaScores: Record<string, number>;
  strengths: string;
  improvements: string;
  detailedFeedback: string;
}

export async function gradeEssay(request: GradingRequest): Promise<GradingResult> {
  const { content, rubric, strictnessLevel } = request;
  
  const strictnessPrompts = {
    lenient: "Be generous with grading, focusing on positive aspects and potential.",
    moderate: "Grade fairly with balanced feedback, noting both strengths and areas for improvement.",
    strict: "Grade rigorously with high standards, providing detailed critique and specific improvement suggestions."
  };

  const scaleInstructions = {
    letter: "Use letter grades (A+, A, A-, B+, B, B-, C+, C, C-, D+, D, D-, F). Overall score should be the GPA equivalent (4.0 scale).",
    percentage: "Use percentage scores (0-100%). Overall grade should be the percentage.",
    points: "Use point scores based on a 10-point scale. Overall grade should be the point value (e.g., '8.5/10')."
  };

  const criteriaText = rubric.criteria.map(c => 
    `- ${c.name} (Weight: ${c.weight}%)${c.description ? ': ' + c.description : ''}`
  ).join('\n');

  const prompt = `You are an expert essay grader. Grade the following essay using the specified rubric and strictness level.

STRICTNESS LEVEL: ${strictnessLevel}
${strictnessPrompts[strictnessLevel]}

RUBRIC: ${rubric.name}
GRADING SCALE: ${rubric.gradingScale}
${scaleInstructions[rubric.gradingScale]}

CRITERIA:
${criteriaText}

ESSAY CONTENT:
${content}

Please provide a comprehensive grade analysis. Respond with JSON in this exact format:
{
  "overallGrade": "letter grade or score based on scale",
  "overallScore": numeric_score_for_calculations,
  "criteriaScores": {
    "criterion_name_1": numeric_score,
    "criterion_name_2": numeric_score
  },
  "strengths": "List of specific strengths found in the essay",
  "improvements": "List of specific areas that need improvement",
  "detailedFeedback": "Comprehensive paragraph with detailed analysis and suggestions"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are an expert essay grader with years of experience in academic assessment. Provide thorough, constructive feedback that helps students improve their writing."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3, // Lower temperature for more consistent grading
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    // Validate the response structure
    if (!result.overallGrade || !result.criteriaScores || !result.strengths || !result.improvements) {
      throw new Error("Invalid response format from OpenAI");
    }

    return {
      overallGrade: result.overallGrade,
      overallScore: Number(result.overallScore) || 0,
      criteriaScores: result.criteriaScores,
      strengths: result.strengths,
      improvements: result.improvements,
      detailedFeedback: result.detailedFeedback || ""
    };

  } catch (error) {
    console.error("Error grading essay:", error);
    throw new Error("Failed to grade essay: " + (error as Error).message);
  }
}
