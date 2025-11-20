// routes/csvCleaner.js
import express from 'express';
import multer from 'multer';
import XLSX from 'xlsx';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';
import utc from 'dayjs/plugin/utc.js';
import path from 'path';
import { parse } from 'csv-parse/sync';

dayjs.extend(customParseFormat);
dayjs.extend(utc);

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (ext !== '.csv' && ext !== '.xlsx') {
        return cb(new Error('Only .csv or .xlsx files are allowed!'));
      }
      cb(null, true);
    }
  });
  

// Helper function to safely format dates (handles Excel serial numbers) - WITH EXTENSIVE LOGGING
const formatDate = (dateValue, fieldName = '') => {
  
  if (!dateValue || dateValue === null || dateValue === undefined || dateValue === 'undefined') {
    
    return "";
  }
  
  let date;
  
  // Check if it's an Excel serial number (numeric)
  if (typeof dateValue === 'number') {
    
    // Convert Excel serial number to JavaScript Date
    const excelEpoch = new Date(1899, 11, 30); // December 30, 1899 (Excel's day 0)
    
    
    const millisecondsToAdd = dateValue * 24 * 60 * 60 * 1000;
    
    
    const jsDate = new Date(excelEpoch.getTime() + millisecondsToAdd);
    
    date = dayjs(jsDate);
    
  } else {
    const dateStr = String(dateValue).trim();
    
    date = dayjs.utc(dateStr);
    if (!date.isValid()) {
      date = dayjs(dateStr);
    }
    if (!date.isValid()) {
      const dateWithoutTz = dateStr.replace(/[+-]\d{2}:\d{2}$/, '').trim();
      date = dayjs(dateWithoutTz);
    }
  }
  
  
  // Only format if we have a valid date and it's reasonable
  if (date.isValid() && date.year() > 1970 && date.year() < 2100) {
    const formatted = date.format("DD-MM-YYYY");
    return formatted;
  }
  
  return "";
};

