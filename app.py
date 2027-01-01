import os
import re
import smtplib
import ssl
from collections import deque
from datetime import datetime
from email.message import EmailMessage
from threading import Lock
from time import monotonic

from dotenv import load_dotenv
from flask import Flask, render_template, jsonify, request, url_for

# Load environment variables from .env file (never commit credentials!)
load_dotenv()

app = Flask(__name__)


PORTFOLIO_DATA = {
    "name":     "May Sigrid Dimaano",
    "title":    "Aspiring AI/ML Engineer",
    "email":    "sigriddimaano@gmail.com",
    "github":   "https://github.com/mayciii",
    "linkedin": "https://www.linkedin.com/in/may-sigrid-dimaano-4052a43aa",
    "about": (
        "Information Technology student passionate about AI development. "
        "I love turning ideas into real, working applications — from crafting "
        "clean UIs to building solid backend systems."
    ),

    "technologies": [
        {
            "title": "Frontend Development",
            "icon": "html5.svg",
            "accent": "teal",
            "items": ["HTML5", "CSS3", "JavaScript", "Bootstrap"],
        },
        {
            "title": "Frameworks & Libraries",
            "icon": "nextjs.svg",
            "accent": "teal",
            "items": ["React", "Next.js"],
        },
        {
            "title": "Backend Development",
            "icon": "nodejs.svg",
            "accent": "teal",
            "items": ["Node.js", "PHP", "Flask", "Python"],
        },
        {
            "title": "Databases",
            "icon": "mongodb.svg",
            "accent": "amber",
            "items": ["MySQL", "PostgreSQL", "MongoDB", "SQLite"],
        },
        {
            "title": "Deployment",
            "icon": "cloud.svg",
            "accent": "red",
            "items": ["Vercel", "Render"],
        },
        {
            "title": "Development Tools",
            "icon": "git.svg",
            "accent": "purple",
            "items": ["Git", "GitHub", "VS Code"],
        },
        {
            "title": "UI/UX Tools",
            "icon": "figma.svg",
            "accent": "purple",
            "items": ["Figma", "Canva"],
        },
    ],
    
   
    "projects": [
        {
            "title": "Smart Blood Donor Eligibility Screening System",
            "image": "smarts.png",
            "description": (
                "Implements AI logic to check and analyze the health assessment of potential "
                "blood donors, ensuring only qualified individuals proceed to donation."
            ),
            "technologies": ["Python", "TKinter"],
            "github": "https://github.com/mayciii/Smart-Blood-Donor-Eligibilty-Screening-System",
        },
        {
            "title": "SABTRACK: Web-based Waste Tracking & Reporting System for Barangay Sabang",
            "image": "sabtracks.png",
            "description": (
                "A web-based waste management system for Barangay Sabang that lets residents and "
                "officials view collection schedules, report issues, receive announcements, and "
                "learn proper waste disposal — all in one user-friendly platform."
            ),
            "technologies": ["HTML", "CSS", "Python", "Flask", "SQLite"],
            "github": "https://github.com/mayciii/SABTRACK",
        },
        {   "title": "BatStateU-TNEU Lipa SITES",
            "image": "sitess.png",
            "description": (
                "A Web-Based Student Internship Tracking and Evaluation System "
                "for On-the-Job Training Management at Batangas State University TNEU Lipa Campus"
            ),
            "technologies": ["HTML", "CSS", "JavaScript", "Python", "Flask", "MySQL"],
            "github": "https://github.com/mayciii/SITES"

        }
    ],

    "experience": [
        {
            "role": "AI & Machine Learning Intern",
            "org": "FlyRank AI",
            "period": "July 2026 – November 2026",
            "logo": "images/experience/flyrank_logo.jpg",
            "current": False,
            "description": (
                "Completing the General AI Fluency track, building hands-on "
                "AI/ML deliverables and applied machine learning workflows."
            ),
            "tags": ["AI/ML", "Applied AI", "Remote Internship"],
        },
        {
            "role": "Library Student Assistant – Collection and Technical Services",
            "org": "Batangas State University - TNEU Lipa Campus",
            "period": "November 2026 – December 2026",
            "logo": "images/experience/batstateu_logo.jpg",
            "current": False,
            "description": (
                "Assist in cataloging, classifying, and processing newly acquired library books, "
                "periodicals, and instructional materials to ensure accurate database records"
            ),
            "tags": ["Onsite", "Library Management"],
                },
        {
            "role": "DataCamp Scholar",
            "org": "DataCamp",
            "period": "February 2026 – Present",
            "logo": "images/experience/datacamp.png",
            "current": True,
            "description": (
                "Completing structured coursework in AI fundamentals, "
                "machine learning, and data analytics."
            ),
            "tags": ["Data Analytics", "AI Fundamentals", "Machine Learning"],
        },
        {
            "role": "Data Science & AI Trainee",
            "org": "Matsuo-Iwasawa Lab U-Tokyo",
            "period": "September 2026 – December 2026",
            "logo": "images/experience/matsuologo.jpg",
            "current": False,
            "description": (
                "An educational program focused on Artificial Intelligence, data science, and machine learning, "
                "providing hands-on learning experiences in data analysis, programming, and practical applications of AI technologies."
            ),
            "tags": ["AI", "Python", "Data Science"],
        }
    ],

    "certificates": [
        {
            "title": "AI Fundamentals",
            "issuer": "DataCamp",
            "date": "2026",
            "logo": "images/experience/datacamp.png",
            "image": "images/certificates/previews/AI.png",
            "url": "https://www.datacamp.com/skill-verification/AIF0021180003185"
        },
        {
            "title": "Project Management",
            "issuer": "St. Paul University - Open University | Course",
            "date": "2026",
            "logo": "images/certificates/logos/SPUP-Logo.png",
            "image": "images/certificates/previews/PM.png",
            "pdf": "images/certificates/pdfs/project-management.pdf",
            "url": "https://drive.google.com/file/d/1rrXaXt1GXxzTtCZPzCsShfHh1CkPPPNR/view?usp=sharing"
        },
        {
            "title": "Github Foundations",
            "issuer": "DataCamp | Skill Track",
            "date": "2026",
            "logo": "images/experience/datacamp.png",
            "image": "images/certificates/previews/github.png",
            "pdf": "images/certificates/pdfs/github-foundations.pdf",
            "url": "https://www.datacamp.com/completed/statement-of-accomplishment/track/2c076bd6876e2b427fd8ae39c1cb8d6262334d96?utm_medium=organic_social&utm_campaign=sharewidget&utm_content=soa"
        },
        {
            "title": "Web Development Fundamentals",
            "issuer": "IBM SkillsBuild",
            "date": "2026",
            "logo": "images/certificates/logos/IBM.png",
            "image": "images/certificates/previews/Ibm_web.png",
            "pdf": "images/certificates/pdfs/IBM_WEB.pdf",
            "url": "https://www.credly.com/earner/earned/badge/2777af30-85d1-4463-856c-4b7416aca736"
        },
        {
            "title": "2026 ASEAN Data Science Explorers ",
            "issuer": "Asean Foundation & SAP Analytics Cloud",
            "date": "2026",
            "logo": "images/certificates/logos/sap-com-logo.png",
            "image": "images/certificates/previews/SAP.png",
        },
        {
            "title": "GDG Cloud Manila DevFest 2026: Hands-On Sessions ",
            "issuer": "Google Developer Group Cloud Manila",
            "date": "2026",
            "logo": "images/certificates/logos/GDG.png",
            "image": "images/certificates/previews/gdg.png",
        },
    ],
}


