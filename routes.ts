import type { Express } from "express";
import { createServer, type Server } from "http";
import Stripe from "stripe";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { gradeEssay } from "./services/openai";
import { processFile, validateFileType, validateFileSize } from "./services/fileProcessor";
import { insertEssaySchema, insertRubricSchema, insertGradeSchema } from "@shared/schema";

// Initialize Stripe only if secret key is available
let stripe: Stripe | null = null;
if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2025-08-27.basil",
  });
}

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (validateFileType(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOCX, and TXT files are allowed.'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Auth middleware with optional authentication
  const requireAuth = async (req: any, res: any, next: any) => {
    const authToken = req.headers.authorization?.replace('Bearer ', '');
    
    try {
      if (authToken && authToken !== 'demo') {
        // Try to authenticate with real token
        const user = await storage.getUserByToken(authToken);
        if (user) {
          req.userId = user.id;
          req.isAuthenticated = true;
          next();
          return;
        }
      }
      
      // Fall back to demo user for unauthenticated users
      const demoUserEmail = "demo@gradecoach.com";
      let demoUser = await storage.getUserByEmail(demoUserEmail);
      if (!demoUser) {
        demoUser = await storage.createUser({
          username: "demo_user",
          email: demoUserEmail, 
          password: "demo123"
        });
      }
      
      req.userId = demoUser.id;
      req.isAuthenticated = false;
      next();
    } catch (error: any) {
      // If user already exists (duplicate key error), try to fetch existing user
      if (error.code === '23505') {
        const existingUser = await storage.getUserByEmail(demoUserEmail);
        if (existingUser) {
          req.userId = existingUser.id;
          req.isAuthenticated = false;
          next();
        } else {
          res.status(500).json({ message: "Authentication error" });
        }
      } else {
        res.status(500).json({ message: "Authentication error: " + error.message });
      }
    }
  };

  // Get user profile
  app.get("/api/user/profile", requireAuth, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const { password, ...userProfile } = user;
      res.json({ ...userProfile, isAuthenticated: req.isAuthenticated });
    } catch (error: any) {
      res.status(500).json({ message: "Error fetching user profile: " + error.message });
    }
  });

  // Authentication routes
  app.post("/api/auth/signup", async (req: any, res) => {
    try {
      const { username, email, password } = req.body;
      
      if (!username || !email || !password) {
        return res.status(400).json({ message: "All fields are required" });
      }

      if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ message: "User already exists" });
      }

      const user = await storage.createUser({ username, email, password });
      const token = `token_${user.id}_${Date.now()}`;
      await storage.updateUserToken(user.id, token);

      const { password: _, ...userProfile } = user;
      res.json({ user: userProfile, token });
    } catch (error: any) {
      res.status(500).json({ message: "Error creating account: " + error.message });
    }
  });

  app.post("/api/auth/login", async (req: any, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = `token_${user.id}_${Date.now()}`;
      await storage.updateUserToken(user.id, token);

      const { password: _, ...userProfile } = user;
      res.json({ user: userProfile, token });
    } catch (error: any) {
      res.status(500).json({ message: "Error logging in: " + error.message });
    }
  });

  app.post("/api/auth/logout", requireAuth, async (req: any, res) => {
    try {
      await storage.updateUserToken(req.userId, null);
      res.json({ message: "Logged out successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Error logging out: " + error.message });
    }
  });

  // Create essay from text input
  app.post("/api/essays/text", requireAuth, async (req: any, res) => {
    try {
      const { title, content } = req.body;
      
      if (!content || content.trim().length === 0) {
        return res.status(400).json({ message: "Essay content is required" });
      }

      if (content.trim().length < 50) {
        return res.status(400).json({ message: "Essay must be at least 50 characters long" });
      }

      const essayData = {
        title: title?.trim() || "Untitled Essay",
        content: content.trim(),
        fileName: `${title?.trim() || "Untitled Essay"}.txt`,
        fileType: "txt",
        userId: req.userId,
        rubricId: null,
        strictnessLevel: "moderate",
      };

      const validatedData = insertEssaySchema.parse(essayData);
      const essay = await storage.createEssay(validatedData);

      res.json({ essay, message: "Essay created successfully" });
    } catch (error: any) {
      res.status(500).json({ message: "Error creating essay: " + error.message });
    }
  });

  // Upload and process essay
  app.post("/api/essays/upload", requireAuth, upload.single('essay'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      if (!validateFileSize(req.file.size)) {
        return res.status(400).json({ message: "File size exceeds 10MB limit" });
      }

      const processedFile = await processFile(req.file.path, req.file.originalname);
      
      const essayData = {
        title: processedFile.title,
        content: processedFile.content,
        fileName: req.file.originalname,
        fileType: processedFile.fileType,
        userId: req.userId,
        rubricId: req.body.rubricId || null,
        strictnessLevel: req.body.strictnessLevel || "moderate",
      };

      const validatedData = insertEssaySchema.parse(essayData);
      const essay = await storage.createEssay(validatedData);

      // Clean up uploaded file
      await fs.promises.unlink(req.file.path);

      res.json({ essay, message: "Essay uploaded successfully" });
    } catch (error: any) {
      // Clean up uploaded file on error
      if (req.file?.path) {
        try {
          await fs.promises.unlink(req.file.path);
        } catch {}
      }
      
      res.status(500).json({ message: "Error uploading essay: " + error.message });
    }
  });

  // Grade essay
  app.post("/api/essays/:essayId/grade", requireAuth, async (req: any, res) => {
    try {
      const { essayId } = req.params;
      const essay = await storage.getEssay(essayId);
      
      if (!essay) {
        return res.status(404).json({ message: "Essay not found" });
      }

      if (essay.userId !== req.userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      // Check if user has credits
      const user = await storage.getUser(req.userId);
      if (!user || (!user.isPro && user.credits < 1)) {
        return res.status(402).json({ message: "Insufficient credits" });
      }

      // Get rubric
      let rubric;
      if (essay.rubricId) {
        rubric = await storage.getRubric(essay.rubricId);
      } else {
        // Use default rubric
        const defaultRubrics = await storage.getDefaultRubrics();
        rubric = defaultRubrics[0]; // Use first default rubric
      }

      if (!rubric) {
        return res.status(400).json({ message: "No rubric available for grading" });
      }

      const startTime = Date.now();
      
      // Grade the essay using OpenAI
      const gradingResult = await gradeEssay({
        content: essay.content,
        rubric: {
          name: rubric.name,
          criteria: rubric.criteria as any,
          gradingScale: rubric.gradingScale as any,
        },
        strictnessLevel: essay.strictnessLevel as any,
      });

      const gradingTime = Math.round((Date.now() - startTime) / 1000);

      // Save grade
      const gradeData = {
        essayId: essay.id,
        overallGrade: gradingResult.overallGrade,
        overallScore: gradingResult.overallScore.toString(),
        criteriaScores: gradingResult.criteriaScores,
        strengths: gradingResult.strengths,
        improvements: gradingResult.improvements,
        detailedFeedback: gradingResult.detailedFeedback,
        gradingTime,
      };

      const validatedGrade = insertGradeSchema.parse(gradeData);
      const grade = await storage.createGrade(validatedGrade);

      // Deduct credit if not pro user
      if (!user.isPro) {
        await storage.updateUserCredits(req.userId, user.credits - 1);
      }

      res.json({ grade, gradingTime });
    } catch (error: any) {
      res.status(500).json({ message: "Error grading essay: " + error.message });
    }
  });

  // Get user essays
  app.get("/api/essays", requireAuth, async (req: any, res) => {
    try {
      const essays = await storage.getUserEssays(req.userId);
      res.json(essays);
    } catch (error: any) {
      res.status(500).json({ message: "Error fetching essays: " + error.message });
    }
  });

  // Get essay with grade
  app.get("/api/essays/:essayId", requireAuth, async (req: any, res) => {
    try {
      const { essayId } = req.params;
      const essay = await storage.getEssay(essayId);
      
      if (!essay) {
        return res.status(404).json({ message: "Essay not found" });
      }

      if (essay.userId !== req.userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const grade = await storage.getGradeByEssayId(essayId);
      res.json({ essay, grade });
    } catch (error: any) {
      res.status(500).json({ message: "Error fetching essay: " + error.message });
    }
  });

  // Create custom rubric
  app.post("/api/rubrics", requireAuth, async (req: any, res) => {
    try {
      const rubricData = {
        ...req.body,
        userId: req.userId,
      };

      const validatedData = insertRubricSchema.parse(rubricData);
      const rubric = await storage.createRubric(validatedData);

      res.json(rubric);
    } catch (error: any) {
      res.status(500).json({ message: "Error creating rubric: " + error.message });
    }
  });

  // Get user rubrics
  app.get("/api/rubrics", requireAuth, async (req: any, res) => {
    try {
      const userRubrics = await storage.getUserRubrics(req.userId);
      const defaultRubrics = await storage.getDefaultRubrics();
      
      res.json({
        userRubrics,
        defaultRubrics,
      });
    } catch (error: any) {
      res.status(500).json({ message: "Error fetching rubrics: " + error.message });
    }
  });

  // Get grading analytics
  app.get("/api/analytics", requireAuth, async (req: any, res) => {
    try {
      const grades = await storage.getUserGrades(req.userId);
      const essays = await storage.getUserEssays(req.userId);
      
      // Calculate analytics
      const totalEssays = essays.length;
      const gradedEssays = grades.length;
      const avgGradingTime = grades.length > 0 
        ? Math.round(grades.reduce((sum, g) => sum + (g.gradingTime || 0), 0) / grades.length)
        : 0;

      // Grade distribution
      const gradeDistribution = grades.reduce((acc, grade) => {
        const gradeKey = grade.overallGrade.charAt(0); // Get letter grade
        acc[gradeKey] = (acc[gradeKey] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      res.json({
        totalEssays,
        gradedEssays,
        avgGradingTime,
        gradeDistribution,
        recentGrades: grades.slice(0, 10),
      });
    } catch (error: any) {
      res.status(500).json({ message: "Error fetching analytics: " + error.message });
    }
  });

  // Stripe payment route for credits
  app.post("/api/create-payment-intent", requireAuth, async (req: any, res) => {
    if (!stripe) {
      return res.status(503).json({ message: "Payment processing is currently unavailable. Please configure Stripe API keys." });
    }
    
    try {
      const { amount, credits } = req.body;
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          userId: req.userId,
          credits: credits.toString(),
        },
      });
      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  // Stripe subscription route
  app.post('/api/create-subscription', requireAuth, async (req: any, res) => {
    if (!stripe) {
      return res.status(503).json({ message: "Payment processing is currently unavailable. Please configure Stripe API keys." });
    }
    
    const user = await storage.getUser(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.stripeSubscriptionId) {
      const subscription = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
      return res.json({
        subscriptionId: subscription.id,
        clientSecret: (subscription.latest_invoice as any)?.payment_intent?.client_secret,
      });
    }

    try {
      let customer;
      if (user.stripeCustomerId) {
        customer = await stripe.customers.retrieve(user.stripeCustomerId);
      } else {
        customer = await stripe.customers.create({
          email: user.email,
          name: user.username,
        });
        await storage.updateUserStripeInfo(user.id, customer.id);
      }

      const subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{
          price: process.env.STRIPE_PRICE_ID, // Set this in environment
        }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });

      await storage.updateUserStripeInfo(user.id, customer.id, subscription.id);

      res.json({
        subscriptionId: subscription.id,
        clientSecret: (subscription.latest_invoice as any)?.payment_intent?.client_secret,
      });
    } catch (error: any) {
      return res.status(400).json({ error: { message: error.message } });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