// Platform-specific cleaning functions (simplified like your test code)
const cleaningFunctions = {
  'Udemy': (data) => {
    
    const filtered = data.filter((row) => (row["Minutes Video Consumed"] / 60) >= 0.1);

    
    
    const mapped = filtered.map((row, index) => {
      
      const dateStarted = formatDate(row["Date Started"], `Row ${index + 1} Date Started`);
      const dateCompleted = formatDate(row["Date Completed"], `Row ${index + 1} Date Completed`) || dateStarted;
      const timeCompleted = ((row["Minutes Video Consumed"] / 60) || 0).toFixed(2);
      
      const result = {
        "User Email": row["User Email"]?.trim() || "",
        "Theme": row["Course Title"]?.trim() || "",
        "Hours Video Consumed": timeCompleted,
        "Date Started": dateStarted,
        "Date Completed": dateCompleted,
      };
      
      return result;
    });
    
    
    return mapped;
  },
  
  'LinkedIn Learning': (data) => {
    const parseTimeToHours = (timeStr) => {
        if (!timeStr) return 0;
        const parts = timeStr.split(':'); // "HH:MM:SS"
        if (parts.length !== 3) return 0;
        const [hours, minutes, seconds] = parts.map(Number);
        return hours + minutes / 60 + seconds / 3600;
      };
    
      const formatDateDDMMYYYY = (dateStr, rowLabel) => {
        if (!dateStr) return "";
        try {
          // Extraction jour/mois/année à partir de DD/MM/YYYY HH:MM
          const parts = dateStr.split(' ')[0].split('/'); // prend juste la partie date
          if (parts.length !== 3) return "";
          const [day, month, year] = parts;
          return `${day.padStart(2,'0')}/${month.padStart(2,'0')}/${year}`;
        } catch (err) {
          console.error(`Error formatting ${rowLabel}:`, err, dateStr);
          return dateStr;
        }
      };
    
      const filtered = data.filter(row => parseTimeToHours(row["Nombre d’heures visionnées (contenu de l’organisation et LinkedIn Learning uniquement)"]) > 0.1);
    
      const mapped = filtered.map((row, index) => {
        const hoursSpent = parseTimeToHours(row["Nombre d’heures visionnées (contenu de l’organisation et LinkedIn Learning uniquement)"]);
        const dateStarted = formatDateDDMMYYYY(row["Démarré (PST/PDT)"], `Row ${index + 1} Started`);
        const dateFinished = formatDateDDMMYYYY(row["Terminé à (PST/PDT)"], `Row ${index + 1} Finished`) || dateStarted;

    
        return {
          "User Email": row["E-mail"]?.trim() || "",
          "Theme": row["Nom du contenu"]?.trim() || "",
          "Hours Spent": Number(hoursSpent.toFixed(2)),
          "Date Started": dateStarted,
          "Date Completed": dateFinished,
        };
      });
    
    
      return mapped;
  },
  
  'Speexx': (data) => {
    
    if (data.length > 0) {
      const firstRow = data[0];
      Object.entries(firstRow).forEach(([key, value]) => {
        console.log(`  ${key}: ${value} (${typeof value})`);
      });
    }
    
    // Analyze time values (converting from days to hours)
    const timeValuesInHours = data.map(row => (parseFloat(row["Time"]) || 0) * 24);
    const totalRows = timeValuesInHours.length;
    const rowsOver15min = timeValuesInHours.filter(t => t >= 0.1).length;
    const rowsOver30min = timeValuesInHours.filter(t => t >= 0.5).length;
    const rowsOver1h = timeValuesInHours.filter(t => t >= 1).length;
    
    
    // Log distribution (in hours)
    const sortedTimes = [...timeValuesInHours].sort((a, b) => a - b);
    
    return data
      .filter((row) => {
        try {
          // Convert time from days to hours (1 day = 24 hours)
          const timeInHours = (parseFloat(row["Time"]) || 0) * 24;
          const include = timeInHours >= 0.1; // At least 15 minutes (0.1 hours)
          
          if (!include) {
            console.log(`Excluding row with time: ${timeInHours.toFixed(4)} hours (${(timeInHours * 60).toFixed(1)} minutes)`);
          } else {
            console.log(`Including row with time: ${timeInHours.toFixed(4)} hours (${(timeInHours * 60).toFixed(1)} minutes)`);
          }
          
          return include;
        } catch (error) {
          return false;
        }
      })
      .map((row) => {
        try {
          const timeInHours = (parseFloat(row["Time"]) || 0) * 24; // Convert days to hours
          
          const result = {
            "User Email": (row["Email"] || "").toString().trim(),
            "Theme": (row["Language"] || "").toString().trim(),
            "Hours Spent": Number(timeInHours.toFixed(2)),
            "Date Started": (row["First access"] || "").toString().trim(),
            "Date Completed": (row["Last access"] || row["First access"] || "").toString().trim(),
          };
          
          return result;
          
        } catch (error) {
          console.error('Error mapping row:', error, 'Row:', row);
          return null;
        }
      })
      .filter(Boolean); // Remove any null entries from mapping errors
  },
  
  'Expleo Academy': (data) => {
    const filtered = data.filter((row) => (parseFloat(row["duration in hours"]) || 0) > 0); // garder que >0h

  const mapped = filtered.map((row, index) => {
    // fonction pour convertir en DD/MM/YYYY
    const formatDateDDMMYYYY = (dateStr, rowLabel) => {
      if (!dateStr) return "";
      try {
        const date = new Date(dateStr);
        const day = String(date.getDate()).padStart(2, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
      } catch (err) {
        console.error(`Error formatting ${rowLabel}:`, err, dateStr);
        return dateStr;
      }
    };

    const dateStarted = formatDateDDMMYYYY(row["started"], `Row ${index + 1} Started`);
    const dateCompleted = formatDateDDMMYYYY(row["completed"], `Row ${index + 1} Completed`) || dateStarted;


    return {
      "User Email": row["email"]?.trim() || "",
      "Theme": row["course"]?.trim() || "",
      "Hours Spent": parseFloat(row["duration in hours"]).toFixed(2),
      "Date Started": dateStarted,
      "Date Completed": dateCompleted,
    };
  });


  return mapped;
}
}
// POST route to clean CSV
router.post('/clean', upload.single('csvFile'), async (req, res) => {
  try {
    const { platform } = req.body;
    const fileBuffer = req.file.buffer;
    const ext = path.extname(req.file.originalname).toLowerCase();
    let data;
    
    if (!platform) {
      return res.status(400).json({ 
        success: false, 
        message: 'Platform is required' 
      });
    }
    
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'CSV file is required' 
      });
    }

    if (ext === '.xlsx') {
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      data = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
    } else {
      try {
        // Parse semicolon-delimited CSV
        const csvContent = fileBuffer.toString();
        
        // First, split the content into lines and process the header
        const lines = csvContent.split(/\r?\n/).filter(line => line.trim() !== '');
        
        if (lines.length === 0) {
          throw new Error('CSV file is empty after removing empty lines');
        }
        
        // Extract headers from first line
        const headers = lines[0].split(';').map(h => h.trim());
        
        if (headers.length === 1 && headers[0].includes(';')) {
          throw new Error('CSV might be using a different delimiter than semicolon (;). Found headers: ' + headers[0]);
        }
        
        // Process the remaining lines
        data = [];
        for (let i = 1; i < lines.length; i++) {
          try {
            const line = lines[i];
            const values = line.split(';');
            const row = {};
            headers.forEach((header, j) => {
              row[header] = (values[j] || '').trim();
            });
            data.push(row);
          } catch (lineError) {
            console.error(`Error processing line ${i + 1}:`, lineError);
            console.error('Problematic line content:', lines[i]);
          }
        }
        
        if (data.length === 0) {
          throw new Error('No valid data rows found after parsing');
        }
        
        // Log first 2 rows of parsed data for debugging
      } catch (parseError) {
        console.error('Error parsing CSV:', parseError);
        throw new Error(`Error parsing CSV: ${parseError.message}`);
      }
    }
    

    if (!cleaningFunctions[platform]) {
      throw new Error(`Unsupported platform: ${platform}`);
    }
    
    

    if (data.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'The CSV file appears to be empty or invalid' 
      });
    }

    // Get the appropriate cleaning function
    const cleaningFunction = cleaningFunctions[platform];
    
    if (!cleaningFunction) {
      return res.status(400).json({ 
        success: false, 
        message: `Platform "${platform}" is not supported` 
      });
    }

    // Clean the data
    const cleanedData = cleaningFunction(data);
    if (cleanedData.length > 0) {
      console.log('First cleaned row:', JSON.stringify(cleanedData[0], null, 2));
    }

    if (cleanedData.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No valid data found after cleaning',
        originalRows: data.length,
        cleanedRows: 0
      });
    }


    // Create new workbook with cleaned data (exactly like your test code)
    const newWorkbook = XLSX.utils.book_new();
    const newWorksheet = XLSX.utils.json_to_sheet(cleanedData);
    XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, "Cleaned Data");

    // Convert to Excel buffer
    const excelBuffer = XLSX.write(newWorkbook, { 
      type: 'buffer', 
      bookType: 'xlsx' 
    });

    // Set headers for file download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${req.file.originalname.replace('.csv', '_cleaned.xlsx')}"`);
    
    // Send the cleaned Excel file
    res.send(excelBuffer);

  } catch (error) {
    console.error('Error processing CSV:', error);
    
    let errorMessage = 'Error processing the CSV file';
    
    if (error.message.includes('Invalid file format')) {
      errorMessage = 'Invalid CSV file format';
    } else if (error.message.includes('Only CSV files are allowed')) {
      errorMessage = 'Only CSV files are allowed';
    }
    
    res.status(500).json({ 
      success: false, 
      message: errorMessage 
    });
  }
});

// GET route to get supported platforms
router.get('/platforms', (req, res) => {
  const platforms = Object.keys(cleaningFunctions).map(platform => ({
    value: platform,
    label: platform
  }));
  
  res.json({
    success: true,
    platforms
  });
});

export default router;