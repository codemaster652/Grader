import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';

export interface ProcessedFile {
  content: string;
  title: string;
  fileType: string;
}

export async function processFile(filePath: string, originalName: string): Promise<ProcessedFile> {
  const fileExtension = path.extname(originalName).toLowerCase();
  
  try {
    switch (fileExtension) {
      case '.txt':
        return await processTxtFile(filePath, originalName);
      case '.pdf':
        return await processPdfFile(filePath, originalName);
      case '.docx':
        return await processDocxFile(filePath, originalName);
      default:
        throw new Error(`Unsupported file type: ${fileExtension}`);
    }
  } catch (error) {
    console.error('Error processing file:', error);
    throw new Error(`Failed to process file: ${(error as Error).message}`);
  }
}

async function processTxtFile(filePath: string, originalName: string): Promise<ProcessedFile> {
  const content = await fs.promises.readFile(filePath, 'utf-8');
  
  return {
    content: content.trim(),
    title: path.basename(originalName, '.txt'),
    fileType: 'txt'
  };
}

async function processPdfFile(filePath: string, originalName: string): Promise<ProcessedFile> {
  try {
    // Dynamic import to handle potential module issues
    const pdfParse = (await import('pdf-parse')).default;
    const dataBuffer = await fs.promises.readFile(filePath);
    const data = await pdfParse(dataBuffer);
    
    return {
      content: data.text.trim(),
      title: path.basename(originalName, '.pdf'),
      fileType: 'pdf'
    };
  } catch (error) {
    console.error('PDF processing error:', error);
    throw new Error('PDF processing is currently unavailable. Please try with a TXT or DOCX file.');
  }
}

async function processDocxFile(filePath: string, originalName: string): Promise<ProcessedFile> {
  const result = await mammoth.extractRawText({ path: filePath });
  
  return {
    content: result.value.trim(),
    title: path.basename(originalName, '.docx'),
    fileType: 'docx'
  };
}

export function validateFileType(filename: string): boolean {
  const allowedExtensions = ['.pdf', '.docx', '.txt'];
  const extension = path.extname(filename).toLowerCase();
  return allowedExtensions.includes(extension);
}

export function validateFileSize(fileSize: number, maxSizeMB: number = 10): boolean {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return fileSize <= maxSizeBytes;
}
