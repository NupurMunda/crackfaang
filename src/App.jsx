import { useState, useRef, useCallback } from "react";

// ─── RULE ENGINE ─────────────────────────────────────────────────────────────

function scoreProfile(data) {
  let score = 0;
  const flags = [];
  const lc = parseInt(data.leetcode) || 0;
  if (lc >= 500) { score += 30; flags.push("lc_strong"); }
  else if (lc >= 300) { score += 20; flags.push("lc_mid"); }
  else if (lc >= 100) { score += 10; flags.push("lc_weak"); }
  else flags.push("lc_none");
  const cgpa = parseFloat(data.cgpa) || 0;
  if (cgpa >= 8.5) { score += 15; flags.push("cgpa_strong"); }
  else if (cgpa >= 7.0) { score += 8; flags.push("cgpa_mid"); }
  else flags.push("cgpa_weak");
  if (data.role !== "professional") {
    const internText = (data.internships || "").trim();
    const internCount = internText ? internText.split(",").filter(s => s.trim()).length : 0;
    if (internCount >= 2) { score += 20; flags.push("intern_strong"); }
    else if (internCount >= 1) { score += 10; flags.push("intern_mid"); }
    else flags.push("intern_none");
  } else {
    flags.push("intern_none");
  }
  if (data.paper === "yes") { score += 10; flags.push("paper_yes"); }
  const yoe = parseInt(data.yoe) || 0;
  if (data.role === "professional") {
    if (yoe >= 3) { score += 25; flags.push("exp_senior"); }
    else if (yoe >= 1) { score += 15; flags.push("exp_junior"); }
    else flags.push("exp_fresher");
    const productCos = ["google","microsoft","amazon","meta","apple","flipkart","razorpay","swiggy","zomato","groww","atlassian","adobe","oracle","salesforce","paytm","phonepe","cred","meesho","zepto","juspay","browserstack"];
    if (productCos.some(c => data.company?.toLowerCase().includes(c))) { score += 10; flags.push("product_co"); }
    else flags.push("non_product_co");
  }

  // ─── EXTENDED SCORING ───────────────────────────────────────────────────────
  // College tier scoring: +10 pts for top tiers like IIT, NIT, BITS, IIIT
  // Whole-word match so "United" or "Community College" don't count as NIT.
  const col = (data.college || "").toLowerCase();
  const topTier = /\b(iit|nit|bits|iiit)\b|indian institute of technology|national institute of technology|birla institute of technology and science|indian institute of information technology/;
  if (topTier.test(col)) {
    score += 10;
    flags.push("college_tier_top");
  }

  // Achievements scoring: +5 pts for programming contests, hackathons, etc.
  const ach = (data.achievements || "").toLowerCase();
  const achKeywords = ["icpc", "hackathon", "rank", "winner", "codeforces", "codechef", "award", "scholar"];
  if (achKeywords.some(kw => ach.includes(kw))) {
    score += 5;
    flags.push("achievements_top");
  }

  // Internship quality (students only): +5 pts if internship was at a product company
  if (data.role !== "professional") {
    const productCos = ["google","microsoft","amazon","meta","apple","flipkart","razorpay","swiggy","zomato","groww","atlassian","adobe","oracle","salesforce","paytm","phonepe","cred","meesho","zepto","juspay","browserstack"];
    const internLower = (data.internships || "").toLowerCase();
    if (productCos.some(c => internLower.includes(c))) {
      score += 5;
      flags.push("intern_top_company");
    }
  }

  return { score, flags };
}

function getReadinessLevel(score, role) {
  if (role === "professional") {
    if (score >= 70) return { level: "READY", color: "#00e5a0", label: "Interview Ready", months: "2–4 months" };
    if (score >= 50) return { level: "CLOSE", color: "#f5c518", label: "Almost There", months: "5–8 months" };
    if (score >= 30) return { level: "BUILDING", color: "#ff8c42", label: "Building Phase", months: "9–14 months" };
    return { level: "START", color: "#e05252", label: "Starting Out", months: "15–24 months" };
  }
  if (score >= 60) return { level: "READY", color: "#00e5a0", label: "Interview Ready", months: "3–6 months" };
  if (score >= 40) return { level: "CLOSE", color: "#f5c518", label: "Almost There", months: "6–10 months" };
  if (score >= 20) return { level: "BUILDING", color: "#ff8c42", label: "Building Phase", months: "10–18 months" };
  return { level: "START", color: "#e05252", label: "Foundation Needed", months: "18–30 months" };
}

