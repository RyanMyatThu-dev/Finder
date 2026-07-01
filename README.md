# Finder - Myanmar Exam Results Search Engine

Finder is a high-performance, secure, and observable search engine designed to query and filter Myanmar high school matriculation exam results. It comprises a C# ETL data ingestion pipeline (.NET 9) and a modern, responsive web application (Next.js 16 / React 19 / Tailwind CSS v4 / Shadcn UI).

---

## 1. Project Architecture

The application is structured as a decoupled, multi-tier system respecting Clean Architecture boundaries:

```
                  ┌───────────────────────┐
                  │    Finder.Frontend    │ (Vercel)
                  └───────────┬───────────┘
                              │
               (Direct HTTPS REST RPC / API Route)
                              │
                              ▼
                  ┌───────────────────────┐
                  │  Supabase PostgreSQL  │ (Live Data / RLS / GIN Trigram)
                  └───────────▲───────────┘
                              │
                  (Secure Bulk Loader Copy)
                              │
┌─────────────────────────────┴─────────────────────────────┐
│                       Finder.Etl                          │ (.NET 9 Pipeline)
│                                                           │
│  ┌──────────────────┐  ┌──────────────────┐  ┌─────────┐  │
│  │   Domain Layer   │  │  Infrastructure  │  │   CLI   │  │
│  │  (Pure contracts)│  │ (Npgsql/CsvHelper)  │  │ (Runner)│  │
│  └──────────────────┘  └──────────────────┘  └─────────┘  │
└───────────────────────────────────────────────────────────┘
```

### A. Data Ingestion Pipeline (`Finder.Etl`)
Written in C# (.NET 9) and split into three decoupled assemblies:
*   **Domain (`Finder.Etl.Domain`)**: A pure C# assembly containing business entities (`Student`, `EtlLogEntry`), prefix-to-region converters, and abstract contracts (`IBulkLoader`, `IEtlLogger`). Has **zero external dependencies**.
*   **Infrastructure (`Finder.Etl.Infrastructure`)**: Integrates database packages (such as `Npgsql`). Implements the binary COPY protocol for transactional multi-stage staging loads and handles observability logging via isolated autocommit connections (ensuring failed runs register in `etl_log`).
*   **CLI Presentation (`Finder.Etl.Cli`)**: Resolves configurations (`appsettings.json`), handles dependency injection registration, and orchestrates the ingestion loop.

### B. Search Web Application (`Finder.Frontend`)
A Next.js 16 / React 19 single-page dashboard featuring:
*   **Theme & Design**: Obsidian dark mode theme using Tailwind CSS v4, custom glassmorphism panels, and staggered slide-in spring animations (Framer Motion). It includes a GPU-accelerated mouse spotlight tracker.
*   **Client-Side Normalization**: Converts input from legacy Zawgyi encoding to Unicode Form C on the fly and standardizes Myanmar digits (`၀-၉` -> `0-9`).
*   **Hybrid Query Engine**: 
    *   **Online Mode**: Queries Supabase directly from the browser using a custom PostgreSQL Stored Procedure (RPC) via standard HTTPS REST. This bypasses Vercel serverless compute, avoids connection pool limitations, works on IPv4 networks, and is 100% free.
    *   **Offline Mode**: Falls back to a local Next.js serverless route `/api/search` which connects to the local Docker database container.

---

## 2. Burmese NLP & Normalization

Matches are resolved cleanly despite user input variations:
1.  **Zawgyi-to-Unicode**: Input is run through a heuristic Zawgyi check. If matching characters are found, the legacy text is transliterated into Unicode Form C (`NFC`) to match database trigram indexes.
2.  **Myanmar Digits Normalization**: Seat/Roll numbers can be entered in Myanmar numerals (`၀-၉`) or standard numerals (`0-9`). The input replaces Myanmar characters using a standard character code point offset:
    $$\text{offset} = \text{charCodeAt}(0) - 4160$$
3.  **Gender Sorting Rules**: Names are standardized to start with `မောင်` (Male) or `မ` (Female).
    *   **Male**: Name must start with `မောင်`.
    *   **Female**: Name must start with `မ` and explicitly *not* start with `မောင်`.

---

## 3. Local Setup & Ingestion

### Prerequisites
*   Node.js (v20+)
*   Docker & Docker Compose

### Step 1: Run the local Postgres database
Launch the local Docker database container (starts database `finder` on port `5432`):
```bash
docker compose up -d
```

### Step 2: Run the Next.js Frontend
1. Navigate to the frontend project and install dependencies:
```bash
cd Finder.Frontend
npm install
```
2. Start the local Next.js dev server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 4. Production Deployment

This project uses a **Zero-Database Connection** architecture on Vercel:

1.  **Deploy RPC Stored Procedure**: Copy the SQL code from [01_search_exam_results_rpc.sql](file:///Users/ryanmyatthu/Desktop/MyProjs/Finder/Finder.Frontend/Db/migrations/01_search_exam_results_rpc.sql) and execute it inside the SQL Editor of your **Supabase Dashboard**.
2.  **Deploy Frontend on Vercel**:
    *   Import your repository on Vercel.
    *   Set the **Root Directory** to `Finder.Frontend`.
    *   Set the following **Environment Variables**:
        *   `NEXT_PUBLIC_SUPABASE_URL` = `https://your-project-id.supabase.co`
        *   `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `your-supabase-public-anon-key`
3.  **Launch**: Vercel compiles the static pages, and the search hook communicates directly browser-to-Supabase, bypassing Vercel serverless functions for maximum performance.
