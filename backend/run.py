
import os, glob, json, time
from ai_client import AIClient
from readers import read_any
from llm_scorer import llm_score
from formatter import pretty_job, pretty_cv, pretty_score
from parser import parse_job, parse_cv

JOBS_FILE = os.path.join("jobs","job.txt")
CVS_DIR   = os.path.join("cvs")
OUTPUTS   = os.path.join("outputs")
os.makedirs(OUTPUTS, exist_ok=True)

DEFAULT_JOB = """
About the job
We are looking for a Product Manager at HangiKredi, which is Turkey's leading platform in the banking products comparison and application category since 2006, constantly renewing itself with its dynamic and financial assistant vision, visited by three out of every four people who conduct online loan research every year.
Qualifications
Strategic thinker and self-starter with strong problem-solving, analytical, and decision-making abilities, demonstrating consistent delivery against deadlines
4–6 years of experience in product management and business development
Proven stakeholder management, relationship building, and conflict resolution skills, with a track record of driving consensus on product strategies
Excellent verbal and written communication skills, with the ability to adapt messaging to diverse audiences
Proficiency in MS Office applications, particularly Excel and PowerPoint
General knowledge of fintech models and APIs
Key Responsibilities
Collaborate with cross-functional teams to define and communicate the company’s product vision and strategy
Conduct in-depth market research, competitor benchmarking, and customer insight analysis to identify new opportunities and potential challenges
Partner closely with development, design, and other teams to ensure timely, high-quality product delivery
Create, track, and manage tasks using Jira or other project management tools
Define and prioritize product features and enhancements based on business objectives, customer value, and technical feasibility
Monitor product performance, analyze key metrics, and gather feedback to inform continuous improvements and strategy optimization
Manage end-to-end third-party relationships, from onboarding through to service implementation
Prepare strategic updates and presentations for C-level stakeholders
What We Offer?
Working in a young and dynamic environment with a collaborative agile culture
Having the opportunity to work with cutting edge technologies and tools
Being part of a data and customer centric culture
Growing your career through frequent educational sessions and internal/external trainings
Benefiting from comprehensive preboarding and onboarding programs for a rapid adaptation to the organization and quick start to your role
Benefits such as lunch card , with or without remote working
Complementary private medical insurance and accident insurance Gifts for special days
Marriage, birth gifts
Your personal data will be processed in accordance with the law and as specified in the clarification text. You can access the lighting text from the https://www.hangikredi.com/aydinlatma-metni-ise-alim
"""

if __name__ == "__main__":
    ai = AIClient(model="gpt-4.1", temperature=0)

    # 1) İlanı yükle
    if os.path.exists(JOBS_FILE):
        job_text = open(JOBS_FILE, "r", encoding="utf-8", errors="ignore").read()
    else:
        print("[INFO] jobs/job.txt bulunamadı; DEFAULT_JOB kullanılacak.")
        job_text = DEFAULT_JOB

    job = parse_job(job_text, ai)
    print(pretty_job(job))

    # 2) CV'leri tara
    patterns = ["*.pdf","*.docx","*.txt","*.md"]
    cv_paths = []
    for p in patterns:
        cv_paths += glob.glob(os.path.join(CVS_DIR, p))
    if not cv_paths:
        print(f"[WARN] '{CVS_DIR}' içinde CV bulunamadı.")

    # 3) Her CV için parse + skor
    ts = time.strftime("%Y%m%d_%H%M%S")
    all_rows = []
    for path in sorted(cv_paths):
        ex = read_any(path)
        if not ex.text:
            print(f"[SKIP] boş: {os.path.basename(path)}")
            continue
        cv = parse_cv(ex.text, ai)
        print(pretty_cv(cv))

        res = llm_score(job, cv, ai)
        print(pretty_score(res))

        # kayıtlar
        base = os.path.splitext(os.path.basename(path))[0]
        with open(os.path.join(OUTPUTS, f"parsed_cv_{base}_{ts}.json"), "w", encoding="utf-8") as f:
            json.dump({"cv": cv.__dict__}, f, default=lambda o: o.__dict__, ensure_ascii=False, indent=2)
        with open(os.path.join(OUTPUTS, f"score_{base}_{ts}.json"), "w", encoding="utf-8") as f:
            json.dump(res, f, ensure_ascii=False, indent=2)

    # job json da kaydet
    with open(os.path.join(OUTPUTS, f"job_parsed_{ts}.json"), "w", encoding="utf-8") as f:
        json.dump({"job": job.__dict__}, f, default=lambda o: o.__dict__, ensure_ascii=False, indent=2)

    print("\n[DONE] Parse & score tamam.")