@app.template_filter("certificate_asset")
def certificate_asset(path):
    if not path:
        return ""
    try:
        info = os.stat(os.path.join(app.static_folder, path))
    except FileNotFoundError:
        return ""
    return url_for("static", filename=path, v=f"{info.st_mtime_ns:x}-{info.st_size:x}")


@app.after_request
def cache_certificate_assets(response):
    if (request.endpoint == "static" and request.args.get("v")
            and request.view_args["filename"].startswith("images/certificates/")
            and response.status_code in (200, 304)):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


# ROUTES

@app.route("/")


def home():
    cv_filename = "May_Sigrid_Dimaano_CV.pdf"
    cv_path = os.path.join(app.static_folder, "documents", cv_filename)
    return render_template(
        "index.html",
        cv_filename=cv_filename if os.path.isfile(cv_path) else None,
        data=PORTFOLIO_DATA,
        technologies=PORTFOLIO_DATA["technologies"],
        year=datetime.now().year,
    )


@app.route("/api/portfolio")
def api_portfolio():
    return jsonify(PORTFOLIO_DATA)


# Keep a bounded, per-worker history of valid submission attempts.
contact_attempts = deque()
contact_lock = Lock()


def contact_limit_reached(address):
    with contact_lock:
        now = monotonic()
        while contact_attempts and contact_attempts[0][0] <= now - 600:
            contact_attempts.popleft()
        if len(contact_attempts) >= 30 or sum(ip == address for _, ip in contact_attempts) >= 3:
            return True
        contact_attempts.append((now, address))
        return False


