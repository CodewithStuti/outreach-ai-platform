import uuid
from fastapi import FastAPI, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from crewai import Agent, Task, Crew, LLM

# --- 1. SETUP OLLAMA ---
local_llm = LLM(
    model="ollama/llama3.2",
    base_url="http://localhost:11434"
)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

RESULTS = {}

# --- 2. DEFINE INPUT (Now includes the "Trigger" from the dropdown) ---
class CompanyRequest(BaseModel):
    name: str
    trigger: str

# --- 3. SIGNAL STRATEGY (This maps the Dropdown to the AI Instructions) ---
def get_signal_instruction(trigger: str):
    strategies = {
        "Hiring Trends": "SIGNAL CONTEXT: The company is hiring aggressively for Engineers. PAIN POINT: They are scaling fast and have onboarding bottlenecks.",
        "Website Visits": "SIGNAL CONTEXT: Someone from this company visited our Pricing Page. PAIN POINT: They are evaluating costs and ROI.",
        "Keyword Search Intent": "SIGNAL CONTEXT: They searched Google for 'Alternatives to [Competitor]'. PAIN POINT: They are unhappy with their current expensive provider.",
        "Social Mentions": "SIGNAL CONTEXT: The CTO complained on LinkedIn about 'messy data'. PAIN POINT: They need a clean data solution immediately.",
        "Leadership Changes": "SIGNAL CONTEXT: A new VP of Sales just joined. PAIN POINT: The new leader wants to make a mark and buy new tools.",
        "Recent Funding": "SIGNAL CONTEXT: They just raised Series B funding. PAIN POINT: Pressure to grow revenue quickly."
    }
    return strategies.get(trigger, "SIGNAL CONTEXT: General cold outreach.")

# --- 4. AI AGENT LOGIC ---
def run_ai_agent(task_id: str, company_name: str, trigger: str):
    print(f"Analyzing {company_name} based on signal: {trigger}")
    
    signal_context = get_signal_instruction(trigger)
    
    # Agent 1: The Researcher (Finds Decision Makers)
    researcher = Agent(
        role='Intelligence Analyst',
        goal=f'Identify the Decision Maker at {company_name} for: {trigger}',
        backstory='You find the exact Job Title (e.g. CTO, VP Sales) relevant to the signal.',
        verbose=True,
        allow_delegation=False,
        llm=local_llm
    )
    
    # Agent 2: The Writer (Multi-Channel)
    writer = Agent(
        role='Senior SDR',
        goal=f'Write outreach based on {trigger}',
        backstory='You write short, personalized messages. You never use generic fluff.',
        verbose=True,
        allow_delegation=False,
        llm=local_llm
    )
    
    # Task 1: Identify Decision Maker & Pain Points
    task1 = Task(
        description=f"""
        Analyze {company_name}.
        {signal_context}
        
        1. DECISION MAKER: Identify the Job Title we should contact. (e.g. If Hiring -> CTO).
        2. PAIN POINTS: List 3 specific problems they face because of this signal.
        3. SCORE: Give an 'Intent Score' (0-100) based on urgency.
        """,
        agent=researcher,
        expected_output="Decision Maker, Pain Points, Score."
    )
    
    # Task 2: Write Email + LinkedIn + Script
    task2 = Task(
        description=f"""
        Write a multi-channel sequence based on the research:
        
        1. [LINKEDIN]: Connection request (max 300 chars). Mention the {trigger}.
        2. [EMAIL]: Cold email to the Decision Maker. Reference the {trigger} immediately.
        3. [CALL SCRIPT]: Opening line for a phone call.
        
        Use headers: '--- LINKEDIN ---', '--- EMAIL ---', '--- CALL SCRIPT ---'.
        """,
        agent=writer,
        expected_output="Formatted outreach content."
    )
    
    crew = Crew(agents=[researcher, writer], tasks=[task1, task2], verbose=True)
    result = crew.kickoff()
    
    RESULTS[task_id] = str(result)

# --- 5. ENDPOINTS ---
@app.post("/analyze")
async def analyze_company(request: CompanyRequest, background_tasks: BackgroundTasks):
    task_id = str(uuid.uuid4())
    RESULTS[task_id] = "Processing..."
    background_tasks.add_task(run_ai_agent, task_id, request.name, request.trigger)
    return {"task_id": task_id}

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    result = RESULTS.get(task_id)
    if not result: return {"status": "Not Found"}
    if result == "Processing...": return {"status": "pending"}
    return {"status": "completed", "result": result}