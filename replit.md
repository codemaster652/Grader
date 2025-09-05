# Overview

GradeCoach is an AI-powered essay grading platform that helps educators and students evaluate written work using customizable rubrics. The system allows users to upload documents (PDF, DOCX, TXT), grade them using OpenAI's GPT models, and receive detailed feedback with scores based on specific criteria. The platform includes a credit-based payment system via Stripe and supports custom rubric creation.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for build tooling
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **UI Components**: Radix UI primitives with custom shadcn/ui components for consistent design
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **File Uploads**: react-dropzone for drag-and-drop file upload interface

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with JSON responses
- **File Processing**: Multer for file upload handling with support for PDF, DOCX, and TXT files
- **Error Handling**: Centralized error middleware with structured error responses
- **Development**: Hot reload via Vite middleware integration

## Database & Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Database**: Neon serverless PostgreSQL with connection pooling
- **Schema**: 
  - Users table with authentication and subscription data
  - Essays table for uploaded documents and content
  - Rubrics table for grading criteria (default and custom)
  - Grades table for AI-generated feedback and scores
- **Migrations**: Drizzle Kit for schema management

## Authentication & Authorization
- **Method**: Header-based authentication (simplified for development)
- **Session Management**: Credit-based system with user profile tracking
- **Access Control**: Middleware-based route protection

## AI Integration
- **Provider**: OpenAI GPT models for essay analysis and grading
- **Features**: 
  - Configurable strictness levels (lenient, moderate, strict)
  - Multiple grading scales (letter, percentage, points)
  - Criteria-based scoring with weighted rubrics
  - Detailed feedback generation with strengths and improvements

## Payment Processing
- **Provider**: Stripe for subscription management and credit purchases
- **Integration**: React Stripe.js for frontend payment flows
- **Model**: Credit-based system with subscription tiers

# External Dependencies

## Core Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **OpenAI API**: GPT models for essay grading and feedback generation
- **Stripe**: Payment processing, subscription management, and customer billing

## Development Tools
- **Replit**: Development environment with custom Vite plugins for error handling
- **Vite**: Build tool with React plugin and custom middleware integration
- **Drizzle Kit**: Database schema management and migrations

## UI Libraries
- **Radix UI**: Headless UI primitives for accessibility-compliant components
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **Lucide React**: Icon library for consistent iconography

## File Processing
- **Multer**: File upload middleware with validation and storage handling
- **File Type Support**: PDF parsing, DOCX document processing, and plain text handling