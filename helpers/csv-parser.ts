import * as fs from 'fs';

/**
 * Parses a CSV file into an array of objects where headers are keys
 * @param filePath Absolute or relative path to the CSV file
 */
export function parseCSV(filePath: string): any[] {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split(/\r?\n/);
    if (lines.length === 0) return [];
    
    // Find first non-empty line as header
    let headerLineIndex = 0;
    while (headerLineIndex < lines.length && !lines[headerLineIndex].trim()) {
      headerLineIndex++;
    }
    
    if (headerLineIndex >= lines.length) return [];
    
    const headers = parseCSVLine(lines[headerLineIndex]);
    const results: any[] = [];
    
    for (let i = headerLineIndex + 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue; // Skip empty rows
      
      const values = parseCSVLine(line);
      const row: any = {};
      
      headers.forEach((header, index) => {
        const cleanHeader = header.trim();
        if (cleanHeader) {
          row[cleanHeader] = values[index] !== undefined ? values[index].trim() : '';
        }
      });
      
      results.push(row);
    }
    
    return results;
  } catch (error) {
    console.error(`Failed to parse CSV file at ${filePath}:`, error);
    throw error;
  }
}

/**
 * Parses a single CSV line, handling quotes, double double-quotes, and commas correctly.
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      // Check for escaped double-quotes (e.g. "")
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip next quote
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current);
  
  // Clean surrounding quotes and trim whitespace
  return result.map(val => {
    let clean = val.trim();
    if (clean.startsWith('"') && clean.endsWith('"')) {
      clean = clean.substring(1, clean.length - 1);
    }
    return clean;
  });
}