function generateRoadmap(data, flags, readiness) {
  const phases = [];
  const lc = parseInt(data.leetcode) || 0;
  const yoe = parseInt(data.yoe) || 0;
  const isPro = data.role === "professional";
  const cgpa = parseFloat(data.cgpa) || 0;

  // ── DSA ──────────────────────────────────────────────────
  let dsaStatus = "critical";
  if (flags.includes("lc_strong")) dsaStatus = "polish";
  else if (flags.includes("lc_mid")) dsaStatus = "accelerate";
  else if (flags.includes("lc_weak")) dsaStatus = "build";

  phases.push({
    id: 1, title: "DSA & Problem Solving", icon: "⚡",
    priority: flags.includes("lc_none") || flags.includes("lc_weak") ? "CRITICAL" : flags.includes("lc_mid") ? "HIGH" : "POLISH",
    duration: dsaStatus === "polish" ? "1–2 months" : dsaStatus === "accelerate" ? "3–4 months" : "5–8 months",
    steps: [
      ...(flags.includes("lc_none") ? [
        { text: "Start with Neetcode 150 — the most curated list for SWE interviews at FAANG", tag: "START" },
        { text: "Topic order: Arrays → Strings → Hashmaps → Two Pointers → Sliding Window → Trees", tag: "ORDER" },
        { text: "Solve 1 Easy + 1 Medium daily. Consistency beats marathon sessions every time.", tag: "HABIT" },
      ] : []),
      ...(flags.includes("lc_weak") ? [
        { text: `You have ${lc} problems solved. For FAANG SWE roles, target 500. That's ${Math.max(0,500-lc)} more to go.`, tag: "GAP" },
        { text: "Next focus: Trees, Graphs, BFS/DFS — appear in 60% of FAANG SWE coding rounds", tag: "FOCUS" },
        { text: "Time yourself: 20 min for Medium, 35 min for Hard. Stop if over — study the solution.", tag: "SKILL" },
      ] : []),
      ...(flags.includes("lc_mid") ? [
        { text: `${lc} solved — solid! Now do company-tagged problems on LeetCode for Google, Amazon, Microsoft`, tag: "TARGETED" },
        { text: "Focus on Hard problems: DP, Backtracking, Advanced Graphs — most candidates skip these", tag: "LEVEL UP" },
        { text: "Do timed mock contests on LeetCode every weekend to simulate real pressure", tag: "SIMULATE" },
      ] : []),
      ...(flags.includes("lc_strong") ? [
        { text: `${lc} problems — excellent. Shift to quality over quantity now.`, tag: "QUALITY" },
        { text: "Review every wrong answer with a written explanation — close pattern gaps", tag: "REVIEW" },
        { text: "Do 2 timed mock coding sessions per week. Talking while solving is a separate skill.", tag: "MOCK" },
      ] : []),
      { text: "Pattern checklist — be able to spot and solve each: Arrays/Strings, Hashmaps, Two Pointers, Sliding Window, Binary Search (also 'binary search on the answer'), Stack/Monotonic Stack, Linked List, Trees (BFS/DFS), Graphs (BFS/DFS, Topological Sort, Union-Find), Heaps, Intervals, Backtracking, Dynamic Programming, Tries.", tag: "PATTERNS" },
      { text: "Binary Search is under-practised and heavily tested: search in rotated array, first/last position, Koko eating bananas, capacity to ship packages, median of two sorted arrays.", tag: "BINARY SEARCH" },
      { text: "Dynamic Programming: learn it by family — 1D (climb stairs, house robber), 2D grid, knapsack, LCS/edit distance, interval DP. Write the recurrence in words first, then code top-down, then bottom-up.", tag: "DP" },
      { text: "For every problem, state brute force → optimise → time and space complexity → edge cases (empty input, duplicates, overflow, negatives) before you say 'done'.", tag: "ROUTINE" },
      { text: "Online assessments (OA) come before interviews at Amazon, Microsoft and many others: usually 2 problems in 60–90 min, auto-graded on hidden tests. Practise on a plain editor without autocomplete.", tag: "OA" },
      { text: "Keep a mistake log (problem, pattern, why you missed it). Re-solve every logged problem after 7 days. This beats grinding new problems.", tag: "LOG" },
      { text: "Explain your approach before you code — FAANG SWE interviewers score communication heavily", tag: "SOFT" },
    ]
  });

  // ── PROJECTS ──────────────────────────────────────────────
  const projectIdeas = [
    { name: "Distributed Key-Value Store", why: "Shows systems thinking — directly aligned with Google/Amazon SWE work", stack: "Go / Java + Redis" },
    { name: "Real-time Chat with WebSockets", why: "Tests concurrency and async understanding", stack: "Node.js + Socket.io + MongoDB" },
    { name: "URL Shortener with Analytics Dashboard", why: "Classic system design problem made real — great interview talking point", stack: "Spring Boot + PostgreSQL + Redis" },
    { name: "Rate Limiter Library (open source)", why: "Shows deep distributed systems understanding — publishable as OSS", stack: "Any language" },
  ];
  phases.push({
    id: 2, title: "Projects & Portfolio", icon: "🛠",
    priority: "HIGH", duration: "2–3 months",
    steps: [
      { text: "For FAANG SWE roles, aim for 3–4 strong backend projects with real engineering depth", tag: "TARGET" },
      { text: "Every project needs: problem it solves, architecture decisions, and setup guide in README", tag: "DOCS" },
      { text: "Add performance metrics: '10K req/sec', '40% latency reduction' — even if benchmarked locally", tag: "METRICS" },
      { text: "Put everything on GitHub with a clean commit history — active engineering signals matter to recruiters", tag: "SUGGEST" },
      { text: 'Build: "Distributed Key-Value Store" — Shows systems thinking aligned with Google/Amazon SWE work | Stack: Go / Java + Redis', tag: "SUGGEST" },
      { text: 'Build: "Real-time Chat with WebSockets" — Tests concurrency and async understanding | Stack: Node.js + Socket.io + MongoDB', tag: "SUGGEST" },
    ],
    projectIdeas,
  });

  // ── SYSTEM DESIGN ─────────────────────────────────────────
  phases.push({
    id: 3, title: "System Design (LLD + HLD)", icon: "🏗",
    priority: yoe >= 3 ? "CRITICAL" : "HIGH",
    duration: "2–3 months parallel with DSA",
    steps: [
      { text: "LLD first: Design Parking Lot, BookMyShow, Snake & Ladder with SOLID principles", tag: "LLD" },
      { text: "HLD order: URL Shortener → Instagram Feed → WhatsApp → Uber — build up complexity gradually", tag: "HLD" },
      { text: "Master these concepts: Load Balancing (L4 vs L7, round robin, consistent hashing), Caching (Redis, cache-aside vs write-through, eviction, invalidation), CDN (edge caching, static vs dynamic content), Message Queues and streams (Kafka, at-least-once vs exactly-once), DB Sharding and Replication (leader-follower, replication lag, failover).", tag: "CONCEPTS" },
      { text: "Know the theory behind the trade-offs: CAP theorem, consistency models (strong vs eventual), SQL vs NoSQL choice, idempotency, rate limiting, back-pressure.", tag: "THEORY" },
      { text: "Use one framework every time: clarify requirements → estimate scale (QPS, storage, bandwidth) → API design → data model → high-level design → deep-dive on the bottleneck → trade-offs and failure modes.", tag: "FRAMEWORK" },
      { text: "Explain trade-offs out loud: 'I chose X over Y because…, the cost is…, I would revisit if…'. There is rarely one right answer; interviewers score your reasoning.", tag: "TRADE-OFFS" },
      { text: "Practise back-of-envelope maths: 1M requests/day ≈ 12 QPS; 1 KB × 1B rows ≈ 1 TB; know powers of two and typical latencies (memory vs SSD vs network).", tag: "ESTIMATION" },
      { text: "Read: Alex Xu's 'System Design Interview' Vol 1 and 2. Go deeper later with 'Designing Data-Intensive Applications' (Martin Kleppmann), starting with the replication, partitioning and consistency chapters.", tag: "RESOURCE" },
      { text: "Practice explaining designs aloud in 45 min — same format as the actual FAANG design interview", tag: "PRACTICE" },
      ...(yoe >= 3 ? [{ text: "At your experience level, System Design is weighted ~50% of your FAANG SWE interview score", tag: "CRITICAL" }] : []),
    ]
  });

  // ── CS FUNDAMENTALS ───────────────────────────────────────
  phases.push({
    id: 4, title: "Core CS Fundamentals", icon: "📚",
    priority: "MEDIUM", duration: "4–6 weeks, run parallel",
    steps: [
      { text: "OS: Processes vs Threads, Deadlocks, Virtual Memory, CPU Scheduling algorithms", tag: "OS" },
      { text: "DBMS: Normalization, Indexing, Transactions, ACID properties, complex SQL queries", tag: "DBMS" },
      { text: "Networks: TCP/UDP, HTTP/HTTPS, DNS, REST vs GraphQL, TLS handshake basics", tag: "NETWORKS" },
      { text: "OOP: SOLID principles, Design Patterns — Factory, Observer, Singleton, Strategy", tag: "OOP" },
      { text: "Concurrency: Mutex, Semaphore, Thread-safety, Race conditions — tested at FAANG SWE level", tag: "CONCURRENCY" },
    ]
  });

  // ── OPEN SOURCE ───────────────────────────────────────────
  if (!isPro || yoe < 2) {
    phases.push({
      id: 5, title: "Open Source Contributions", icon: "🌐",
      priority: cgpa < 7.5 && !flags.includes("lc_strong") ? "HIGH" : "MEDIUM",
      duration: "Ongoing — start after first project is stable",
      steps: [
        { text: "Filter GitHub by 'good first issue' + your primary language. Start immediately, don't overthink.", tag: "START" },
        { text: "Target active mid-size projects — not abandoned repos, not Linux kernel", tag: "TARGET" },
        { text: "Document on resume: 'Contributed to XYZ (12K⭐) — 3 PRs merged, reduced build time by 15%'", tag: "DOCS" },
        { text: cgpa < 7.5 ? "OSS strongly compensates for lower CGPA — FAANG SWE recruiters notice real contributions" : "OSS adds credibility and initiative signal beyond coursework", tag: cgpa < 7.5 ? "IMPORTANT" : "BONUS" },
        { text: "Good targets: popular npm packages, Apache projects, CNCF repos, VS Code extensions", tag: "IDEAS" },
      ]
    });
  }


  // ── BACKEND ENGINEERING ──────────────────────────────────
  const nonProduct = flags.includes("non_product_co");
  phases.push({
    id: phases.length + 1, title: "Backend Engineering", icon: "🧩",
    priority: nonProduct ? "HIGH" : "MEDIUM",
    duration: "3–4 weeks, parallel with system design",
    steps: [
      { text: "REST API design: resources and verbs, status codes, pagination (cursor vs offset), versioning, idempotent PUT/DELETE and idempotency keys for POST, consistent error format.", tag: "REST" },
      { text: "SQL vs NoSQL: relational for transactions and joins; key-value, document, wide-column and graph stores for specific access patterns. Be able to justify the choice for a given system.", tag: "SQL VS NOSQL" },
      { text: "SQL depth: joins, GROUP BY, window functions, indexes (B-tree, composite, covering), reading EXPLAIN plans, isolation levels, N+1 queries, deadlocks.", tag: "SQL" },
      { text: "Auth and sessions: sessions vs JWT, access plus refresh tokens, OAuth 2.0 / OpenID Connect flow, password hashing (bcrypt/argon2), CSRF, XSS, SQL injection, CORS.", tag: "AUTH" },
      { text: "Rate limiting: token bucket, leaky bucket, fixed vs sliding window. Know where it lives (API gateway vs service) and how to do it across servers with Redis.", tag: "RATE LIMIT" },
      { text: "Caching in practice: Redis data types, TTLs, cache stampede, hot keys, and what happens when the cache is down.", tag: "CACHE" },
      { text: "Async work: background jobs, retries with exponential backoff, dead-letter queues, idempotent consumers, and the outbox pattern.", tag: "ASYNC" },
      { text: "Testing basics: unit vs integration vs end-to-end, the test pyramid, mocks vs fakes, testing edge cases and failures. Add real tests to at least one project.", tag: "TESTING" },
      { text: "Reliability basics: timeouts, retries, circuit breakers, graceful degradation, health checks, and writing logs you can actually search.", tag: "RELIABILITY" },
      { text: "Pick one backend stack (Java/Spring Boot, Go, Node, or Python/FastAPI) and know it deeply, including its concurrency model.", tag: "STACK" },
    ],
    projectIdeas: [
      { name: "Auth service with refresh tokens", why: "Covers hashing, JWT/refresh rotation and common attacks, and gives you a security story to tell", stack: "Any backend + PostgreSQL + Redis" },
      { name: "Rate-limited API gateway", why: "Combines rate limiting, caching and observability in one small system", stack: "Go / Node + Redis" },
      { name: "Job queue with retries and dead-letter queue", why: "Shows async design and failure handling that interviewers probe", stack: "Any backend + Redis / RabbitMQ / Kafka" },
    ],
    projectsLabel: "BACKEND PROJECT IDEAS",
  });

  // ── CLOUD + DEVOPS ───────────────────────────────────────
  phases.push({
    id: phases.length + 1, title: "Cloud + DevOps", icon: "☁️",
    priority: "LOW",
    duration: "2–3 weeks, after backend basics",
    steps: [
      { text: "Scope: SWE loops rarely test DevOps directly, but it shows up in system design answers and project deep-dives. You need working knowledge, not certifications.", tag: "SCOPE" },
      { text: "Docker: write a Dockerfile, understand images vs containers, layers, multi-stage builds, volumes, and docker-compose for app plus database.", tag: "DOCKER" },
      { text: "CI/CD: set up GitHub Actions to lint, test and build on every push, then deploy on merge. Know blue-green and canary deployments and rollbacks.", tag: "CI/CD" },
      { text: "Monitoring and logs: metrics (latency p50/p95/p99, error rate, saturation), structured logs, tracing, and alerting on symptoms, not causes.", tag: "OBSERVE" },
      { text: "Linux and networking: shell basics, processes, file permissions, ports and sockets, curl/ping/dig/netstat, what happens when you type a URL.", tag: "LINUX" },
      { text: "Cloud basics (AWS or Azure): compute (EC2 / VMs), object storage (S3 / Blob), managed databases, queues, load balancers, IAM and least privilege, regions and availability zones.", tag: "CLOUD" },
      { text: "Kubernetes in one paragraph: pods, deployments, services, autoscaling. Know why it exists; go deeper only if your target team needs it.", tag: "K8S" },
      { text: "Deploy one of your projects publicly with a CI pipeline and a README that shows the architecture. That is the proof, and it is a good interview story.", tag: "SHIP" },
    ],
  });

  // ── AI-ASSISTED CODING ROUND ─────────────────────────────
  // Formats here are changing quickly; this is a Dec 2026 snapshot from candidate
  // reports and press coverage. Re-check before each interview season.
  const dsaReady = flags.includes("lc_mid") || flags.includes("lc_strong");
  const aiRoundSteps = [];
  if (!dsaReady) {
    aiRoundSteps.push({ text: "Finish DSA basics first. AI makes weak fundamentals more visible, and the classic no-AI coding rounds still exist at every FAANG.", tag: "SEQUENCE" });
  }
  aiRoundSteps.push(
    { text: "What it is: a roughly 60-minute round where you work through a multi-part problem, often in an existing codebase, with an AI assistant available. You are judged on how you direct, check and explain the AI's work, not on the code alone.", tag: "FORMAT" },
    { text: "Ask your recruiter early: is AI allowed in each round, and which tool (a built-in assistant, Copilot in VS Code, or your own)? Formats differ by company and by team.", tag: "ASK" },
    { text: "Practice in a realistic setup: VS Code or CoderPad with an assistant on, a small repo with tests, and a problem that grows over three or four parts.", tag: "PRACTICE" },
    { text: "Read the existing files, tests and data before you prompt anything. Then hand the AI small, well-defined subtasks (boilerplate, a helper, a shell command) instead of asking it to solve everything.", tag: "METHOD" },
    { text: "Verify everything: run the tests, add your own edge cases, and be ready to explain why the code works, the trade-offs, and the time and space complexity.", tag: "VERIFY" },
    { text: "Think out loud: state your plan, say what you are delegating and why, and call it out when the AI is wrong. Interviewers are scoring your judgment, so make it audible.", tag: "NARRATE" },
  );
  if (isPro) {
    aiRoundSteps.push({ text: "Your day job helps here. Reading unfamiliar code, debugging and writing tests are what this round measures, so have a few real examples ready.", tag: "EDGE" });
  }
  aiRoundSteps.push({ text: "This is a snapshot of reported formats as of Dec 2026. Confirm with your recruiter before you prepare for a specific round.", tag: "NOTE" });

  phases.push({
    id: phases.length + 1, title: "AI-Assisted Coding Round", icon: "🤖",
    priority: dsaReady && (readiness.level === "READY" || readiness.level === "CLOSE") ? "HIGH" : dsaReady ? "MEDIUM" : "LOW",
    duration: dsaReady ? "2–3 weeks, alongside mocks" : "After DSA basics are solid",
    steps: aiRoundSteps,
    matrixLabel: "HOW EACH COMPANY HANDLES AI IN CODING ROUNDS (DEC 2026 SNAPSHOT)",
    matrix: [
      { company: "Meta", status: "AI-ASSISTED ROUND", detail: "Since Oct 2025, one of the two onsite coding rounds is a 60-minute AI-assisted round in CoderPad with a built-in assistant. The technical screen and the classic coding round stay AI-free. Reported as one classic plus one AI-assisted round at E6 and below, and a single AI-assisted coding round at E7+." },
      { company: "Google", status: "PILOT", detail: "Piloting a 'human-led, AI-assisted' format. From H2 2026 candidates may use an approved assistant (Gemini) in a new code comprehension round, where you analyze an existing codebase. Most product-team interviews are still reported as AI-free." },
      { company: "Microsoft", status: "SOME TEAMS", detail: "Classic coding rounds are AI-free. Some teams, reported mostly in AI-focused orgs, add an AI-assisted round in an IDE with an assistant such as Copilot. AI is allowed only when your round says so." },
      { company: "Amazon", status: "NO AI", detail: "Reported as keeping AI out of coding rounds. Prepare for classic DSA plus behavioral." },
      { company: "Apple", status: "NO AI", detail: "Reported as AI-prohibited in interviews." },
    ],
  });

  // ── GENAI & AI/ML PROJECTS ───────────────────────────────
  const genaiIdeasAll = [
    {
      name: "RAG Q&A Over Your Own Documents",
      why: "A staple of AI-engineer interviews. Shows chunking, embeddings, retrieval, and how you check that answers are grounded.",
      stack: "Python + FastAPI + pgvector or FAISS + any LLM API",
      examples: [
        { label: "pgvector/pgvector", url: "https://github.com/pgvector/pgvector", note: "vector search inside Postgres" },
        { label: "facebookresearch/faiss", url: "https://github.com/facebookresearch/faiss", note: "similarity search library" },
        { label: "run-llama/llama_index", url: "https://github.com/run-llama/llama_index", note: "RAG framework" },
        { label: "openai/openai-cookbook", url: "https://github.com/openai/openai-cookbook", note: "embedding and vector DB notebooks" },
      ],
    },
    {
      name: "GPT From Scratch (micrograd, minGPT, nanoGPT)",
      why: "Shows you understand transformers and training loops. Useful for ML fundamentals questions and from-scratch ML coding.",
      stack: "Python + PyTorch",
      examples: [
        { label: "karpathy/micrograd", url: "https://github.com/karpathy/micrograd", note: "tiny autograd engine" },
        { label: "karpathy/minGPT", url: "https://github.com/karpathy/minGPT", note: "minimal GPT in PyTorch" },
        { label: "karpathy/nanoGPT", url: "https://github.com/karpathy/nanoGPT", note: "train and fine-tune medium GPTs" },
      ],
    },
    {
      name: "Agentic RAG With Retrieval Grading",
      why: "Adds query rewriting, relevance grading and a fallback when retrieval fails. A strong talking point for agent design and evals.",
      stack: "Python + LangGraph + Chroma + FastAPI",
      examples: [
        { label: "myle30062004/langgraph-rag-agent", url: "https://github.com/myle30062004/langgraph-rag-agent", note: "community example: grading, grounding check, retries" },
        { label: "mrkouchaki/rag-langgraph-agent", url: "https://github.com/mrkouchaki/rag-langgraph-agent", note: "community example: tool routing, FastAPI, vLLM" },
        { label: "MohamedSaidSherif/LangGraph-Learning", url: "https://github.com/MohamedSaidSherif/LangGraph-Learning", note: "community example: agent patterns with local Ollama" },
      ],
    },
    {
      name: "Serve an LLM and Benchmark It",
      why: "Run a small open model behind an API, measure latency and throughput, then add batching or caching. Maps to serving and cost questions in AI system design.",
      stack: "llama.cpp or vLLM + FastAPI + a load-test script",
      examples: [
        { label: "vllm-project/vllm", url: "https://github.com/vllm-project/vllm", note: "high-throughput LLM serving engine" },
        { label: "ggml-org/llama.cpp", url: "https://github.com/ggml-org/llama.cpp", note: "LLM inference in C/C++ with a server" },
      ],
    },
  ];
  // Beginners start with two projects; stronger profiles and professionals get all four.
  const genaiIdeas = dsaReady || isPro ? genaiIdeasAll : genaiIdeasAll.slice(0, 2);

  phases.push({
    id: phases.length + 1, title: "GenAI & AI/ML Projects", icon: "🧠",
    priority: readiness.level === "START" || readiness.level === "BUILDING" ? "LOW" : "MEDIUM",
    duration: "3–4 weeks per project, after DSA basics",
    steps: [
      { text: "Scope check: a standard SWE loop does not need all of this. Learn the basics, build one project well, and go deeper only if you are aiming at an AI team or an AI-heavy product.", tag: "SCOPE" },
      { text: "LLM APIs: call a hosted model, stream responses, get structured JSON output, handle retries and rate limits, and track token cost per request.", tag: "LLM" },
      { text: "RAG basics: chunking, embeddings, vector search, and how you would measure whether retrieval is finding the right text.", tag: "RAG" },
      { text: "Prompt engineering: system prompts, few-shot examples, and testing prompts against a fixed set of cases instead of by feel.", tag: "PROMPTS" },
      { text: "Using AI to code: this is the skill the AI-assisted round tests. Build one project below with an assistant, then explain every line you kept.", tag: "AI CODING" },
      { text: "Responsible AI use: know what happens when the model is wrong. Say how you would catch bad answers (evals, grounding checks, human review) and what data you would never send to a model.", tag: "RESPONSIBLE" },
      { text: "AI system design: work out tokens and cost early, and say how you would notice wrong answers. Prompts candidates report: an AI chatbot, document Q&A with RAG, an AI coding agent, a voice assistant.", tag: "AI DESIGN" },
      { text: "Loops for AI-engineer roles are reported to cover ML and LLM fundamentals, applied ML, LLM and RAG engineering, coding, AI system design and behavioral. Microsoft AI-engineer loops are reported to add from-scratch ML coding and a project deep dive.", tag: "LOOP" },
    ],
    projectsLabel: "SUGGESTED AI/ML PROJECTS + GITHUB EXAMPLES",
    projectIdeas: genaiIdeas,
  });


  // ── BEHAVIOURAL ──────────────────────────────────────────
  const behavSteps = [
    { text: "Every FAANG loop has behavioural questions and they can reject you on their own. At Amazon they carry roughly half the weight in each round. Prepare them like DSA.", tag: "WHY" },
    { text: "Build a bank of 5–6 STAR stories (Situation, Task, Action, Result). Each story should be reusable for 3–4 different questions.", tag: "STORIES" },
    { text: "Put numbers in every story: users affected, latency cut, hours saved, revenue, team size, deadline. 'Reduced p99 latency from 800 ms to 200 ms' beats 'improved performance'.", tag: "NUMBERS" },
    { text: "Cover these themes: a conflict with a teammate or manager, a failure and what you changed afterwards, a tight deadline or tough trade-off, taking initiative beyond your task, handling ambiguity, mentoring or helping someone, and a time you disagreed and committed.", tag: "THEMES" },
    { text: "Failure story rule: pick a real failure with a clear lesson and a concrete change you made. Never use a fake weakness like 'I work too hard'.", tag: "FAILURE" },
    { text: "Use 'I', not 'we'. Interviewers score your contribution. Spend about 60% of the answer on Action and give a measurable Result.", tag: "OWNERSHIP" },
    { text: "'Why this company?' needs a specific answer: a product you use, an engineering blog post or talk you read, a team's problem you want to work on. Prepare one per company.", tag: "WHY US" },
    { text: "Write each story down in 6–8 bullet points, then practise it aloud for 2–3 minutes. Record yourself and cut anything that does not change the outcome.", tag: "REHEARSE" },
    { text: "Prepare 3–4 questions to ask the interviewer about their team, on-call, how decisions get made, and what success looks like in 6 months. Avoid salary or perks questions in the loop.", tag: "ASK BACK" },
    ...(isPro ? [
      { text: `With ${yoe || "your"} years of experience, expect questions on scope and impact: a project you led end-to-end, a technical decision you drove, how you handled production incidents, and how you influenced without authority.`, tag: "SCOPE" },
    ] : [
      { text: "No work experience yet? Use internship, college project, hackathon, club or open-source stories. Show ownership, teamwork and learning from mistakes.", tag: "STUDENT" },
    ]),
    { text: "Note: question styles and weighting change by team and interviewer. Ask your recruiter what each round covers.", tag: "NOTE" },
  ];
  phases.push({
    id: phases.length + 1, title: "Behavioural Rounds & STAR Stories", icon: "💬",
    priority: isPro || readiness.level === "READY" || readiness.level === "CLOSE" ? "HIGH" : "MEDIUM",
    duration: "2 weeks to build stories, then keep rehearsing",
    steps: behavSteps,
    matrixLabel: "WHAT EACH COMPANY LOOKS FOR (PUBLIC GUIDANCE, VERIFY WITH YOUR RECRUITER)",
    matrix: [
      { company: "Amazon", status: "LEADERSHIP PRINCIPLES", detail: "Stories are mapped to the Leadership Principles (Customer Obsession, Ownership, Dive Deep, Bias for Action, Deliver Results and others). Prepare 2 stories per principle cluster. A 'Bar Raiser' interviewer is common." },
      { company: "Google", status: "GOOGLEYNESS", detail: "Probes how you handle ambiguity, collaborate, show humility and take initiative. Expect open-ended 'tell me about a time' questions plus a hiring-committee review." },
      { company: "Meta", status: "IMPACT + SPEED", detail: "Behavioural round focuses on impact, conflict resolution, how you move fast, and how you give and receive feedback. Be ready with metrics." },
      { company: "Microsoft", status: "GROWTH MINDSET", detail: "Looks for learning from failure, collaboration across teams, and customer focus. A final 'as-appropriate' round with a senior manager is common." },
      { company: "Apple", status: "CRAFT + SECRECY", detail: "Team-specific loops with deep dives into past work, attention to detail and passion for the product. Expect many conversations with the future team." },
    ],
  });

  // ── JOB STRATEGY ─────────────────────────────────────────
  const jobSteps = [];
  if (!isPro) {
    if (readiness.level === "START" || readiness.level === "BUILDING") {
      jobSteps.push({ text: "Don't target FAANG SWE directly yet — get a product company SWE role as your bridge", tag: "STRATEGY" });
      jobSteps.push({ text: "Bridge targets: Razorpay, Groww, Zepto, Juspay, BrowserStack — excellent SWE engineering culture", tag: "TARGETS" });
      jobSteps.push({ text: "1–2 years at a product company fundamentally changes how you reason about real systems", tag: "WHY" });
    } else {
      jobSteps.push({ text: `You are at ${readiness.label} stage — estimated ${readiness.months} to be FAANG SWE-ready with focused prep`, tag: "TIMELINE" });
    }
    jobSteps.push({ text: "Apply for SWE internships aggressively — a FAANG internship converts to full-time PPO 60%+ of the time", tag: "INTERN" });
  }
  if (isPro && flags.includes("non_product_co")) {
    jobSteps.push({ text: "Priority #1: Move to a product company SWE role first — service company → FAANG is a significantly harder jump", tag: "URGENT" });
    jobSteps.push({ text: "SWE bridge targets: Adobe, Atlassian, Salesforce India, Oracle — solid stepping stones to FAANG", tag: "BRIDGE" });
  }
  if (isPro && flags.includes("product_co")) {
    jobSteps.push({ text: `You're already at a product company — great foundation. Your ${yoe} YOE is a real asset. Start FAANG apps once DSA + System Design are solid.`, tag: "TIMELINE" });
  }
  jobSteps.push({ text: "Never cold-ask for a referral. Engage genuinely with FAANG SWEs for 3–4 weeks, then ask for a 15-min coffee chat. Impressions lead to referrals.", tag: "SMART" });
  jobSteps.push({ text: "Apply directly on company careers pages in parallel — don't rely only on referrals", tag: "APPLY" });
  jobSteps.push({ text: "Typical loop: recruiter call → online assessment or phone screen (1–2 coding rounds) → virtual onsite of 3–5 rounds (2 coding, 1 system design for experienced hires, 1 behavioural) → hiring committee → offer. The whole process often takes 4–8 weeks.", tag: "LOOP FORMAT" });
  jobSteps.push({ text: "Resume: one page for under 8 years. Each bullet follows 'did X, measured by Y, using Z'. Lead with impact numbers, keep projects to the strongest 2–3, and tailor keywords to the job description.", tag: "RESUME" });
  jobSteps.push({ text: isPro && yoe >= 3 ? `At ${yoe} years you will usually be considered for the mid level (for example Amazon SDE II, Google L4, Microsoft 61/62, Meta E4/E5). Level decides pay and the weight of system design, so confirm the target level with the recruiter.` : "Early-career roles map to Amazon SDE I, Google L3, Microsoft 59/60 and Meta E3. Apply to the new-grad or early-career track and ask for the correct level.", tag: "LEVEL" });
  jobSteps.push({ text: "Interview timing: run applications in a 2–3 week window so offers arrive together and you can compare. Interview with your 'practice' companies first and your top choice last.", tag: "TIMING" });
  jobSteps.push({ text: "Offers: total compensation is base + bonus + stock (RSUs vest over 3–4 years, schedules differ by company). Negotiate with a competing offer or a clear market data point, be polite, and ask in writing. Counter-asking rarely loses a good offer.", tag: "NEGOTIATE" });
  jobSteps.push({ text: isPro ? "Weekly routine: weekdays 1.5–2 hours (one DSA topic plus one design or behavioural block), weekends 5–6 hours (one mock, one design walkthrough, one review of your mistake log)." : "Weekly routine: weekdays 2–3 hours (DSA first, then CS fundamentals), weekends 5–6 hours (one mock, one project session, one review of your mistake log). Protect one rest day.", tag: "SCHEDULE" });
  jobSteps.push({ text: "If you get rejected: ask for feedback, log what went wrong, and note the reapply window. Most FAANG companies let you reapply after 6–12 months.", tag: "REAPPLY" });

  phases.push({
    id: phases.length + 1, title: "Job Search Strategy", icon: "🎯",
    priority: readiness.level === "READY" ? "CRITICAL" : "LOW",
    duration: readiness.level === "READY" ? "Start now" : "Plan for later — build skills first",
    steps: jobSteps,
  });

  // ── MOCK INTERVIEWS ───────────────────────────────────────
  phases.push({
    id: phases.length + 1, title: "Mock Interviews", icon: "🎤",
    priority: readiness.level === "READY" || readiness.level === "CLOSE" ? "CRITICAL" : "MEDIUM",
    duration: "Intensive 4–6 weeks before applying",
    steps: [
      { text: "Do 30+ mocks minimum. Talking while solving is completely different from silent LeetCode.", tag: "VOLUME" },
      { text: "Platforms: Pramp (free), Interviewing.io, or find a prep buddy from your network", tag: "PLATFORM" },
      { text: "Record yourself. Watch back. Catch filler words, long pauses, weak explanations.", tag: "REVIEW" },
      { text: "After each mock: write what went wrong → fix it before the next session. Iterate.", tag: "ITERATE" },
      { text: "Mix the mocks: about 60% coding, 25% system design (or LLD for early career), 15% behavioural. Do at least 3 full back-to-back sessions to build stamina for the real loop.", tag: "MIX" },
      { text: "Practise with a scorecard: problem solving, code quality, communication, testing, trade-offs. Ask your partner to score each from 1–4 and explain the lowest.", tag: "SCORECARD" },
      { text: "Do a few mocks with AI allowed and a few without, so you handle both round types.", tag: "AI ROUND" },
      { text: "Connect with FAANG SWEs on LinkedIn for mock interviews — many say yes if asked respectfully", tag: "NETWORK" },
    ]
  });

  return phases;
}

