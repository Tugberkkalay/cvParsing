# CV Parsing & Scoring - Frontend-Backend Integration Contracts

## Overview
This document defines the API contracts and integration points between the frontend (currently using mock data) and the backend that will be implemented later.

---

## 1. Job Description Management

### POST /api/job-description
Save job description for CV matching.

**Request:**
```json
{
  "description": "string (min 50 chars)",
  "clientId": "string (optional)"
}
```

**Response:**
```json
{
  "id": "string",
  "description": "string",
  "createdAt": "ISO timestamp"
}
```

**Mock Location:** `AppContext.js` → `saveJobDescription()`

---

## 2. CV Upload & Parsing

### POST /api/cv/upload
Upload multiple CV files (PDF).

**Request:**
- Content-Type: `multipart/form-data`
- Field: `files[]` (array of PDF files)
- Field: `jobDescriptionId` (string)

**Response:**
```json
{
  "uploadedFiles": [
    {
      "id": "string",
      "name": "string",
      "size": "number",
      "status": "pending"
    }
  ]
}
```

**Mock Location:** `AppContext.js` → `addFiles()`

---

### POST /api/cv/parse
Start parsing uploaded CVs.

**Request:**
```json
{
  "fileIds": ["string"],
  "jobDescriptionId": "string"
}
```

**Response (WebSocket or Polling):**
```json
{
  "fileId": "string",
  "status": "parsing" | "completed" | "error",
  "progress": "number (0-100)",
  "error": "string (optional)"
}
```

**Mock Location:** `AppContext.js` → `startParsing()`

---

## 3. Candidate Scoring

### GET /api/candidates
Get scored candidates for a job description.

**Query Params:**
- `jobDescriptionId`: string
- `minScore`: number (optional, 0-100)
- `maxScore`: number (optional, 0-100)
- `sortBy`: "score" | "experience" | "lastUpdate" (optional)

**Response:**
```json
{
  "candidates": [
    {
      "id": "number",
      "name": "string",
      "title": "string",
      "experience": "number (years)",
      "location": "string",
      "languages": ["string"],
      "overallScore": "number (0-100)",
      "skills": ["string"],
      "detailedScores": {
        "skills": "number",
        "experience": "number",
        "education": "number",
        "language": "number"
      },
      "strengths": ["string"],
      "gaps": ["string"],
      "cvText": "string",
      "email": "string",
      "phone": "string",
      "lastUpdate": "ISO timestamp"
    }
  ],
  "total": "number"
}
```

**Mock Location:** `mockData.js` → `mockCandidates`

---

### GET /api/candidates/:id
Get detailed information for a specific candidate.

**Response:**
```json
{
  // Same structure as single candidate in /api/candidates
}
```

**Mock Location:** Selected from `mockCandidates` in `CandidateList.js`

---

## 4. Frontend Integration Points

### Current Mock Implementations:

1. **`mock/mockData.js`**
   - Contains sample candidates and job description
   - Will be replaced with API calls

2. **`context/AppContext.js`**
   - `saveJobDescription()` → Call POST /api/job-description
   - `addFiles()` → Call POST /api/cv/upload
   - `startParsing()` → Call POST /api/cv/parse
   - `candidates` state → Fetch from GET /api/candidates

3. **`components/CandidateList.js`**
   - Client-side filtering/sorting → Move to backend query params
   - Search functionality → Call backend with search term

---

## 5. Backend Implementation Checklist

### Phase 1: Setup
- [ ] Create MongoDB collections: `jobDescriptions`, `cvFiles`, `candidates`
- [ ] Install PDF parsing library (PyPDF2 or pdfplumber)
- [ ] Setup file upload handling (multipart/form-data)

### Phase 2: Core Features
- [ ] Implement job description storage
- [ ] Implement PDF upload and storage
- [ ] Implement PDF text extraction
- [ ] Create candidate data model

### Phase 3: Scoring Logic
- [ ] Keyword matching algorithm
- [ ] Experience calculation
- [ ] Skills matching
- [ ] Overall score calculation

### Phase 4: API Endpoints
- [ ] POST /api/job-description
- [ ] POST /api/cv/upload
- [ ] POST /api/cv/parse
- [ ] GET /api/candidates
- [ ] GET /api/candidates/:id

### Phase 5: Frontend Integration
- [ ] Replace mock functions with axios API calls
- [ ] Remove mock data file
- [ ] Add error handling
- [ ] Add loading states

---

## 6. Error Handling

All API endpoints should return consistent error responses:

```json
{
  "error": true,
  "message": "Human-readable error message",
  "code": "ERROR_CODE",
  "details": {} // Optional
}
```

### Common Error Codes:
- `INVALID_FILE_TYPE`: Non-PDF file uploaded
- `FILE_TOO_LARGE`: File exceeds size limit
- `PARSE_ERROR`: Unable to extract text from PDF
- `INVALID_JOB_DESCRIPTION`: Job description too short or invalid
- `NOT_FOUND`: Resource not found

---

## 7. Notes for Backend Developer

1. **File Storage**: Store uploaded PDFs in MongoDB GridFS or external storage (S3)
2. **Parsing**: Use PyPDF2 or pdfplumber for text extraction
3. **Scoring**: Implement simple keyword matching initially (can be enhanced with AI later)
4. **Performance**: Consider background job processing for parsing (Celery/Redis)
5. **Security**: Validate file types, implement file size limits, sanitize inputs

---

## Current Mock Data Structure

See `mock/mockData.js` for full examples. Key fields:
- 5 sample candidates with varying scores (72-95)
- Turkish names and locations
- Realistic CV text content
- Skills, languages, strengths, and gaps
- Detailed scoring breakdown

**When backend is ready, simply replace context functions with API calls!**
