# Education AI Integrations

All AI calls go through `platform/ai-gateway/client.ts` — never directly to a provider. This enforces per-tenant cost caps, token metering, and model allow-lists automatically.

---

## Integration Map

```mermaid
graph LR
    subgraph "AI Gateway (platform)"
        Client["ai-gateway/client.ts<br/>enforceCapLimit()<br/>recordUsage()"]
        LiteLLM["LiteLLM on Fly.io"]
        Client --> LiteLLM
    end

    subgraph "Education AI Features"
        Grading["Grading Suggestion<br/>claude-3-5-haiku<br/>On-demand, teacher"]
        QuizGen["Quiz Generation<br/>claude-3-5-sonnet<br/>Async Inngest job"]
        ParentEmail["Parent Email Summary<br/>claude-3-haiku<br/>Weekly cron"]
        ReportNarr["Report Narrative<br/>claude-3-haiku<br/>Cron + on-demand"]
        Chatbot["Student Chatbot<br/>claude-3-5-haiku<br/>Streaming"]
    end

    Grading --> Client
    QuizGen --> Client
    ParentEmail --> Client
    ReportNarr --> Client
    Chatbot --> Client
```

| Feature | Model | Trigger | Persisted |
|---|---|---|---|
| Assignment grading suggestion | claude-3-5-haiku | On-demand (teacher clicks button) | Yes — `edu_submission_grades.ai_suggestion` |
| Quiz generation from lesson | claude-3-5-sonnet | On-demand (teacher), async Inngest job | Yes — `edu_question_bank` with `is_ai_generated=true` |
| Weekly parent email summary | claude-3-haiku | Inngest weekly cron | No — generated inline per email |
| Report narrative summary | claude-3-haiku | On-demand + nightly cron | Yes — `edu_report_snapshots.snapshot_data` |
| Student contextual chatbot | claude-3-5-haiku | Real-time (student, streaming) | No |

---

## 1. Assignment Grading Suggestion

```mermaid
sequenceDiagram
    participant Teacher
    participant API as POST /submissions/:id/ai-grade-suggestion
    participant AI as ai-gateway/client.ts
    participant DB

    Teacher->>API: Click "Get AI Suggestion"
    API->>DB: Load submission + rubric + criteria
    API->>AI: chat(tenantId, [rubric + submission], {model: haiku})
    AI-->>API: {overall_score, criterion_scores, feedback_text}
    API->>DB: UPDATE edu_submission_grades SET ai_suggestion={...}
    API-->>Teacher: suggestion displayed alongside grade form
    Teacher->>Teacher: Accept (pre-fills form) or ignore
    Teacher->>API: Save grade (teacher-confirmed values only)
```

**Safety**: AI suggestions are never auto-applied. Teacher must explicitly accept and save. `ai_suggestion` JSONB column stores the raw suggestion; actual grades live in `score` and `criteria_scores` columns.

---

## 2. Quiz Generation from Lesson

```mermaid
sequenceDiagram
    participant Teacher
    participant API as POST /lessons/:id/generate-quiz
    participant Inngest
    participant AI as ai-gateway/client.ts
    participant DB

    Teacher->>API: {questionCount, difficulty}
    API->>Inngest: emit edu.ai.quiz-generation.requested
    API-->>Teacher: 202 Accepted (async)

    Inngest->>DB: Load lesson content_json → extract plain text
    Inngest->>AI: chat(tenantId, [lesson text + instructions], {model: sonnet})
    AI-->>Inngest: [{type, question_text, options, correct_answer, explanation}]
    Inngest->>DB: INSERT edu_question_bank[] {is_ai_generated: true}
    Inngest->>DB: INSERT platform notification "Quiz questions ready"
```

Generated questions always land in the question bank as drafts — teacher must review before using in an exam. `is_ai_generated=true` is a permanent flag.

---

## 3. Weekly Parent Email Summary

```mermaid
flowchart TD
    Cron["Inngest cron<br/>Sunday 8am (tenant timezone)"] --> Job["edu/reports.send-parent-digest"]
    Job --> Guardians["For each guardian in tenant"]
    Guardians --> Aggregate["Load linked students<br/>+ recent activity since last digest:<br/>lessons, assignments, exams, due dates"]
    Aggregate --> AI["ai-gateway/client.ts<br/>model: claude-3-haiku<br/>prompt: data + 'write warm 2-3 para summary'"]
    AI --> Email["Resend + React Email template<br/>{tenant branding, unsubscribe link}"]
    Email --> Guardian["Email delivered to guardian"]
```

AI-generated text is injected directly into the email body — not stored in DB.

---

## 4. Report Narrative Summary

```mermaid
sequenceDiagram
    participant Admin as Teacher / Admin
    participant API as POST /reports/snapshots/:id/summarize
    participant AI as ai-gateway/client.ts
    participant DB

    Admin->>API: request narrative
    API->>DB: Load edu_report_snapshots.snapshot_data (raw metrics JSONB)
    API->>AI: chat(tenantId, [metrics + report_type], {model: haiku})
    AI-->>API: "1-2 sentence insight about the most notable trend"
    API->>DB: UPDATE snapshot_data = snapshot_data || {narrative: "..."}
    API-->>Admin: narrative displayed as callout above data table
```

Narrative stored inside `snapshot_data` JSONB as a sub-key. Nightly cron generates narrative for any snapshot missing one.

---

## 5. Student Contextual Chatbot

```mermaid
sequenceDiagram
    participant Student
    participant API as POST /edu/ai/chat (SSE streaming)
    participant Redis as Upstash Redis<br/>(rate limit)
    participant DB
    participant AI as ai-gateway/client.ts

    Student->>API: {lessonId?, assignmentId?, message}
    API->>Redis: INCR ai:chat:{tenantId}:{studentId}:{date}
    alt Count > 20
        Redis-->>API: 429 Too Many Requests
        API-->>Student: Rate limit reached
    else Within limit
        API->>DB: Load lesson content_json or assignment instructions
        API->>AI: chat(tenantId, [system prompt + context + history], {model: haiku, stream: true})
        AI-->>API: streaming tokens
        API-->>Student: SSE stream
    end
```

**System prompt**: "Answer using ONLY the provided lesson content. Do not give direct answers to assessment or exam questions."

**Rate limit**: 20 queries per student per day per tenant. Counter resets midnight UTC. Stored in Redis only — no DB persistence needed.

**Conversation history**: Not persisted. Lives in React state for the session only.

---

## AI Safety Rules

1. Grading suggestions are never auto-applied — teacher must accept/edit.
2. Generated quiz questions land in a draft review queue — teacher must approve before exam use.
3. Chatbot system prompt explicitly blocks direct exam answers.
4. All AI calls go through `platform/ai-gateway/client.ts` — monthly cost cap checked before every request.
5. `is_ai_generated=true` permanently flags AI-created content in the question bank.
6. Parent summaries include an unsubscribe link and are only sent if the guardian has not opted out.