@app.post("/api/contact")
def contact():
    # A cross-origin HTML form cannot set this custom header.
    if request.headers.get("X-Requested-With") != "XMLHttpRequest":
        return jsonify(error="Please use the contact form."), 403
    if not request.content_length or request.content_length > 65536:
        return jsonify(error="Please check the length of your message."), 413

    form = request.form
    if form.get("website"):
        return jsonify(error="Submission rejected."), 400

    name = form.get("name", "").strip()
    email = form.get("email", "").strip()
    subject = form.get("subject", "").strip()
    message = form.get("message", "").replace("\r\n", "\n")
    if not all((name, email, subject, message.strip())):
        return jsonify(error="Please fill in all four fields."), 400
    if len(name) > 100 or len(subject) > 150 or len(message) > 5000:
        return jsonify(error="Please shorten your name, subject or message."), 400
    if re.search(r"[\x00-\x1f\x7f]", name + subject):
        return jsonify(error="Name and subject must each fit on one line."), 400

    local, _, domain = email.partition("@")
    if (len(email) > 254 or len(local) > 64 or ".." in local
            or local.startswith(".") or local.endswith(".")
            or not re.fullmatch(r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+", local)
            or "." not in domain
            or not all(re.fullmatch(r"(?!-)[a-zA-Z0-9-]{1,63}(?<!-)", part)
                       for part in domain.split("."))):
        return jsonify(error="Please enter a valid email address."), 400

    sender = os.getenv("MAIL_USERNAME", "").strip()
    # Google displays app passwords in groups separated by spaces.
    password = "".join(os.getenv("MAIL_PASSWORD", "").split())
    if not sender or not password:
        missing = [key for key, value in (("MAIL_USERNAME", sender), ("MAIL_PASSWORD", password))
                   if not value]
        app.logger.error("Contact configuration missing or empty: %s", ", ".join(missing))
        return jsonify(error="Messaging is unavailable. Please use the email link."), 503
    if contact_limit_reached(request.remote_addr):
        return jsonify(error="Too many requests. Please try again in 10 minutes."), 429

    inquiry = EmailMessage()
    inquiry["From"] = sender
    inquiry["To"] = os.getenv("MAIL_RECIPIENT") or PORTFOLIO_DATA["email"]
    inquiry["Reply-To"] = email
    inquiry["Subject"] = f"[Portfolio] {subject}"
    inquiry.set_content(f"Name: {name}\nEmail: {email}\nSubject: {subject}\n\n{message}")

    try:
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            smtp.login(sender, password)
            smtp.send_message(inquiry)
    except OSError as exc:
        app.logger.error("Contact delivery failed (%s)", type(exc).__name__)
        return jsonify(error="Could not send. Please try again later or use the email link."), 502
    return jsonify(success=True)


if __name__ == "__main__":
    debug_mode = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    app.run(debug=debug_mode)