// ─── RESUME PARSER ────────────────────────────────────────────────────────────

async function parseResumeWithGemini(base64Data, mediaType) {
  const response = await fetch("/api/parse-resume", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      base64Data,
      mediaType,
    }),
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || "Failed to parse resume with Gemini");
  }
  return await response.json();
}

// ─── PDF DOWNLOAD ─────────────────────────────────────────────────────────────

function downloadPDF(data, result) {
  const { readiness, phases } = result;
  const isPro = data.role === "professional";
  const maxScore = isPro ? 105 : 95;
  const pct = Math.min(100, Math.round((result.score / maxScore) * 100));

  const priorityColors = {
    CRITICAL: "#dc2626", HIGH: "#ea580c", MEDIUM: "#ca8a04", POLISH: "#16a34a", LOW: "#7c3aed"
  };

  const phaseHTML = phases.map((ph, i) => `
    <div class="phase">
      <div class="phase-header">
        <span class="phase-icon">${ph.icon}</span>
        <div class="phase-title-wrap">
          <span class="phase-title">Phase ${i+1}: ${ph.title}</span>
          <span class="priority-badge" style="background:${(priorityColors[ph.priority]||"#555")}22;color:${priorityColors[ph.priority]||"#555"};border:1px solid ${priorityColors[ph.priority]||"#555"}55">${ph.priority}</span>
        </div>
        <span class="phase-duration">⏱ ${ph.duration}</span>
      </div>
      <div class="phase-steps">
        ${ph.steps.map(s => `
          <div class="step">
            <span class="step-arrow">›</span>
            <span class="step-tag">${s.tag}</span>
            <span class="step-text">${s.text}</span>
          </div>
        `).join("")}
        ${ph.matrix ? `
          <div class="projects-section">
            <div class="projects-label">${ph.matrixLabel}</div>
            ${ph.matrix.map(m => `
              <div class="project-card">
                <div class="project-name">${m.company} <span class="step-tag">${m.status}</span></div>
                <div class="project-why">${m.detail}</div>
              </div>
            `).join("")}
          </div>
        ` : ""}
        ${ph.projectIdeas ? `
          <div class="projects-section">
            <div class="projects-label">${ph.projectsLabel || "SUGGESTED PROJECTS"}</div>
            ${ph.projectIdeas.map(p => `
              <div class="project-card">
                <div class="project-name">${p.name}</div>
                <div class="project-why">${p.why}</div>
                <div class="project-stack">Stack: ${p.stack}</div>
                ${p.examples ? `
                  <div class="project-examples">
                    ${p.examples.map(ex => `<div><a href="${ex.url}">${ex.label}</a> · ${ex.note}</div>`).join("")}
                  </div>
                ` : ""}
              </div>
            `).join("")}
          </div>
        ` : ""}
      </div>
    </div>
  `).join("");

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>FAANG SWE Roadmap — ${data.college || "My Roadmap"}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; color: #1a1a2e; font-size: 13px; line-height: 1.5; }
  .page { max-width: 780px; margin: 0 auto; padding: 36px 40px; }

  /* Header */
  .header { border-bottom: 3px solid #7c6dfa; padding-bottom: 20px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
  .header-left h1 { font-size: 22px; font-weight: 800; color: #1a1a2e; }
  .header-left .sub { font-size: 11px; color: #7c6dfa; letter-spacing: 0.12em; text-transform: uppercase; margin-top: 3px; }
  .header-right { text-align: right; font-size: 11px; color: #888; }

  /* Profile card */
  .profile-card { background: #f8f7ff; border: 1.5px solid #e0dcff; border-radius: 10px; padding: 18px 20px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
  .profile-left h2 { font-size: 20px; font-weight: 800; margin-bottom: 3px; }
  .profile-left p { font-size: 12px; color: #555; }
  .profile-right { text-align: right; }
  .score-num { font-size: 40px; font-weight: 800; line-height: 1; }
  .score-label { font-size: 10px; color: #888; }
  .timeline { font-size: 11px; font-weight: 600; margin-top: 3px; }
  .progress-bar-bg { background: #e8e4ff; border-radius: 4px; height: 6px; margin-top: 12px; }
  .progress-bar-fill { height: 6px; border-radius: 4px; }

  /* Stats */
  .stats { display: flex; gap: 12px; margin-bottom: 20px; }
  .stat { flex: 1; background: #f8f7ff; border: 1px solid #e0dcff; border-radius: 8px; padding: 10px 12px; text-align: center; }
  .stat-val { font-size: 20px; font-weight: 800; color: #1a1a2e; }
  .stat-label { font-size: 10px; color: #888; }
  .stat-unit { font-size: 10px; color: #7c6dfa; }

  /* SWE note */
  .swe-note { background: #f0eeff; border: 1px solid #c4b8ff; border-radius: 8px; padding: 10px 14px; margin-bottom: 20px; font-size: 12px; color: #4a3f8a; }

  /* Phases */
  .section-label { font-size: 10px; letter-spacing: 0.15em; color: #888; text-transform: uppercase; margin-bottom: 10px; font-weight: 700; }
  .phase { border: 1px solid #e0dcff; border-radius: 8px; margin-bottom: 12px; overflow: hidden; break-inside: avoid; }
  .phase-header { background: #f4f2ff; padding: 11px 14px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .phase-icon { font-size: 16px; }
  .phase-title-wrap { display: flex; align-items: center; gap: 8px; flex: 1; }
  .phase-title { font-weight: 700; font-size: 13px; color: #1a1a2e; }
  .priority-badge { font-size: 8px; font-weight: 800; letter-spacing: 0.15em; padding: 2px 6px; border-radius: 3px; }
  .phase-duration { font-size: 10px; color: #888; width: 100%; margin-top: 2px; padding-left: 26px; }
  .phase-steps { padding: 12px 14px; display: flex; flex-direction: column; gap: 7px; }
  .step { display: flex; align-items: flex-start; gap: 7px; }
  .step-arrow { color: #7c6dfa; font-size: 14px; flex-shrink: 0; margin-top: -1px; }
  .step-tag { font-size: 8px; font-weight: 700; letter-spacing: 0.08em; padding: 2px 5px; border-radius: 3px; background: #f0eeff; color: #7c6dfa; border: 1px solid #c4b8ff; white-space: nowrap; flex-shrink: 0; margin-top: 1px; }
  .step-text { font-size: 11.5px; color: #333; line-height: 1.5; }

  /* Projects */
  .projects-section { margin-top: 10px; border-top: 1px dashed #e0dcff; padding-top: 10px; }
  .projects-label { font-size: 9px; letter-spacing: 0.12em; color: #888; margin-bottom: 7px; font-weight: 700; }
  .project-card { background: #faf9ff; border: 1px solid #e8e4ff; border-radius: 6px; padding: 8px 10px; margin-bottom: 6px; }
  .project-name { font-weight: 700; font-size: 11px; color: #1a1a2e; }
  .project-why { font-size: 10px; color: #666; margin-top: 2px; }
  .project-stack { font-size: 10px; color: #7c6dfa; margin-top: 3px; font-family: monospace; }
  .project-examples { margin-top: 5px; font-size: 10px; color: #666; line-height: 1.5; }
  .project-examples a { color: #7c6dfa; font-weight: 700; text-decoration: none; font-family: monospace; }

  /* Footer */
  .footer { border-top: 1px solid #e0dcff; margin-top: 24px; padding-top: 14px; text-align: center; font-size: 11px; color: #888; }
  .footer strong { color: #7c6dfa; }

  @media print {
    body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    .page { padding: 20px 24px; }
    .phase { break-inside: avoid; }
  }
</style>
</head>
<body>
<div class="page">

  <div class="header">
    <div class="header-left">
      <h1>Tier 3 → FAANG · SWE Roadmap</h1>
      <div class="sub">Software Engineer Roles · Personalized Plan</div>
    </div>
    <div class="header-right">
      Generated by Nupur's FAANG Guide<br>
      SDE2 @ Microsoft · NIT Uttarakhand → Amazon → Microsoft
    </div>
  </div>

  <div class="profile-card">
    <div class="profile-left">
      <h2 style="color:${readiness.color}">${readiness.label}</h2>
      <p>${isPro ? `${data.company || "Working Professional"} · ${data.yoe || "?"} YOE` : `${data.college || "Student"}`}</p>
      <p style="margin-top:4px">Target: <strong style="color:${readiness.color}">FAANG SWE roles</strong></p>
    </div>
    <div class="profile-right">
      <div class="score-num" style="color:${readiness.color}">${pct}</div>
      <div class="score-label">/ 100 profile score</div>
      <div class="timeline" style="color:${readiness.color}">${readiness.months} to ready</div>
    </div>
  </div>
  <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%;background:${readiness.color}"></div></div>
  <div style="height:16px"></div>

  <div class="stats">
    <div class="stat"><div class="stat-val">${data.leetcode||"0"}</div><div class="stat-label">LeetCode</div><div class="stat-unit">solved</div></div>
    <div class="stat"><div class="stat-val">${isPro ? (data.yoe||"0")+"yr" : (data.internships ? "✓" : "—")}</div><div class="stat-label">${isPro ? "Experience" : "Internships"}</div><div class="stat-unit">${isPro ? (data.company||"professional") : (data.internships||"none yet")}</div></div>
    <div class="stat"><div class="stat-val">${data.cgpa||"—"}</div><div class="stat-label">CGPA</div><div class="stat-unit">out of 10</div></div>
  </div>

  <div class="swe-note">
    💡 This roadmap is specifically for <strong>Software Engineer (SWE) roles</strong> — covering DSA, system design, and backend engineering. Not for PM, data science, or design tracks.
  </div>

  <div class="section-label">Your Roadmap — ${phases.length} Phases</div>
  ${phaseHTML}

  <div class="footer">
    Built by <strong>Nupur</strong> · SDE2 @ Microsoft · NIT Uttarakhand → Amazon → Microsoft<br>
    <span style="font-size:10px">This is the path I took. You can do it too.</span><br><br>
    <span style="font-size:11px;color:#7c6dfa">Want 1:1 mentorship, resume reviews, or mock interviews?</span><br>
    <a href="https://topmate.io/nupurmunda" style="color:#7c6dfa;font-weight:700;font-size:12px">topmate.io/nupurmunda</a>
  </div>

</div>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank");
  if (win) {
    win.onload = () => {
      setTimeout(() => { win.print(); }, 400);
    };
  }
}

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────

const C = {
  bg: "#08080f", card: "#0f0f1a", border: "#1a1a2e",
  accent: "#7c6dfa", accentDim: "#7c6dfa18",
  text: "#eaeaf5", muted: "#636380",
};

const TAG_COLORS = {
  START:"#00e5a0",ORDER:"#00c2ff",HABIT:"#00e5a0",GAP:"#ff4757",
  FOCUS:"#00c2ff",SKILL:"#f5c518","LEVEL UP":"#f5c518",SIMULATE:"#ff8c42",
  TARGETED:"#9d8dff",QUALITY:"#00e5a0",REVIEW:"#f5c518",MOCK:"#ff8c42",
  SOFT:"#c3a6ff",SUGGEST:"#9d8dff",DOCS:"#c3a6ff",
  METRICS:"#ffd6a5",URGENT:"#ff4757",LLD:"#ff8c42",
  HLD:"#00c2ff",CONCEPTS:"#f5c518",RESOURCE:"#a8e6cf",PRACTICE:"#9d8dff",
  CRITICAL:"#ff4757",OS:"#ffd6a5",DBMS:"#a8e6cf",NETWORKS:"#9d8dff",
  OOP:"#c3a6ff",CONCURRENCY:"#ff4757",TARGET:"#f5c518",IMPORTANT:"#ff8c42",
  BONUS:"#00e5a0",IDEAS:"#c3a6ff",STRATEGY:"#00c2ff",TARGETS:"#00e5a0",
  WHY:"#c3a6ff",INTERN:"#ffd6a5",TIMELINE:"#00e5a0",
  NETWORK:"#9d8dff",SMART:"#f5c518",APPLY:"#00e5a0",BRIDGE:"#ff8c42",
  VOLUME:"#ff4757",PLATFORM:"#9d8dff",ITERATE:"#00e5a0",
  SEQUENCE:"#ff8c42",FORMAT:"#00c2ff",ASK:"#f5c518",METHOD:"#9d8dff",VERIFY:"#00e5a0",
  NARRATE:"#c3a6ff",EDGE:"#00e5a0",NOTE:"#636380",SCOPE:"#f5c518",LLM:"#00c2ff",
  RAG:"#a8e6cf",PROMPTS:"#c3a6ff","AI CODING":"#9d8dff",RESPONSIBLE:"#ffd6a5",
  "AI DESIGN":"#ff8c42",LOOP:"#00c2ff",
  PATTERNS:"#00c2ff","BINARY SEARCH":"#f5c518",DP:"#ff8c42",ROUTINE:"#00e5a0",OA:"#ff4757",LOG:"#c3a6ff",
  THEORY:"#f5c518",FRAMEWORK:"#00c2ff","TRADE-OFFS":"#ff8c42",ESTIMATION:"#a8e6cf",
  REST:"#00c2ff","SQL VS NOSQL":"#f5c518",SQL:"#a8e6cf",AUTH:"#ff4757","RATE LIMIT":"#ff8c42",CACHE:"#ffd6a5",ASYNC:"#9d8dff",TESTING:"#00e5a0",RELIABILITY:"#ff8c42",STACK:"#c3a6ff",
  DOCKER:"#00c2ff","CI/CD":"#00e5a0",OBSERVE:"#f5c518",LINUX:"#ffd6a5",CLOUD:"#9d8dff",K8S:"#c3a6ff",SHIP:"#00e5a0",
  STORIES:"#00e5a0",NUMBERS:"#f5c518",THEMES:"#00c2ff",FAILURE:"#ff4757",OWNERSHIP:"#ff8c42","WHY US":"#c3a6ff",REHEARSE:"#9d8dff","ASK BACK":"#a8e6cf",STUDENT:"#00e5a0",
  "LEADERSHIP PRINCIPLES":"#ff8c42",GOOGLEYNESS:"#00c2ff","IMPACT + SPEED":"#00e5a0","GROWTH MINDSET":"#9d8dff","CRAFT + SECRECY":"#f5c518",
  "LOOP FORMAT":"#00c2ff",RESUME:"#c3a6ff",LEVEL:"#f5c518",TIMING:"#ffd6a5",NEGOTIATE:"#00e5a0",SCHEDULE:"#9d8dff",REAPPLY:"#ff8c42",
  MIX:"#00c2ff",SCORECARD:"#f5c518","AI ROUND":"#9d8dff",
  "AI-ASSISTED ROUND":"#00e5a0",PILOT:"#f5c518","SOME TEAMS":"#f5c518","NO AI":"#ff4757",
};

function Tag({ label }) {
  const color = TAG_COLORS[label] || "#636380";
  return (
    <span style={{
      fontSize:"9px",fontWeight:700,letterSpacing:"0.1em",padding:"2px 6px",
      borderRadius:"3px",flexShrink:0,background:color+"18",color,
      border:`1px solid ${color}35`,whiteSpace:"nowrap",fontFamily:"'JetBrains Mono',monospace",
    }}>{label}</span>
  );
}

function PBadge({ p }) {
  const m = { CRITICAL:"#ff4757",HIGH:"#ff8c42",MEDIUM:"#f5c518",POLISH:"#00e5a0",LOW:"#7c6dfa" };
  const c = m[p] || "#636380";
  return (
    <span style={{
      fontSize:"8px",fontWeight:800,letterSpacing:"0.18em",padding:"2px 7px",
      borderRadius:"2px",background:c+"18",color:c,border:`1px solid ${c}55`,
      fontFamily:"'JetBrains Mono',monospace",
    }}>{p}</span>
  );
}

function PhaseCard({ phase, index }) {
  const [open, setOpen] = useState(true);
  return (
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:"10px",overflow:"hidden"}}>
      <div onClick={()=>setOpen(o=>!o)} style={{
        display:"flex",alignItems:"center",gap:"12px",padding:"14px 18px",cursor:"pointer",
        background:open?"#12121f":"transparent",borderBottom:open?`1px solid ${C.border}`:"none",
      }}>
        <span style={{fontSize:"18px",flexShrink:0}}>{phase.icon}</span>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap",marginBottom:"3px"}}>
            <span style={{fontWeight:700,fontSize:"14px",color:C.text}}>Phase {index+1}: {phase.title}</span>
            <PBadge p={phase.priority} />
          </div>
          <div style={{fontSize:"11px",color:C.muted}}>⏱ {phase.duration}</div>
        </div>
        <span style={{color:C.muted,fontSize:"11px",flexShrink:0}}>{open?"▲":"▼"}</span>
      </div>
      {open && (
        <div style={{padding:"14px 18px",display:"flex",flexDirection:"column",gap:"9px"}}>
          {phase.steps.map((s,i) => (
            <div key={i} style={{display:"flex",alignItems:"flex-start",gap:"8px"}}>
              <span style={{color:C.accent,fontSize:"13px",flexShrink:0,marginTop:"1px"}}>›</span>
              <Tag label={s.tag} />
              <span style={{fontSize:"12px",color:"#bbbbd0",lineHeight:1.55}}>{s.text}</span>
            </div>
          ))}
          {phase.matrix && (
            <div style={{marginTop:"6px"}}>
              <div style={{fontSize:"10px",color:C.muted,letterSpacing:"0.12em",marginBottom:"8px",fontFamily:"'JetBrains Mono',monospace"}}>{phase.matrixLabel}</div>
              <div style={{display:"flex",flexDirection:"column",gap:"7px"}}>
                {phase.matrix.map((m,i) => (
                  <div key={i} style={{background:"#0a0a15",border:`1px solid ${C.border}`,borderRadius:"7px",padding:"9px 13px"}}>
                    <div style={{display:"flex",alignItems:"center",gap:"8px",flexWrap:"wrap"}}>
                      <span style={{fontWeight:700,fontSize:"12px",color:C.text}}>{m.company}</span>
                      <Tag label={m.status} />
                    </div>
                    <div style={{fontSize:"11px",color:C.muted,marginTop:"4px",lineHeight:1.55}}>{m.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {phase.projectIdeas && (
            <div style={{marginTop:"6px"}}>
              <div style={{fontSize:"10px",color:C.muted,letterSpacing:"0.12em",marginBottom:"8px",fontFamily:"'JetBrains Mono',monospace"}}>{phase.projectsLabel || "SUGGESTED SWE PROJECTS"}</div>
              <div style={{display:"flex",flexDirection:"column",gap:"7px"}}>
                {phase.projectIdeas.map((p,i) => (
                  <div key={i} style={{background:"#0a0a15",border:`1px solid ${C.border}`,borderRadius:"7px",padding:"9px 13px"}}>
                    <div style={{fontWeight:700,fontSize:"12px",color:C.text}}>{p.name}</div>
                    <div style={{fontSize:"11px",color:C.muted,marginTop:"2px"}}>{p.why}</div>
                    <div style={{fontSize:"10px",color:C.accent,marginTop:"3px",fontFamily:"'JetBrains Mono',monospace"}}>Stack: {p.stack}</div>
                    {p.examples && (
                      <div style={{marginTop:"6px",display:"flex",flexDirection:"column",gap:"3px"}}>
                        <div style={{fontSize:"9px",color:C.muted,letterSpacing:"0.1em",fontFamily:"'JetBrains Mono',monospace"}}>GITHUB EXAMPLES</div>
                        {p.examples.map((ex,j) => (
                          <div key={j} style={{fontSize:"11px",lineHeight:1.5}}>
                            <a href={ex.url} target="_blank" rel="noopener noreferrer" style={{color:C.accent,fontWeight:600,textDecoration:"none",fontFamily:"'JetBrains Mono',monospace"}}>{ex.label}</a>
                            <span style={{color:C.muted}}> · {ex.note}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type="text", note }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{display:"flex",flexDirection:"column",gap:"5px"}}>
      <label style={{fontSize:"10px",fontWeight:700,color:C.muted,letterSpacing:"0.12em",fontFamily:"'JetBrains Mono',monospace"}}>{label}</label>
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
        onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
        style={{
          background:"#0a0a15",border:`1px solid ${focused?C.accent:C.border}`,borderRadius:"7px",
          padding:"9px 13px",color:C.text,fontSize:"13px",outline:"none",
          fontFamily:"'Space Grotesk',sans-serif",transition:"border-color 0.18s",
          width:"100%",boxSizing:"border-box",
        }}
      />
      {note && <div style={{fontSize:"10px",color:C.muted}}>{note}</div>}
    </div>
  );
}

function Sel({ label, value, onChange, options }) {
  return (
    <div style={{display:"flex",flexDirection:"column",gap:"5px"}}>
      <label style={{fontSize:"10px",fontWeight:700,color:C.muted,letterSpacing:"0.12em",fontFamily:"'JetBrains Mono',monospace"}}>{label}</label>
      <select value={value} onChange={e=>onChange(e.target.value)}
        style={{
          background:"#0a0a15",border:`1px solid ${C.border}`,borderRadius:"7px",
          padding:"9px 13px",color:C.text,fontSize:"13px",outline:"none",
          fontFamily:"'Space Grotesk',sans-serif",cursor:"pointer",width:"100%",boxSizing:"border-box",
        }}>
        {options.map(o=><option key={o.value} value={o.value} style={{background:"#0a0a15"}}>{o.label}</option>)}
      </select>
    </div>
  );
}

function ResumeUpload({ onParsed }) {
  const [state, setState] = useState("idle");
  const [fileName, setFileName] = useState("");
  const fileRef = useRef();

  const [isLimitReached, setIsLimitReached] = useState(() => {
    try {
      const lastParse = localStorage.getItem("last_resume_parse_time");
      if (lastParse) {
        const diff = Date.now() - parseInt(lastParse, 10);
        return diff < 24 * 60 * 60 * 1000;
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  });

  async function handleFile(file) {
    if (!file || isLimitReached) return;
    setFileName(file.name);
    setState("parsing");
    try {
      const base64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result.split(",")[1]);
        r.onerror = () => rej();
        r.readAsDataURL(file);
      });
      const mediaType = file.type === "application/pdf" ? "application/pdf" : "image/jpeg";
      const parsed = await parseResumeWithGemini(base64, mediaType);
      
      try {
        localStorage.setItem("last_resume_parse_time", Date.now().toString());
        setIsLimitReached(true);
      } catch (e) {
        console.error(e);
      }

      setState("done");
      onParsed(parsed);
    } catch { setState("error"); }
  }

  const ui = isLimitReached ? {
    icon: "🚫",
    text: "Daily limit reached (1 scan/day)",
    sub: "Free daily scan used · Please enter details manually below",
    color: "#ff8c42"
  } : {
    idle:    { icon:"📄", text:"Upload resume to auto-fill fields", sub:"PDF or image · optional", color:C.muted },
    parsing: { icon:"⏳", text:"Reading your resume...", sub:"Gemini is extracting your details", color:C.accent },
    done:    { icon:"✅", text:`Prefilled from ${fileName}`, sub:"Review and edit any field below", color:"#00e5a0" },
    error:   { icon:"⚠️", text:"Couldn't parse resume", sub:"Fill the form manually below", color:"#ff8c42" },
  }[state];

  const isDisabled = isLimitReached || state === "parsing";

  return (
    <div
      onClick={()=>!isDisabled&&fileRef.current?.click()}
      onDragOver={e=>e.preventDefault()}
      onDrop={e=>{e.preventDefault();if(!isDisabled){handleFile(e.dataTransfer.files[0]);}}}
      style={{
        border:`1.5px dashed ${isLimitReached?"#ff8c4233":state==="done"?"#00e5a040":state==="parsing"?C.accent+"55":C.border}`,
        borderRadius:"10px",padding:"18px 20px",cursor:isDisabled?"default":"pointer",
        background:isLimitReached?"#ff8c4205":state==="done"?"#00e5a006":state==="parsing"?C.accentDim:"#0a0a15",
        transition:"all 0.2s",textAlign:"center",
        display:"flex",flexDirection:"column",alignItems:"center",gap:"4px",
        opacity:isLimitReached?0.8:1,
      }}>
      {!isLimitReached && (
        <input ref={fileRef} type="file" accept=".pdf,image/*"
          style={{display:"none"}} onChange={e=>handleFile(e.target.files[0])} />
      )}
      <span style={{fontSize:"22px"}}>{ui.icon}</span>
      <span style={{fontSize:"13px",fontWeight:600,color:ui.color}}>{ui.text}</span>
      <span style={{fontSize:"11px",color:C.muted}}>{ui.sub}</span>
      {state==="idle" && !isLimitReached && (
        <span style={{marginTop:"6px",fontSize:"10px",letterSpacing:"0.1em",color:C.accent,
          fontFamily:"'JetBrains Mono',monospace",background:C.accentDim,padding:"3px 10px",borderRadius:"4px"}}>
          CLICK OR DRAG & DROP
        </span>
      )}
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const EMPTY = {
  role:"student",college:"",year:"",cgpa:"",
  internships:"",paper:"no",achievements:"",leetcode:"",
  company:"",yoe:"",pastCompanies:"",
};

export default function App() {
  const [isGenLimitReached, setIsGenLimitReached] = useState(() => {
    try {
      const lastGen = localStorage.getItem("last_roadmap_generation_time");
      if (lastGen) {
        const diff = Date.now() - parseInt(lastGen, 10);
        return diff < 24 * 60 * 60 * 1000;
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  });

  const [screen, setScreen] = useState(() => {
    try {
      const lastGen = localStorage.getItem("last_roadmap_generation_time");
      if (lastGen) {
        const diff = Date.now() - parseInt(lastGen, 10);
        if (diff < 24 * 60 * 60 * 1000) {
          const savedResult = localStorage.getItem("saved_roadmap_result");
          if (savedResult) {
            return "result";
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
    return "form";
  });

  const [data, setData] = useState(() => {
    try {
      const savedData = localStorage.getItem("saved_roadmap_data");
      if (savedData) {
        return JSON.parse(savedData);
      }
    } catch (e) {
      console.error(e);
    }
    return {...EMPTY};
  });

  const [result, setResult] = useState(() => {
    try {
      const lastGen = localStorage.getItem("last_roadmap_generation_time");
      if (lastGen) {
        const diff = Date.now() - parseInt(lastGen, 10);
        if (diff < 24 * 60 * 60 * 1000) {
          const savedResult = localStorage.getItem("saved_roadmap_result");
          if (savedResult) {
            return JSON.parse(savedResult);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  const [downloading, setDownloading] = useState(false);

  const set = k => v => setData(d=>({...d,[k]:v}));
  const isPro = data.role === "professional";

  function generate() {
    if (isGenLimitReached) return;
    const { score, flags } = scoreProfile(data);
    const readiness = getReadinessLevel(score, data.role);
    const phases = generateRoadmap(data, flags, readiness);
    const resValue = { score, flags, readiness, phases };
    setResult(resValue);
    setScreen("result");

    try {
      localStorage.setItem("last_roadmap_generation_time", Date.now().toString());
      localStorage.setItem("saved_roadmap_data", JSON.stringify(data));
      localStorage.setItem("saved_roadmap_result", JSON.stringify(resValue));
      setIsGenLimitReached(true);
    } catch (e) {
      console.error(e);
    }
  }

  function handleParsed(parsed) {
    setData(d => ({
      ...d,
      college: parsed.college || d.college,
      cgpa: parsed.cgpa || d.cgpa,
      leetcode: parsed.leetcode || d.leetcode,
      internships: parsed.internships || d.internships,
      paper: parsed.paper || d.paper,
      achievements: parsed.achievements || d.achievements,
      company: parsed.company || d.company,
      yoe: parsed.yoe || d.yoe,
      pastCompanies: parsed.pastCompanies || d.pastCompanies,
      role: (parsed.company || parsed.yoe) ? "professional" : d.role,
    }));
  }

  function handleDownload() {
    setDownloading(true);
    try { downloadPDF(data, result); }
    finally { setTimeout(()=>setDownloading(false), 1000); }
  }

  const canSubmit = data.college && data.cgpa;
  const fonts = <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet" />;

  const TopBar = ({ showEdit }) => (
    <div style={{
      background:"#0a0a14",borderBottom:`1px solid ${C.border}`,
      padding:"13px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",
      position:"sticky",top:0,zIndex:10,
    }}>
      <div style={{display:"flex",alignItems:"center",gap:"12px"}}>
        {showEdit && (
          <button onClick={()=>setScreen("form")} style={{
            background:"none",border:`1px solid ${C.border}`,borderRadius:"6px",
            padding:"5px 12px",color:C.muted,fontSize:"12px",cursor:"pointer",
            fontFamily:"'Space Grotesk',sans-serif",
          }}>← Edit</button>
        )}
        <div>
          <div style={{fontWeight:800,fontSize:"15px",color:C.text}}>Tier 3 → FAANG</div>
          <div style={{fontSize:"10px",color:C.accent,fontFamily:"'JetBrains Mono',monospace",letterSpacing:"0.1em"}}>SWE ROADMAP · SOFTWARE ENGINEER ROLES</div>
        </div>
      </div>
      <div style={{fontSize:"10px",color:C.muted,background:"#15151f",border:`1px solid ${C.border}`,
        borderRadius:"6px",padding:"4px 10px",fontFamily:"'JetBrains Mono',monospace"}}>
        by Nupur · SDE2 @ MSFT
      </div>
    </div>
  );

  // ── FORM ──────────────────────────────────────────────────
  if (screen === "form") return (
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:"'Space Grotesk',sans-serif"}}>
      {fonts}
      <TopBar showEdit={false} />
      <div style={{maxWidth:"560px",margin:"0 auto",padding:"24px 16px 60px"}}>

        <div style={{textAlign:"center",marginBottom:"28px"}}>
          <h1 style={{fontSize:"clamp(20px,5vw,28px)",fontWeight:800,color:C.text,margin:"0 0 8px",lineHeight:1.2}}>
            Your personalized SWE roadmap<br/>
            <span style={{color:C.accent}}>to Google, Microsoft, Amazon & more</span>
          </h1>
          <p style={{color:C.muted,fontSize:"13px",maxWidth:"400px",margin:"0 auto",lineHeight:1.6}}>
            For <strong style={{color:C.text}}>Software Engineer roles only</strong> — not PM, not data science, not design.
          </p>
        </div>

        {isGenLimitReached && localStorage.getItem("saved_roadmap_result") && (
          <div style={{
            background: C.accentDim, border: `1.5px solid ${C.accent}44`,
            borderRadius: "10px", padding: "12px 16px", marginBottom: "20px",
            display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px"
          }}>
            <div style={{fontSize: "12.5px", color: C.text, lineHeight: 1.4}}>
              🔒 You have created a roadmap today. You can still view or download it!
            </div>
            <button onClick={() => {
              const saved = localStorage.getItem("saved_roadmap_result");
              if (saved) {
                setResult(JSON.parse(saved));
                setScreen("result");
              }
            }} style={{
              background: C.accent, color: "#fff", border: "none", borderRadius: "6px",
              padding: "7px 14px", fontSize: "11px", fontWeight: 700, cursor: "pointer",
              fontFamily: "'Space Grotesk', sans-serif", whiteSpace: "nowrap"
            }}>
              View Saved Roadmap →
            </button>
          </div>
        )}

        <div style={{marginBottom:"24px"}}>
          <div style={{fontSize:"10px",color:C.muted,letterSpacing:"0.12em",fontFamily:"'JetBrains Mono',monospace",marginBottom:"8px"}}>
            STEP 1 — OPTIONAL: UPLOAD RESUME TO AUTO-FILL
          </div>
          <ResumeUpload onParsed={handleParsed} />
        </div>

        <div>
          <div style={{fontSize:"10px",color:C.muted,letterSpacing:"0.12em",fontFamily:"'JetBrains Mono',monospace",marginBottom:"12px"}}>
            STEP 2 — YOUR PROFILE
          </div>

          {/* Role toggle */}
          <div style={{marginBottom:"14px"}}>
            <div style={{fontSize:"10px",fontWeight:700,color:C.muted,letterSpacing:"0.12em",fontFamily:"'JetBrains Mono',monospace",marginBottom:"7px"}}>I AM A</div>
            <div style={{display:"flex",gap:"8px"}}>
              {[{val:"student",label:"🎓 Student"},{val:"professional",label:"💼 Working Professional"}].map(opt=>(
                <button key={opt.val} onClick={()=>set("role")(opt.val)} style={{
                  flex:1,padding:"9px 12px",borderRadius:"7px",cursor:"pointer",
                  fontFamily:"'Space Grotesk',sans-serif",fontWeight:600,fontSize:"12px",
                  border:`1px solid ${data.role===opt.val?C.accent:C.border}`,
                  background:data.role===opt.val?C.accentDim:"#0a0a15",
                  color:data.role===opt.val?C.accent:C.muted,transition:"all 0.15s",
                }}>{opt.label}</button>
              ))}
            </div>
          </div>

          <div style={{display:"flex",flexDirection:"column",gap:"13px"}}>

            {isPro && <>
              <Field label="CURRENT COMPANY *" value={data.company} onChange={set("company")} placeholder="e.g. Infosys, TCS, Wipro, Razorpay..." />
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"13px"}}>
                <Field label="YEARS OF EXPERIENCE" value={data.yoe} onChange={set("yoe")} placeholder="e.g. 2" type="number" />
                <Field label="PAST COMPANIES" value={data.pastCompanies} onChange={set("pastCompanies")} placeholder="e.g. Cognizant, HCL" />
              </div>
            </>}

            {!isPro && (
              <Sel label="CURRENT YEAR" value={data.year} onChange={set("year")} options={[
                {value:"",label:"Select year"},{value:"1",label:"1st Year"},{value:"2",label:"2nd Year"},
                {value:"3",label:"3rd Year"},{value:"4",label:"4th Year"},{value:"grad",label:"Recently Graduated"},
              ]} />
            )}

            <Field label="COLLEGE / UNIVERSITY *" value={data.college} onChange={set("college")} placeholder="e.g. IIT Delhi, BITS Pilani, NIT, IIIT..." />

            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"13px"}}>
              <Field label="CGPA *" value={data.cgpa} onChange={set("cgpa")} placeholder="e.g. 7.8" type="number" note="Out of 10" />
              <Field label="LEETCODE SOLVED" value={data.leetcode} onChange={set("leetcode")} placeholder="e.g. 250" type="number" note="Easy + Medium + Hard" />
            </div>

            {!isPro && (
              <Field label="INTERNSHIPS" value={data.internships} onChange={set("internships")}
                placeholder="e.g. Google SWE Intern, Amazon SDE Intern..." note="List company names — leave blank if none" />
            )}

            <Sel label="RESEARCH PAPER PUBLISHED?" value={data.paper} onChange={set("paper")} options={[
              {value:"no",label:"No"},{value:"yes",label:"Yes — published"},
            ]} />

            <Field label="ACHIEVEMENTS (optional)" value={data.achievements} onChange={set("achievements")}
              placeholder="e.g. Hackathon winner, ICPC rank, competitive programming..." />

            <button onClick={generate} disabled={!canSubmit || isGenLimitReached} style={{
              background: (canSubmit && !isGenLimitReached) ? C.accent : "#1a1a2e",
              color: (canSubmit && !isGenLimitReached) ? "#fff" : C.muted,
              border:"none",borderRadius:"8px",padding:"13px 24px",fontSize:"14px",fontWeight:700,
              cursor: (canSubmit && !isGenLimitReached) ? "pointer" : "not-allowed",fontFamily:"'Space Grotesk',sans-serif",
              transition:"all 0.2s",letterSpacing:"0.03em",marginTop:"4px",
            }}>
              {isGenLimitReached 
                ? "🚫 Daily limit reached (1/day)" 
                : canSubmit 
                  ? "Generate My SWE Roadmap →" 
                  : "Fill required details to continue"}
            </button>

          </div>
        </div>
        <div style={{textAlign:"center",fontSize:"11px",color:C.muted,marginTop:"10px"}}>
          SWE roles only · Not for PM / Data Science / Design tracks
        </div>
      </div>
    </div>
  );

  // ── RESULT ────────────────────────────────────────────────
  if (screen === "result" && result) {
    const { readiness, phases, score } = result;
    const maxScore = isPro ? 105 : 95;
    const pct = Math.min(100, Math.round((score / maxScore) * 100));

    return (
      <div style={{minHeight:"100vh",background:C.bg,fontFamily:"'Space Grotesk',sans-serif"}}>
        {fonts}
        <TopBar showEdit={true} />
        <div style={{maxWidth:"640px",margin:"0 auto",padding:"20px 16px 60px"}}>

          {/* Profile card */}
          <div style={{
            background:"linear-gradient(135deg,#0f0f1a,#121220)",
            border:`1px solid ${C.border}`,borderRadius:"12px",padding:"20px",marginBottom:"14px",
          }}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:"12px",marginBottom:"14px"}}>
              <div>
                <div style={{fontSize:"10px",color:C.muted,letterSpacing:"0.12em",fontFamily:"'JetBrains Mono',monospace",marginBottom:"5px"}}>SWE READINESS · FAANG ROLES</div>
                <div style={{fontSize:"24px",fontWeight:800,color:readiness.color,lineHeight:1,marginBottom:"4px"}}>{readiness.label}</div>
                <div style={{fontSize:"12px",color:C.muted}}>{!isPro ? data.college : `${data.company} · ${data.yoe} YOE`}</div>
                <div style={{fontSize:"12px",color:C.muted,marginTop:"2px"}}>Target: <span style={{color:readiness.color,fontWeight:700}}>FAANG SWE</span></div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontSize:"44px",fontWeight:800,color:readiness.color,fontFamily:"'JetBrains Mono',monospace",lineHeight:1}}>{pct}</div>
                <div style={{fontSize:"10px",color:C.muted}}>/ 100 score</div>
                <div style={{fontSize:"11px",color:readiness.color,marginTop:"3px",fontWeight:600}}>{readiness.months} to ready</div>
              </div>
            </div>
            <div style={{background:"#08080f",borderRadius:"4px",height:"5px",overflow:"hidden"}}>
              <div style={{width:`${pct}%`,height:"100%",background:`linear-gradient(90deg,${readiness.color}66,${readiness.color})`,borderRadius:"4px"}} />
            </div>
          </div>

          {/* Stats */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"8px",marginBottom:"14px"}}>
            {[
              {label:"LeetCode",val:data.leetcode||"0",unit:"solved"},
              isPro
                ? {label:"Experience",val:`${data.yoe||"0"}yr`,unit:data.company||"professional"}
                : {label:"Internships",val:data.internships?"✓":"—",unit:data.internships||"none yet"},
              {label:"CGPA",val:data.cgpa||"—",unit:"out of 10"},
            ].map(s=>(
              <div key={s.label} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:"9px",padding:"11px 12px",textAlign:"center"}}>
                <div style={{fontSize:"22px",fontWeight:800,color:C.text,fontFamily:"'JetBrains Mono',monospace"}}>{s.val}</div>
                <div style={{fontSize:"10px",color:C.muted}}>{s.label}</div>
                <div style={{fontSize:"10px",color:C.accent}}>{s.unit}</div>
              </div>
            ))}
          </div>

          {/* SWE callout */}
          <div style={{background:C.accentDim,border:`1px solid ${C.accent}33`,borderRadius:"8px",padding:"10px 14px",marginBottom:"14px",display:"flex",alignItems:"center",gap:"10px"}}>
            <span style={{fontSize:"15px"}}>💡</span>
            <span style={{fontSize:"12px",color:"#bbbbd0",lineHeight:1.5}}>
              Roadmap tuned for <strong style={{color:C.text}}>Software Engineer (SWE) roles</strong> — DSA, system design, backend engineering. Different track? This may not fully apply.
            </span>
          </div>

          {/* Phases */}
          <div style={{fontSize:"10px",color:C.muted,letterSpacing:"0.12em",fontFamily:"'JetBrains Mono',monospace",marginBottom:"10px"}}>
            YOUR ROADMAP — {phases.length} PHASES
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"20px"}}>
            {phases.map((ph,i)=><PhaseCard key={ph.id} phase={ph} index={i} />)}
          </div>

          {/* Download button */}
          <div style={{
            background:C.card,border:`1px solid ${C.border}`,borderRadius:"10px",
            padding:"20px",marginBottom:"16px",textAlign:"center",
          }}>
            <div style={{fontSize:"13px",color:C.text,fontWeight:700,marginBottom:"4px"}}>Save your roadmap</div>
            <div style={{fontSize:"12px",color:C.muted,marginBottom:"16px"}}>
              Download as PDF to keep it offline, share it, or print it out.
            </div>
            <button onClick={handleDownload} disabled={downloading} style={{
              background:downloading?"#1a1a2e":C.accent,
              color:downloading?C.muted:"#fff",
              border:"none",borderRadius:"8px",padding:"12px 28px",
              fontSize:"14px",fontWeight:700,cursor:downloading?"not-allowed":"pointer",
              fontFamily:"'Space Grotesk',sans-serif",letterSpacing:"0.03em",
              display:"inline-flex",alignItems:"center",gap:"8px",transition:"all 0.2s",
            }}>
              {downloading ? "⏳ Opening PDF..." : "⬇ Download Roadmap PDF"}
            </button>
            <div style={{fontSize:"10px",color:C.muted,marginTop:"10px"}}>
              Opens a print-ready page — use your browser's "Save as PDF" option
            </div>
          </div>

          {/* Mentorship CTA */}
          <div style={{
            background:"linear-gradient(135deg,#12101f,#1a1530)",
            border:`1px solid ${C.accent}44`,borderRadius:"10px",padding:"20px",
            textAlign:"center",marginBottom:"10px",
          }}>
            <div style={{fontSize:"18px",marginBottom:"8px"}}>🙋‍♀️</div>
            <div style={{fontSize:"14px",fontWeight:700,color:C.text,marginBottom:"6px"}}>
              Want personalised guidance?
            </div>
            <div style={{fontSize:"12px",color:C.muted,lineHeight:1.7,marginBottom:"16px",maxWidth:"380px",margin:"0 auto 16px"}}>
              This roadmap gives you the direction — but if you'd like 1:1 mentorship, resume reviews, mock interviews, or help figuring out your specific next step, feel free to reach out directly.
            </div>
            <a href="https://topmate.io/nupurmunda" target="_blank" rel="noopener noreferrer"
              style={{
                display:"inline-flex",alignItems:"center",gap:"8px",
                background:C.accent,color:"#fff",
                borderRadius:"8px",padding:"11px 24px",
                fontSize:"13px",fontWeight:700,textDecoration:"none",
                letterSpacing:"0.03em",fontFamily:"'Space Grotesk',sans-serif",
                transition:"opacity 0.2s",
              }}
              onMouseEnter={e=>e.currentTarget.style.opacity="0.85"}
              onMouseLeave={e=>e.currentTarget.style.opacity="1"}
            >
              Book a session on Topmate →
            </a>
            <div style={{fontSize:"10px",color:C.muted,marginTop:"10px"}}>
              topmate.io/nupurmunda
            </div>
          </div>

          {/* Footer */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:"10px",padding:"16px",textAlign:"center"}}>
            <div style={{fontSize:"12px",color:C.muted,lineHeight:1.7}}>
              Built by <span style={{color:C.accent,fontWeight:700}}>Nupur</span> · SDE2 @ Microsoft<br/>
              <span style={{fontSize:"11px"}}>NIT Uttarakhand → Amazon → Microsoft · This is the path I took.</span>
            </div>
            <button onClick={()=>{setScreen("form");setData({...EMPTY});setResult(null);}}
              style={{marginTop:"12px",background:"none",border:`1px solid ${C.border}`,borderRadius:"7px",
              padding:"7px 16px",color:C.muted,fontSize:"11px",cursor:"pointer",fontFamily:"'Space Grotesk',sans-serif"}}>
              Start Over
            </button>
          </div>

        </div>
      </div>
    );
  }

  return null;
}
