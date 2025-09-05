import { db } from "./db";
import { rubrics } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function seedDefaultRubrics() {
  console.log("Seeding default rubrics...");

  const defaultRubrics = [
    {
      name: "Standard Essay Rubric",
      description: "A comprehensive rubric for evaluating academic essays",
      gradingScale: "letter" as const,
      isDefault: true,
      criteria: [
        {
          name: "Content Quality",
          weight: 30,
          description: "Relevance, depth, and accuracy of content"
        },
        {
          name: "Organization",
          weight: 25,
          description: "Structure, flow, and logical progression of ideas"
        },
        {
          name: "Grammar & Style",
          weight: 25,
          description: "Language mechanics, syntax, and writing style"
        },
        {
          name: "Citations & Sources",
          weight: 20,
          description: "Proper use and formatting of sources and citations"
        }
      ]
    },
    {
      name: "Research Paper Rubric",
      description: "Specialized rubric for academic research papers",
      gradingScale: "percentage" as const,
      isDefault: true,
      criteria: [
        {
          name: "Research Quality",
          weight: 35,
          description: "Quality and relevance of research sources"
        },
        {
          name: "Argument Development",
          weight: 25,
          description: "Clarity and strength of thesis and arguments"
        },
        {
          name: "Methodology",
          weight: 20,
          description: "Appropriate research methods and analysis"
        },
        {
          name: "Citations & Bibliography",
          weight: 20,
          description: "Proper academic citation format and completeness"
        }
      ]
    },
    {
      name: "Creative Writing Rubric",
      description: "Rubric for evaluating creative writing pieces",
      gradingScale: "points" as const,
      isDefault: true,
      criteria: [
        {
          name: "Creativity & Originality",
          weight: 35,
          description: "Uniqueness and innovative thinking"
        },
        {
          name: "Character Development",
          weight: 25,
          description: "Depth and believability of characters"
        },
        {
          name: "Plot & Structure",
          weight: 25,
          description: "Story structure and narrative flow"
        },
        {
          name: "Language & Style",
          weight: 15,
          description: "Writing style and language use"
        }
      ]
    }
  ];

  try {
    for (const rubric of defaultRubrics) {
      // Check if rubric already exists
      const existing = await db
        .select()
        .from(rubrics)
        .where(eq(rubrics.name, rubric.name))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(rubrics).values(rubric);
        console.log(`Created default rubric: ${rubric.name}`);
      }
    }
    
    console.log("Default rubrics seeded successfully!");
  } catch (error) {
    console.error("Error seeding default rubrics:", error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDefaultRubrics()
    .then(() => {
      console.log("Seeding completed successfully!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seeding failed:", error);
      process.exit(1);
    });
}
