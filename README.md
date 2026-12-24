# NextAlloc · Internship matching and allocation

[**Open the practice portal**](https://nextalloc-practice.onrender.com/) · [**Try the solver lab**](https://prshivashish-nextalloc-lab.static.hf.space/) · [Live checks](https://github.com/PrShivashish/NextAlloc/actions/workflows/live-check.yml)

What happens when two offers reach the same student at once? NextAlloc separates ranking from the final placement decision. Explore the workflow in the mock portal or change the allocation inputs in the independent solver lab.

<details>
<summary><strong>Walk through both sides of a placement</strong></summary>

1. Create a fictional provider account and publish a clearly labelled practice listing.
2. In a private window, register as a candidate. Search for the listing by its exact title.
3. Return to the provider account and close the listing. No real application or job offer is created.

Use fictional details only. The free host sleeps between visits. Allow several minutes for the first page.

[Registration and session checks](scripts/practice_check.py) · [Cross-role browser test](scripts/practice_listing_check.py) · [Concurrency test](app/backend/src/test/java/in/nextalloc/service/PostgresOfferLifecycleConcurrencyTest.java)

</details>

<details>
<summary><strong>Engineering notes and operating limits</strong></summary>

The [React client](app/frontend) talks to [Spring Boot](app/backend) and PostgreSQL. The public practice build limits access to administrative functions and file uploads. The [two-stage solver](app/ai-service/optimizer.py) is part of the larger local stack.

Run `python scripts/live_check.py` to check health, browser security headers and the deployed JavaScript bundle. Add `--sample` for a small read-only load check. A warm sample of 24 requests across the home and health routes at concurrency three completed without errors (median 245 ms, p95 1,041 ms). A separate cold start took about 140 seconds. These results cover public reads only.

</details>

<p align="center">
  <img src="Logo/logo.png" alt="NextAlloc Logo" width="380" />
</p>

<p align="center">
  <em>A transparent, global, constraint-satisfaction allocation engine with explainable AI for the PM Internship Scheme.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-17-orange.svg" alt="Java 17" />
  <img src="https://img.shields.io/badge/Spring%20Boot-3.4.1-brightgreen.svg" alt="Spring Boot 3.4.1" />
  <img src="https://img.shields.io/badge/Python-3.11-blue.svg" alt="Python 3.11" />
  <img src="https://img.shields.io/badge/FastAPI-0.115-teal.svg" alt="FastAPI" />
  <img src="https://img.shields.io/badge/OR--Tools-CP--SAT-red.svg" alt="Google OR-Tools" />
  <img src="https://img.shields.io/badge/React-18-61DAFB.svg" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.6-blue.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED.svg" alt="Docker Compose" />
</p>

---

## Public practice portal

[Launch the full mock app](https://nextalloc-practice.onrender.com/). The free instance sleeps between visits. Its first load may take several minutes.

The practice build serves the existing React application and Spring Boot API from one origin. Use fictional usernames and unique passwords. Candidate and provider workspaces share mock listings. Accounts are temporary and there is no password recovery. Do not use real personal data. Admin features, seeded sign-ins and uploads are blocked in this build. The public portal does not run a live hiring round. [Try the separate allocation lab](https://prshivashish-nextalloc-lab.static.hf.space/) for the solver walkthrough.

The hosted portal uses Neon PostgreSQL in Singapore. For a separate deployment, use `Dockerfile.practice` and the four private database settings listed in `render.yaml`. Use a direct database host with a trusted TLS certificate and a unique signing key of at least 40 random characters. The full local stack below supports administrative testing and the Python solver. Never expose its seeded credentials online.

## Allocation input contract

The optimiser rejects duplicate identities, repeated candidate-listing pairs and unknown references before CP-SAT runs. Keep admission checks separate from optimisation quality. The strict matcher excludes related skills from mandatory matches.

From `app/ai-service`, run `python -m pytest -q tests`. Running `python evaluation/benchmark_runner.py` writes `evaluation/results/current_results.json`. The original `baseline_results.json` is historical. The benchmark includes older labels that treat related skills as interchangeable. Inspect the individual errors alongside the aggregate score.

**Before a wider release**

Run an import through the Java API and a fresh PostgreSQL database. Verify rejection messages in the UI and measure allocation quality on a labelled dataset.

## 🚀 Overview

**NextAlloc** replaces traditional greedy, first-come-first-served, or single-applicant recommendation systems with a **global, population-wide multi-objective constrained optimization engine**. Powered by **Google OR-Tools CP-SAT**, NextAlloc evaluates all eligible candidates and opportunity capacities simultaneously to achieve mathematically optimal, fair, and explainable placements.

### Key Pillars

1. **Global Mathematical Optimization (OR-Tools CP-SAT):** Solves the entire candidate population at once rather than greedily filling seats one by one.
2. **Deterministic Pre-Optimization Eligibility Gates:** Enforces mandatory technical skills, minimum qualification thresholds, and institutional verification (NOC & academic standing) *before* candidate-opportunity edges enter the solver.
3. **Durable Offer Lifecycle & Concurrency Protection:** Atomic state machine (`OFFERED` $\to$ `ACCEPTED` $\to$ `JOINED` or `DECLINED`) protected by pessimistic row-level locking (`SELECT ... FOR UPDATE`), preventing oversubscription and active placement conflicts.
4. **Transparent Explainability:** Factor-by-factor attribution for every single match (Skills, Qualifications, Preferences, Location, Learning Potential, Experience) with human-readable narratives.
5. **Truthful Infeasibility Detection:** In impossible constraint configurations (e.g. demand exceeding capacity under full-coverage mandates), the solver truthfully reports `Infeasible allocation` with root-cause diagnostics instead of publishing hallucinated or invalid assignments.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Frontend ["NextAlloc Frontend (React 18 + Vite + Tailwind)"]
        UI["Web Interface (Role-Based Dashboards)"]
        AuthCtx["JWT Auth Context"]
    end

    subgraph Backend ["NextAlloc Backend (Spring Boot 3.4.1 / Java 17)"]
        API["REST Controllers (/api/*)"]
        SecFilter["JWT & Rate Limiting Filters"]
        EligEngine["Eligibility Evaluator Engine"]
        OfferSM["Durable Offer State Machine"]
        DB[(H2 In-Memory / PostgreSQL 16)]
    end

    subgraph AIService ["NextAlloc AI Engine (FastAPI / Python 3.11)"]
        CPSAT["Google OR-Tools CP-SAT Solver"]
        NLP["Deterministic Skill Taxonomy Engine"]
    end

    UI -->|HTTP / JSON| API
    API --> SecFilter
    SecFilter --> DB
    API --> EligEngine
    EligEngine --> DB
    EligEngine -->|JSON Optimize Request| CPSAT
    CPSAT -->|Optimal Allocation Edges| API
    API --> OfferSM
    OfferSM --> DB
```

---

## ⚡ Quick Start

### Option 1: Docker Compose (Recommended)

Run the entire full-stack platform (FastAPI AI Engine + Spring Boot + Embedded React Frontend) with a single command:

```bash
docker compose up --build
```

- **Application URL:** [http://localhost:8080](http://localhost:8080)
- **Interactive Swagger UI:** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **AI Microservice Health:** [http://localhost:8000/health](http://localhost:8000/health)

---

### Option 2: Local Development

#### Prerequisites
- **Java 17+** (JDK) and **Maven 3.9+**
- **Python 3.10+** (with `pip`)
- **Node.js 18+** and `npm` (for frontend development)

#### 1. Start the AI Optimization Microservice
```bash
cd app/ai-service
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```

#### 2. Start the Backend & Built UI
In a new terminal:
```bash
cd app/backend
mvn spring-boot:run
```
The backend serves the built production frontend directly on [http://localhost:8080](http://localhost:8080).

#### 3. (Optional) Run Frontend in Vite Hot-Reload Mode
If developing UI components with live HMR:
```bash
cd app/frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173). API requests are automatically proxied to the backend on `:8080`.

---

## 🛡️ Production & Security Configuration

NextAlloc is designed with production-grade security defaults:

- **JWT Authentication:** Stateful token validation with configurable signing secret (`NEXTALLOC_JWT_SECRET`) and 12-hour expiration window.
- **Login Rate Limiting:** In-memory bucket token rate limiter (`NEXTALLOC_RATE_LIMIT_LOGIN_PER_MINUTE`, default `8` req/min per IP) to prevent brute-force attacks.
- **Role-Based Access Control (RBAC):** Strict Spring Security URL boundaries (`/api/admin/**` restricted to `ROLE_ADMIN`, `/api/providers/**` to `ROLE_PROVIDER`, `/api/candidates/**` to `ROLE_CANDIDATE`).
- **Pessimistic Concurrency Control:** Row-level locks (`SELECT ... FOR UPDATE`) on opportunity seat capacities and candidate active placement counters prevent oversubscription even under high-concurrency race conditions.
- **CORS Hardening:** Configurable allowed origins (`NEXTALLOC_CORS_ORIGINS`, legacy fallback `PRAGATI_CORS_ORIGINS`).
- **Safe Information Disclosure:** Production error stack traces and internal class names are hidden (`server.error.include-stacktrace: never`).
- **Database Portability:** Runs zero-configuration H2 in-memory storage for demonstrations and native PostgreSQL 16 via environment variables (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`).

---

## 🧪 Verification & Testing

Run the automated test suites:

```bash
# Frontend contract & type checking:
npm --prefix app/frontend run typecheck
npm --prefix app/frontend run test

# Backend test suite (JUnit 5 & MockMvc):
mvn -f app/backend/pom.xml test

# Production Vite build:
npm --prefix app/frontend run build
```

---

## 📄 License & Attribution 
All demonstration records, AISHE codes, institution names, and candidate identities are synthetic.


## Public allocation lab

[Try the solver](https://huggingface.co/spaces/prshivashish/nextalloc-lab). The lab exposes only a fictional eight-candidate scenario, with 0-4 seats per track. It uses the same OR-Tools solver as the AI service. The hosted version uses all 125 precomputed solver outcomes. Rebuild it with `python export_lab.py`. It has no student accounts, uploads, or access to the placement database. Run from app/ai-service with `uvicorn public_demo:app --port 7860`.
