import { users, essays, rubrics, grades, type User, type InsertUser, type Essay, type InsertEssay, type Rubric, type InsertRubric, type Grade, type InsertGrade } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByToken(token: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserCredits(id: string, credits: number): Promise<User>;
  updateUserToken(id: string, token: string | null): Promise<User>;
  updateUserStripeInfo(id: string, customerId: string, subscriptionId?: string): Promise<User>;
  
  // Essay methods
  createEssay(essay: InsertEssay): Promise<Essay>;
  getEssay(id: string): Promise<Essay | undefined>;
  getUserEssays(userId: string, limit?: number): Promise<Essay[]>;
  
  // Rubric methods
  createRubric(rubric: InsertRubric): Promise<Rubric>;
  getRubric(id: string): Promise<Rubric | undefined>;
  getUserRubrics(userId: string): Promise<Rubric[]>;
  getDefaultRubrics(): Promise<Rubric[]>;
  
  // Grade methods
  createGrade(grade: InsertGrade): Promise<Grade>;
  getGradeByEssayId(essayId: string): Promise<Grade | undefined>;
  getUserGrades(userId: string): Promise<Grade[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.authToken, token));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUserCredits(id: string, credits: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ credits })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserToken(id: string, token: string | null): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ authToken: token })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserStripeInfo(id: string, customerId: string, subscriptionId?: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        isPro: !!subscriptionId 
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async createEssay(essay: InsertEssay): Promise<Essay> {
    const [newEssay] = await db
      .insert(essays)
      .values(essay)
      .returning();
    return newEssay;
  }

  async getEssay(id: string): Promise<Essay | undefined> {
    const [essay] = await db.select().from(essays).where(eq(essays.id, id));
    return essay || undefined;
  }

  async getUserEssays(userId: string, limit: number = 10): Promise<Essay[]> {
    return await db
      .select()
      .from(essays)
      .where(eq(essays.userId, userId))
      .orderBy(desc(essays.createdAt))
      .limit(limit);
  }

  async createRubric(rubric: InsertRubric): Promise<Rubric> {
    const [newRubric] = await db
      .insert(rubrics)
      .values(rubric)
      .returning();
    return newRubric;
  }

  async getRubric(id: string): Promise<Rubric | undefined> {
    const [rubric] = await db.select().from(rubrics).where(eq(rubrics.id, id));
    return rubric || undefined;
  }

  async getUserRubrics(userId: string): Promise<Rubric[]> {
    return await db
      .select()
      .from(rubrics)
      .where(eq(rubrics.userId, userId))
      .orderBy(desc(rubrics.createdAt));
  }

  async getDefaultRubrics(): Promise<Rubric[]> {
    return await db
      .select()
      .from(rubrics)
      .where(eq(rubrics.isDefault, true));
  }

  async createGrade(grade: InsertGrade): Promise<Grade> {
    const [newGrade] = await db
      .insert(grades)
      .values(grade)
      .returning();
    return newGrade;
  }

  async getGradeByEssayId(essayId: string): Promise<Grade | undefined> {
    const [grade] = await db.select().from(grades).where(eq(grades.essayId, essayId));
    return grade || undefined;
  }

  async getUserGrades(userId: string): Promise<Grade[]> {
    return await db
      .select({
        id: grades.id,
        essayId: grades.essayId,
        overallGrade: grades.overallGrade,
        overallScore: grades.overallScore,
        criteriaScores: grades.criteriaScores,
        strengths: grades.strengths,
        improvements: grades.improvements,
        detailedFeedback: grades.detailedFeedback,
        gradingTime: grades.gradingTime,
        createdAt: grades.createdAt,
      })
      .from(grades)
      .innerJoin(essays, eq(grades.essayId, essays.id))
      .where(eq(essays.userId, userId))
      .orderBy(desc(grades.createdAt));
  }
}

export const storage = new DatabaseStorage();
