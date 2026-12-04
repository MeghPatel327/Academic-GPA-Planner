import json
import threading
from pathlib import Path
from typing import Dict, List, Optional
import customtkinter as ctk
from tkinter import messagebox

# ── Theme-aware palette ──────────
D_BG = "#000000"
D_CARD = "#0D0D0D"
D_CARD2 = "#111111"
D_ROW = "#161616"
D_HEADER = "#1A1A1A"
D_BORDER = "#2A2A2A"
D_PURPLE = "#CC44FF"
D_PURPLE_H = "#AA22DD"
D_BLUE = "#00AAFF"
D_BLUE_H = "#0088DD"
D_GREEN = "#00FF88"
D_GREEN_H = "#00CC66"
D_YELLOW = "#FFE600"
D_PINK = "#FF44AA"
D_PINK_H = "#DD2288"
D_WHITE = "#FFFFFF"
D_DIM = "#888888"

L_BG = "#FFFFFF"
L_CARD = "#F4F4F8"
L_CARD2 = "#EAEAF2"
L_ROW = "#F9F9FC"
L_HEADER = "#E8E8F0"
L_BORDER = "#CCCCDD"
L_PURPLE_L = "#7B2FBE"
L_PURPLE_H_L = "#5E1F99"
L_BLUE_L = "#1565C0"
L_BLUE_H_L = "#0D47A1"
L_GREEN_L = "#1B7F3A"
L_GREEN_H_L = "#155C2B"
L_YELLOW_L = "#F59E0B"
L_PINK_L = "#C2185B"
L_PINK_H_L = "#880E4F"
L_DIM_L = "#555577"
L_TEXT = "#111122"

ctk.set_default_color_theme("blue")

def T(dark_val, light_val):
    return [light_val, dark_val]

def C(d, l=None):
    return [d, d if l is None else l]

PURPLE = T(D_PURPLE, L_PURPLE_L)
PURPLE_H = T(D_PURPLE_H, L_PURPLE_H_L)
BLUE = T(D_BLUE, L_BLUE_L)
BLUE_H = T(D_BLUE_H, L_BLUE_H_L)
GREEN = T(D_GREEN, L_GREEN_L)
GREEN_H = T(D_GREEN_H, L_GREEN_H_L)
YELLOW = T(D_YELLOW, L_YELLOW_L)
PINK = T(D_PINK, L_PINK_L)
PINK_H = T(D_PINK_H, L_PINK_H_L)
BG = T(D_BG, L_BG)
CARD = T(D_CARD, L_CARD)
CARD2 = T(D_CARD2, L_CARD2)
ROW = T(D_ROW, L_ROW)
HEADER = T(D_HEADER, L_HEADER)
BORDER = T(D_BORDER, L_BORDER)
TXT = T(D_WHITE, L_TEXT)
DIM = T(D_DIM, L_DIM_L)

STATUS_SAFE = T("#00FF88", "#1B7F3A")
STATUS_RISKY = T("#FFE600", "#F59E0B")
STATUS_IMPOSSIBLE = T("#FF44AA", "#C2185B")

# ── UI SCALE SYSTEM ──────────
class UIScale:
    _scale = 1.0
    
    @classmethod
    def set_scale(cls, value: float):
        cls._scale = max(0.7, min(1.5, value))
    
    @classmethod
    def get(cls) -> float:
        return cls._scale
    
    @classmethod
    def scaled(cls, base_value: int) -> int:
        return int(base_value * cls._scale)

# Grading system
GRADE_SCALE = [
    ("O", 80, 100, 10),
    ("A+", 70, 79, 9),
    ("A", 60, 69, 8),
    ("B+", 55, 59, 7),
    ("B", 50, 54, 6),
    ("C", 45, 49, 5),
    ("P", 40, 44, 4),
    ("F", 0, 39, 0),
    ("NA/Ab", -1, -1, 0),
]
GRADE_NAMES = [g[0] for g in GRADE_SCALE[:-1]]

def get_grade_from_marks(marks: float, total_marks: float = 100) -> Optional[str]:
    if marks is None:
        return None
    pct = (marks / total_marks) * 100 if total_marks else 0
    for grade, lo, hi, _ in GRADE_SCALE:
        if lo <= pct <= hi:
            return grade
    return "F"

def get_grade_point(grade: str) -> int:
    for g, _, _, gp in GRADE_SCALE:
        if g == grade:
            return gp
    return 0

def compute_grade_with_end_rule(total_marks_obtained: float,
                                total_marks_max: float,
                                end_marks: float,
                                is_practical: bool) -> Optional[str]:
    """Theory subjects fail if End < 35 regardless of total."""
    if not is_practical and end_marks < 35:
        return "F"
    if total_marks_max == 0:
        return "F"
    pct = (total_marks_obtained / total_marks_max) * 100
    for grade, lo, hi, _ in GRADE_SCALE:
        if lo <= pct <= hi:
            return grade
    return "F"


def is_subject_finalized(subj: dict) -> bool:
    """Check if a subject has all required marks filled.

    Theory subject is finalized if IA != '' AND Mid != '' AND End != ''.
    Practical subject is finalized if IA != '' AND End != ''.
    """
    is_practical = subj.get("is_practical", False)
    ia = subj.get("ia", "")
    end = subj.get("end", "")

    # All subjects need IA and End filled (non-empty strings)
    if ia == "" or end == "":
        return False

    # Theory subjects additionally need Mid
    if not is_practical:
        mid = subj.get("mid", "")
        if mid == "":
            return False

    return True


def compute_final_grade(subj: dict) -> Optional[str]:
    """Calculate the ACTUAL FINAL grade of a finalized subject.

    Uses the existing grading system and End>=35 rule.
    Returns None if the subject is not finalized.
    """
    if not is_subject_finalized(subj):
        return None

    is_practical = subj.get("is_practical", False)
    total_marks = subj.get("total_marks", 100)

    try:
        ia = float(subj.get("ia", 0) or 0)
        end = float(subj.get("end", 0) or 0)
        mid = float(subj.get("mid", 0) or 0) if not is_practical else 0
    except (ValueError, TypeError):
        return "F"

    # Calculate total using same formula as SGPA tab
    if is_practical:
        total = ia + end
    else:
        total = ia + mid + (end / 2)

    total = min(total, total_marks)

    return compute_grade_with_end_rule(total, total_marks, end, is_practical)

# Data management
DATA_FILE = Path(__file__).parent / "cgpa_data.json"

def load_data() -> dict:
    if DATA_FILE.exists():
        with open(DATA_FILE, "r", encoding='utf-8') as f:
            data = json.load(f)
            migrate_data(data)
            return data
    return {"semesters": {}, "settings": {"appearance_mode": "Dark", "ui_scale": 1.0}}

def migrate_data(data: dict):
    migrated = False
    if "settings" not in data:
        data["settings"] = {"appearance_mode": "Dark", "ui_scale": 1.0}
        migrated = True
    if "ui_scale" not in data.get("settings", {}):
        data["settings"]["ui_scale"] = 1.0
        migrated = True
    
    if "last_selected_semester" not in data.get("settings", {}):
        data["settings"]["last_selected_semester"] = "1"
        migrated = True
    
    if "semesters" in data:
        for sem_key, sem_data in data["semesters"].items():
            if isinstance(sem_data, dict) and "subjects" in sem_data:
                for subj in sem_data["subjects"]:
                    if "is_practical" not in subj:
                        subj["is_practical"] = False
                        migrated = True
                    if "credits" in subj and isinstance(subj["credits"], float):
                        subj["credits"] = int(subj["credits"])
                        migrated = True
    if migrated:
        save_data(data)

def save_data(data: dict):
    with open(DATA_FILE, "w", encoding='utf-8') as f:
        json.dump(data, f, indent=2)

class AutoSaveManager:
    def __init__(self, app, debounce_ms=500):
        self.app = app
        self.debounce_ms = debounce_ms
        self.timer = None
        
    def schedule_save(self):
        if self.timer:
            self.timer.cancel()
        self.timer = threading.Timer(
            self.debounce_ms / 1000.0,
            self.execute_save
        )
        self.timer.daemon = True
        self.timer.start()
        
    def execute_save(self):
        try:
            save_data(self.app.data)
        except Exception as e:
            print(f"Save error: {e}")
            
    def immediate_save(self):
        if self.timer:
            self.timer.cancel()
        self.execute_save()

# Main Application
class App(ctk.CTk):
    def __init__(self):
        super().__init__()
        self.title("CGPA Calculator V2")
        self.geometry("1050x700")
        self.minsize(950, 600)
        self.configure(fg_color=BG)

        self.data = load_data()
        
        saved_scale = self.data.get("settings", {}).get("ui_scale", 1.0)
        UIScale.set_scale(saved_scale)
        
        self.apply_saved_theme()
        self.auto_save = AutoSaveManager(self)
        self.current_page = None
        self.content_frame = None
        
        last_sem = self.data.get("settings", {}).get("last_selected_semester", "1")
        self.global_semester = ctk.StringVar(value=last_sem)
        self.global_semester.trace_add("write", self.on_global_semester_change)
        
        # Planner state
        self.plan_state = {}
        self.plan_rows_ref = []
        self._plan_distributing = False
        self.plan_results_frame = None
        self.plan_target_sgpa_entry = None
        
        self.build_sidebar_layout()
        self.show_page("dashboard")
        self.settings_win = None
        
    def on_global_semester_change(self, *args):
        new_sem = self.global_semester.get()
        self.data.setdefault("settings", {})["last_selected_semester"] = new_sem
        self.auto_save.schedule_save()
        
        if self.current_page == "sgpa":
            self.refresh_sgpa_tab()
        elif self.current_page == "planning":
            self.pred_load_subjects()
            self.plan_load_subjects()
    
    def build_sidebar_layout(self):
        self.grid_columnconfigure(1, weight=1)
        self.grid_rowconfigure(0, weight=1)
        
        sidebar_width = UIScale.scaled(200)
        self.sidebar = ctk.CTkFrame(self, width=sidebar_width, fg_color=CARD, corner_radius=0)
        self.sidebar.grid(row=0, column=0, sticky="nsew")
        self.sidebar.grid_rowconfigure(2, weight=1)
        self.sidebar.grid_columnconfigure(0, weight=1)
        
        header_height = UIScale.scaled(55)
        header_frame = ctk.CTkFrame(self.sidebar, fg_color=PURPLE, corner_radius=0, height=header_height)
        header_frame.grid(row=0, column=0, sticky="ew")
        header_frame.grid_propagate(False)
        
        ctk.CTkLabel(header_frame, text="📊 CGPA Calc",
                    font=ctk.CTkFont(size=UIScale.scaled(18), weight="bold"),
                    text_color=TXT).place(relx=0.5, rely=0.5, anchor="center")
        
        sem_selector_frame = ctk.CTkFrame(self.sidebar, fg_color=CARD2, corner_radius=UIScale.scaled(8))
        sem_selector_frame.grid(row=1, column=0, sticky="ew", padx=UIScale.scaled(10), pady=(UIScale.scaled(10), UIScale.scaled(6)))
        
        ctk.CTkLabel(sem_selector_frame, text="📚 Active Semester",
                    font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                    text_color=DIM).pack(anchor="w", padx=UIScale.scaled(8), pady=(UIScale.scaled(6), UIScale.scaled(2)))
        
        self.global_sem_dropdown = ctk.CTkOptionMenu(
            sem_selector_frame,
            values=[str(i) for i in range(1, 9)],
            variable=self.global_semester,
            command=lambda _: self.on_global_semester_dropdown_change(),
            fg_color=BLUE, button_color=BLUE_H, button_hover_color=BLUE_H,
            text_color=TXT, dropdown_fg_color=CARD, dropdown_text_color=TXT,
            font=ctk.CTkFont(size=UIScale.scaled(13), weight="bold"),
            corner_radius=UIScale.scaled(8), height=UIScale.scaled(34), width=UIScale.scaled(170)
        )
        self.global_sem_dropdown.pack(padx=UIScale.scaled(8), pady=(0, UIScale.scaled(6)))
        
        nav_frame = ctk.CTkScrollableFrame(self.sidebar, fg_color=CARD, corner_radius=0)
        nav_frame.grid(row=2, column=0, sticky="nsew", padx=UIScale.scaled(10), pady=UIScale.scaled(6))
        
        self.nav_buttons = {}
        nav_items = [
            ("dashboard", "🏠", "Dashboard"),
            ("cgpa", "📈", "Overall CGPA"),
            ("sgpa", "📝", "Semester SGPA"),
            ("planning", "🎯", "Planning"),
            ("settings", "⚙️", "Settings"),
        ]
        
        btn_height = UIScale.scaled(36)
        font_size = UIScale.scaled(12)
        
        for page_id, icon, label in nav_items:
            btn = ctk.CTkButton(
                nav_frame, text=f"{icon}  {label}",
                font=ctk.CTkFont(size=font_size, weight="bold"),
                fg_color=CARD2, hover_color=HEADER, text_color=TXT,
                anchor="w", height=btn_height, corner_radius=UIScale.scaled(8),
                command=lambda p=page_id: self.show_page(p)
            )
            btn.pack(fill="x", pady=(0, UIScale.scaled(5)))
            self.nav_buttons[page_id] = btn
        
        self.active_nav_button = None
        
        self.content_area = ctk.CTkFrame(self, fg_color=BG, corner_radius=0)
        self.content_area.grid(row=0, column=1, sticky="nsew", padx=UIScale.scaled(15), pady=UIScale.scaled(12))
        self.content_area.grid_columnconfigure(0, weight=1)
        self.content_area.grid_rowconfigure(0, weight=1)
        
        self.pages = {}
        
    def on_global_semester_dropdown_change(self):
        pass
        
    def show_page(self, page_id: str):
        if self.active_nav_button:
            self.active_nav_button.configure(fg_color=CARD2, text_color=TXT)
        if page_id in self.nav_buttons:
            self.nav_buttons[page_id].configure(fg_color=PURPLE, text_color=TXT)
            self.active_nav_button = self.nav_buttons[page_id]
        
        if self.content_frame:
            self.content_frame.destroy()
        
        self.content_frame = ctk.CTkFrame(self.content_area, fg_color=BG)
        self.content_frame.grid(row=0, column=0, sticky="nsew")
        self.content_frame.grid_columnconfigure(0, weight=1)
        self.content_frame.grid_rowconfigure(0, weight=1)
        
        self.current_page = page_id
        
        page_builders = {
            "dashboard": self.build_dashboard_page,
            "cgpa": self.build_cgpa_page,
            "sgpa": self.build_sgpa_page,
            "planning": self.build_planning_page,
            "settings": self.build_settings_page,
        }
        
        if page_id in page_builders:
            page_builders[page_id]()
    
    def apply_saved_theme(self):
        mode = self.data.get("settings", {}).get("appearance_mode", "Dark")
        ctk.set_appearance_mode(mode)
    
    # ─── DASHBOARD ─────────────
    def build_dashboard_page(self):
        frame = self.content_frame
        frame.grid_columnconfigure((0, 1), weight=1)
        frame.grid_rowconfigure(1, weight=1)
        
        ctk.CTkLabel(frame, text="🏠 Dashboard", font=ctk.CTkFont(size=UIScale.scaled(22), weight="bold"),
                    text_color=PURPLE).grid(row=0, column=0, columnspan=2, pady=(0, UIScale.scaled(10)), sticky="w")
        
        stats_frame = ctk.CTkFrame(frame, fg_color="transparent")
        stats_frame.grid(row=1, column=0, columnspan=2, sticky="nsew", pady=(0, UIScale.scaled(8)))
        stats_frame.grid_columnconfigure((0, 1), weight=1)
        
        cgpa = self.calculate_current_cgpa()
        semesters_count = len([s for s in self.data.get("semesters", {}).values() 
                              if isinstance(s, dict) and s.get("sgpa")])
        
        self.create_stat_card(stats_frame, "Current CGPA", f"{cgpa:.2f}" if cgpa else "--", "📈", PURPLE, 0, 0)
        self.create_stat_card(stats_frame, "Semesters", str(semesters_count), "📚", BLUE, 0, 1)
        
        info_scroll = ctk.CTkScrollableFrame(frame, label_text="📋 Semesters Overview", fg_color=CARD2,
                                           label_fg_color=BLUE, label_text_color=TXT, corner_radius=UIScale.scaled(10))
        info_scroll.grid(row=2, column=0, columnspan=2, sticky="nsew", pady=UIScale.scaled(8))
        frame.grid_rowconfigure(2, weight=1)
        
        semesters = self.data.get("semesters", {})
        if not semesters:
            ctk.CTkLabel(info_scroll, text="No data yet. Start adding SGPA values!",
                        font=ctk.CTkFont(size=UIScale.scaled(12)), text_color=DIM).pack(pady=UIScale.scaled(20))
        else:
            row_height = UIScale.scaled(32)
            current_sem = self.global_semester.get()
            
            for sem_key in sorted(semesters.keys(), key=lambda x: int(x)):
                sem_data = semesters[sem_key]
                sgpa = sem_data.get("sgpa", "--")
                
                sem_frame = ctk.CTkFrame(info_scroll, fg_color=ROW, corner_radius=UIScale.scaled(8))
                if sem_key == current_sem:
                    sem_frame.configure(fg_color=HEADER)
                sem_frame.pack(fill="x", pady=UIScale.scaled(4), padx=UIScale.scaled(4))
                
                ctk.CTkLabel(sem_frame, text=f"Sem {sem_key}", font=ctk.CTkFont(size=UIScale.scaled(13), weight="bold"),
                            text_color=YELLOW, width=UIScale.scaled(90), anchor="w").pack(side="left", padx=UIScale.scaled(10), pady=row_height//3)
                
                ctk.CTkLabel(sem_frame, text=f"SGPA: {sgpa}", font=ctk.CTkFont(size=UIScale.scaled(13), weight="bold"),
                            text_color=GREEN, width=UIScale.scaled(85), anchor="w").pack(side="left", padx=UIScale.scaled(10), pady=row_height//3)
                
                subjects_count = len(sem_data.get("subjects", []))
                ctk.CTkLabel(sem_frame, text=f"{subjects_count} subs", font=ctk.CTkFont(size=UIScale.scaled(11)),
                            text_color=DIM).pack(side="right", padx=UIScale.scaled(10), pady=row_height//3)
                
                sem_frame.bind("<Button-1>", lambda e, sk=sem_key: self.switch_to_semester(sk))
                for child in sem_frame.winfo_children():
                    child.bind("<Button-1>", lambda e, sk=sem_key: self.switch_to_semester(sk))
    
    def switch_to_semester(self, sem_key: str):
        self.global_semester.set(sem_key)
        self.show_page("sgpa")
    
    def create_stat_card(self, parent, title: str, value: str, icon: str, color, row: int, col: int):
        card = ctk.CTkFrame(parent, fg_color=CARD2, corner_radius=UIScale.scaled(10))
        card.grid(row=row, column=col, sticky="nsew", padx=UIScale.scaled(6), pady=UIScale.scaled(6))
        ctk.CTkLabel(card, text=f"{icon} {title}", font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                    text_color=DIM).pack(pady=(UIScale.scaled(10), UIScale.scaled(3)))
        ctk.CTkLabel(card, text=value, font=ctk.CTkFont(size=UIScale.scaled(28), weight="bold"),
                    text_color=color).pack(pady=(0, UIScale.scaled(10)))
        return card
    
    def calculate_current_cgpa(self) -> Optional[float]:
        semesters = self.data.get("semesters", {})
        weighted_sum = 0
        total_credits = 0
        
        for sem_key, sem_data in semesters.items():
            if isinstance(sem_data, dict):
                sgpa = sem_data.get("sgpa")
                if sgpa:
                    sem_credits = sum(s.get("credits", 0) for s in sem_data.get("subjects", []))
                    if sem_credits > 0:
                        weighted_sum += float(sgpa) * sem_credits
                        total_credits += sem_credits
                    else:
                        weighted_sum += float(sgpa)
                        total_credits += 1
        
        return weighted_sum / total_credits if total_credits > 0 else None
    
    # ─── OVERALL CGPA ─────────────
    def build_cgpa_page(self):
        frame = self.content_frame
        frame.grid_columnconfigure(0, weight=1)
        frame.grid_rowconfigure(2, weight=1)
        
        ctk.CTkLabel(frame, text="📈 Overall CGPA", font=ctk.CTkFont(size=UIScale.scaled(22), weight="bold"),
                    text_color=PURPLE).grid(row=0, column=0, pady=(0, UIScale.scaled(6)), sticky="w")
        
        ctk.CTkLabel(frame, text="Enter SGPA for each semester (auto-calculates)",
                    font=ctk.CTkFont(size=UIScale.scaled(11)), text_color=DIM).grid(row=1, column=0, pady=(0, UIScale.scaled(6)), sticky="w")
        
        self.cgpa_scroll = ctk.CTkScrollableFrame(frame, label_text="📚 Semesters", fg_color=CARD2,
                                                label_fg_color=PURPLE, label_text_color=TXT, corner_radius=UIScale.scaled(10))
        self.cgpa_scroll.grid(row=2, column=0, sticky="nsew", pady=(0, UIScale.scaled(6)))
        
        result_frame = ctk.CTkFrame(frame, fg_color=CARD2, corner_radius=UIScale.scaled(10))
        result_frame.grid(row=3, column=0, pady=(0, UIScale.scaled(6)), sticky="ew")
        
        self.cgpa_result_label = ctk.CTkLabel(result_frame, text="CGPA: --",
                                             font=ctk.CTkFont(size=UIScale.scaled(20), weight="bold"), text_color=GREEN)
        self.cgpa_result_label.pack(padx=UIScale.scaled(18), pady=UIScale.scaled(12))
        
        self.sem_entries = []
        self.build_cgpa_entries()
        self.calc_cgpa_realtime()
    
    def build_cgpa_entries(self):
        semesters = self.data.get("semesters", {})
        entry_height = UIScale.scaled(30)
        font_size = UIScale.scaled(12)
        
        for i in range(1, 9):
            sem_key = str(i)
            sem_data = semesters.get(sem_key, {})
            sgpa = sem_data.get("sgpa", "")
            sem_credits = sum(s.get("credits", 0) for s in sem_data.get("subjects", []))
            
            row_frame = ctk.CTkFrame(self.cgpa_scroll, fg_color=ROW, corner_radius=UIScale.scaled(8))
            row_frame.pack(fill="x", pady=UIScale.scaled(3), padx=UIScale.scaled(4))
            
            if sem_key == self.global_semester.get():
                row_frame.configure(fg_color=HEADER)
            
            ctk.CTkLabel(row_frame, text=f"Sem {i}", font=ctk.CTkFont(size=font_size, weight="bold"),
                        text_color=YELLOW, width=UIScale.scaled(75), anchor="w").pack(side="left", padx=UIScale.scaled(8), pady=entry_height//3)
            
            ctk.CTkLabel(row_frame, text=f"(Cr:{int(sem_credits)})", font=ctk.CTkFont(size=UIScale.scaled(10)),
                        text_color=DIM, width=UIScale.scaled(60), anchor="w").pack(side="left", padx=UIScale.scaled(4), pady=entry_height//3)
            
            ctk.CTkLabel(row_frame, text="SGPA:", font=ctk.CTkFont(size=font_size, weight="bold"),
                        text_color=TXT, width=UIScale.scaled(48), anchor="w").pack(side="left", padx=UIScale.scaled(6), pady=entry_height//3)
            
            sgpa_entry = ctk.CTkEntry(row_frame, width=UIScale.scaled(75), height=entry_height, fg_color=CARD,
                                      border_color=PURPLE, border_width=UIScale.scaled(1), text_color=TXT,
                                      placeholder_text_color=DIM, placeholder_text="--", font=ctk.CTkFont(size=font_size))
            sgpa_entry.pack(side="left", padx=UIScale.scaled(6), pady=entry_height//3)
            
            if sgpa != "":
                sgpa_entry.insert(0, str(sgpa))
            
            sgpa_entry.bind("<KeyRelease>", lambda e, sk=sem_key: self.on_sgpa_change(sk))
            sgpa_entry.bind("<FocusOut>", lambda e, sk=sem_key: self.on_sgpa_change(sk))
            
            row_frame.bind("<Button-1>", lambda e, sk=sem_key: self.global_semester.set(sk))
            sgpa_entry.bind("<Button-1>", lambda e, sk=sem_key: self.global_semester.set(sk))
            
            self.sem_entries.append({"sem_key": sem_key, "entry": sgpa_entry})
    
    def on_sgpa_change(self, sem_key: str):
        entry_data = next((e for e in self.sem_entries if e["sem_key"] == sem_key), None)
        if not entry_data:
            return
        
        sgpa_txt = entry_data["entry"].get().strip()
        
        if sgpa_txt:
            try:
                sgpa_val = float(sgpa_txt)
                if 0.0 <= sgpa_val <= 10.0:
                    self.data.setdefault("semesters", {}).setdefault(sem_key, {})["sgpa"] = sgpa_val
                else:
                    if sem_key in self.data.get("semesters", {}):
                        self.data["semesters"][sem_key].pop("sgpa", None)
            except ValueError:
                if sem_key in self.data.get("semesters", {}):
                    self.data["semesters"][sem_key].pop("sgpa", None)
        else:
            if sem_key in self.data.get("semesters", {}):
                self.data["semesters"][sem_key].pop("sgpa", None)
        
        self.calc_cgpa_realtime()
        self.auto_save.schedule_save()
    
    def calc_cgpa_realtime(self):
        weighted_sum = 0
        total_credits = 0
        
        for entry_data in self.sem_entries:
            sem_key = entry_data["sem_key"]
            sgpa_txt = entry_data["entry"].get().strip()
            
            if sgpa_txt:
                try:
                    sgpa = float(sgpa_txt)
                    sem_data = self.data.get("semesters", {}).get(sem_key, {})
                    sem_credits = sum(s.get("credits", 0) for s in sem_data.get("subjects", []))
                    
                    if sem_credits > 0:
                        weighted_sum += sgpa * sem_credits
                        total_credits += sem_credits
                    else:
                        weighted_sum += sgpa
                        total_credits += 1
                except ValueError:
                    continue
        
        if total_credits > 0:
            cgpa = weighted_sum / total_credits
            self.cgpa_result_label.configure(text=f"CGPA: {cgpa:.2f}")
        else:
            self.cgpa_result_label.configure(text="CGPA: --")
    
    # ══════════════════════════════════════
    # 🌟 SEMESTER SGPA
    # ════════════════════════════════════
    def build_sgpa_page(self):
        frame = self.content_frame
        frame.grid_columnconfigure(0, weight=1)
        frame.grid_rowconfigure(2, weight=1)
        
        ctk.CTkLabel(frame, text="📝 Semester SGPA", font=ctk.CTkFont(size=UIScale.scaled(22), weight="bold"),
                    text_color=BLUE).grid(row=0, column=0, pady=(0, UIScale.scaled(6)), sticky="w")
        
        control_frame = ctk.CTkFrame(frame, fg_color=CARD2, corner_radius=UIScale.scaled(10))
        control_frame.grid(row=1, column=0, pady=(0, UIScale.scaled(6)), sticky="ew")
        
        ctk.CTkLabel(control_frame, text="Active Semester:", font=ctk.CTkFont(size=UIScale.scaled(12), weight="bold"),
                    text_color=DIM).pack(side="left", padx=UIScale.scaled(8), pady=UIScale.scaled(8))
        
        self.sgpa_active_sem_label = ctk.CTkLabel(control_frame, text=f"Semester {self.global_semester.get()}",
                                                  font=ctk.CTkFont(size=UIScale.scaled(14), weight="bold"), text_color=PURPLE,
                                                  width=UIScale.scaled(100))
        self.sgpa_active_sem_label.pack(side="left", padx=UIScale.scaled(6), pady=UIScale.scaled(8))
        
        ctk.CTkLabel(control_frame, text="(Change from sidebar ↑)", font=ctk.CTkFont(size=UIScale.scaled(10)),
                    text_color=DIM).pack(side="left", padx=UIScale.scaled(4), pady=UIScale.scaled(8))
        
        ctk.CTkButton(control_frame, text="✏️ Edit Subjects", command=self.open_subject_editor, fg_color=BLUE,
                     hover_color=BLUE_H, text_color=TXT, font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                     corner_radius=UIScale.scaled(8), height=UIScale.scaled(30)).pack(side="right", padx=UIScale.scaled(10), pady=UIScale.scaled(8))
        
        self.subj_scroll = ctk.CTkScrollableFrame(frame, label_text="📖 Subjects", fg_color=CARD2,
                                                 label_fg_color=BLUE, label_text_color=TXT, corner_radius=UIScale.scaled(10))
        self.subj_scroll.grid(row=2, column=0, sticky="nsew", pady=(0, UIScale.scaled(6)))
        
        result_frame = ctk.CTkFrame(frame, fg_color=CARD2, corner_radius=UIScale.scaled(10))
        result_frame.grid(row=3, column=0, pady=(0, UIScale.scaled(6)), sticky="ew")
        
        self.sgpa_result_label = ctk.CTkLabel(result_frame, text="SGPA: --",
                                             font=ctk.CTkFont(size=UIScale.scaled(20), weight="bold"), text_color=GREEN)
        self.sgpa_result_label.pack(padx=UIScale.scaled(18), pady=UIScale.scaled(10))
        
        self.subj_rows = []
        self.refresh_sgpa_tab()
    
    def refresh_sgpa_tab(self):
        """Completely rebuild SGPA tab content."""
        sem_key = self.global_semester.get()
        
        if hasattr(self, 'sgpa_active_sem_label'):
            self.sgpa_active_sem_label.configure(text=f"Semester {sem_key}")
        
        self.subj_rows.clear()
        
        for widget in self.subj_scroll.winfo_children():
            widget.destroy()
        
        self.subj_scroll.update_idletasks()
        
        sem_data = self.data.get("semesters", {}).get(sem_key, {})
        subjects = sem_data.get("subjects", [])
        
        if not subjects:
            ctk.CTkLabel(self.subj_scroll, text="No subjects.\nClick 'Edit Subjects' to add.",
                        font=ctk.CTkFont(size=UIScale.scaled(11)), text_color=DIM,
                        justify="center").pack(pady=UIScale.scaled(25))
        else:
            self.build_sgpa_header()
            
            for i, subj in enumerate(subjects):
                self.build_subject_row(subj, i + 1)
        
        self.calc_sgpa_realtime()
    
    def load_semester_subjects(self, sem_key: str):
        self.refresh_sgpa_tab()
    
    def build_sgpa_header(self):
        header = ctk.CTkFrame(self.subj_scroll, fg_color=HEADER, corner_radius=UIScale.scaled(8))
        header.pack(fill="x", pady=(UIScale.scaled(3), UIScale.scaled(2)), padx=UIScale.scaled(4))
        
        headers = [("Subject", UIScale.scaled(120), "w"), ("Type", UIScale.scaled(55), "center"),
                  ("Cr", UIScale.scaled(35), "center"), ("IA", UIScale.scaled(52), "center"),
                  ("Mid", UIScale.scaled(52), "center"), ("End", UIScale.scaled(52), "center"),
                  ("Total", UIScale.scaled(58), "center"), ("Grade", UIScale.scaled(50), "center")]
        
        header_frame = ctk.CTkFrame(header, fg_color="transparent")
        header_frame.pack(fill="x", padx=UIScale.scaled(8), pady=UIScale.scaled(6))
        
        for col, (text, width, anchor) in enumerate(headers):
            ctk.CTkLabel(header_frame, text=text, font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                         text_color=PINK, width=width, anchor=anchor).grid(row=0, column=col, padx=UIScale.scaled(2))
    
    def build_subject_row(self, subj: dict, row_num: int):
        name = subj.get("name", "?")
        credits = int(subj.get("credits", 0))
        is_practical = subj.get("is_practical", False)
        total_marks = subj.get("total_marks", 100)
        
        row_frame = ctk.CTkFrame(self.subj_scroll, fg_color=ROW, corner_radius=UIScale.scaled(8))
        row_frame.pack(fill="x", pady=UIScale.scaled(2), padx=UIScale.scaled(4))
        
        content_frame = ctk.CTkFrame(row_frame, fg_color="transparent")
        content_frame.pack(fill="x", padx=UIScale.scaled(8), pady=UIScale.scaled(6))
        
        entry_h = UIScale.scaled(26)
        font_s = UIScale.scaled(11)
        
        ctk.CTkLabel(content_frame, text=name, font=ctk.CTkFont(size=font_s, weight="bold"),
                    text_color=TXT, width=UIScale.scaled(120), anchor="w").grid(row=0, column=0, padx=2)
        
        type_text = "Prac" if is_practical else "Thry"
        type_color = BLUE if is_practical else PURPLE
        ctk.CTkLabel(content_frame, text=type_text, font=ctk.CTkFont(size=UIScale.scaled(10), weight="bold"),
                    text_color=type_color, width=UIScale.scaled(55), anchor="center").grid(row=0, column=1, padx=2)
        
        ctk.CTkLabel(content_frame, text=str(credits), font=ctk.CTkFont(size=font_s, weight="bold"),
                    text_color=YELLOW, width=UIScale.scaled(35), anchor="center").grid(row=0, column=2, padx=2)
        
        ia_entry = ctk.CTkEntry(content_frame, width=UIScale.scaled(52), height=entry_h, placeholder_text="IA",
                               fg_color=CARD, border_color=BORDER, text_color=TXT, placeholder_text_color=DIM,
                               font=ctk.CTkFont(size=font_s))
        ia_entry.grid(row=0, column=3, padx=2)
        
        mid_entry = None
        if not is_practical:
            mid_entry = ctk.CTkEntry(content_frame, width=UIScale.scaled(52), height=entry_h, placeholder_text="Mid",
                                    fg_color=CARD, border_color=BORDER, text_color=TXT, placeholder_text_color=DIM,
                                    font=ctk.CTkFont(size=font_s))
            mid_entry.grid(row=0, column=4, padx=2)
        else:
            ctk.CTkLabel(content_frame, text="--", font=ctk.CTkFont(size=font_s), text_color=DIM,
                        width=UIScale.scaled(52), anchor="center").grid(row=0, column=4, padx=2)
        
        end_entry = ctk.CTkEntry(content_frame, width=UIScale.scaled(52), height=entry_h, placeholder_text="End",
                                fg_color=CARD, border_color=BORDER, text_color=TXT, placeholder_text_color=DIM,
                                font=ctk.CTkFont(size=font_s))
        end_entry.grid(row=0, column=5, padx=2)
        
        total_var = ctk.StringVar(value="")
        ctk.CTkLabel(content_frame, textvariable=total_var, font=ctk.CTkFont(size=font_s, weight="bold"),
                    text_color=YELLOW, width=UIScale.scaled(58), anchor="center").grid(row=0, column=6, padx=2)
        
        grade_label = ctk.CTkLabel(content_frame, text="--", font=ctk.CTkFont(size=font_s, weight="bold"),
                                  text_color=GREEN, width=UIScale.scaled(50), anchor="center")
        grade_label.grid(row=0, column=7, padx=2)
        
        stored_ia = subj.get("ia", "")
        stored_mid = subj.get("mid", "")
        stored_end = subj.get("end", "")
        
        ia_entry.insert(0, str(stored_ia) if stored_ia else "")
        if mid_entry:
            mid_entry.insert(0, str(stored_mid) if stored_mid else "")
        end_entry.insert(0, str(stored_end) if stored_end else "")
        
        row_data = {"frame": row_frame, "subject": subj, "is_practical": is_practical,
                   "ia_entry": ia_entry, "mid_entry": mid_entry, "end_entry": end_entry,
                   "total_var": total_var, "grade_label": grade_label}
        self.subj_rows.append(row_data)
        
        ia_entry.bind("<KeyRelease>", lambda e, r=row_data: self.on_mark_change(r))
        ia_entry.bind("<FocusOut>", lambda e, r=row_data: self.on_mark_change(r))
        if mid_entry:
            mid_entry.bind("<KeyRelease>", lambda e, r=row_data: self.on_mark_change(r))
            mid_entry.bind("<FocusOut>", lambda e, r=row_data: self.on_mark_change(r))
        end_entry.bind("<KeyRelease>", lambda e, r=row_data: self.on_mark_change(r))
        end_entry.bind("<FocusOut>", lambda e, r=row_data: self.on_mark_change(r))
        
        self.update_subject_total(row_data)
    
    def on_mark_change(self, row_data: dict):
        self.update_subject_total(row_data)
        self.calc_sgpa_realtime()
        self.save_subject_marks(row_data)
        self.auto_save.schedule_save()
    
    def update_subject_total(self, row_data: dict):
        try:
            ia = float(row_data["ia_entry"].get() or 0)
        except ValueError:
            ia = 0
        
        mid = 0
        if row_data["mid_entry"]:
            try:
                mid = float(row_data["mid_entry"].get() or 0)
            except ValueError:
                mid = 0
        
        try:
            end = float(row_data["end_entry"].get() or 0)
        except ValueError:
            end = 0
        
        subj = row_data["subject"]
        total_marks = subj.get("total_marks", 100)
        
        if row_data["is_practical"]:
            total = ia + end
        else:
            total = ia + mid + (end / 2)
        
        total = max(0, min(total, total_marks))
        row_data["total_var"].set(f"{total:.1f}")
        
        # Use new End≥35 rule
        grade = compute_grade_with_end_rule(total, total_marks, end, row_data["is_practical"])
        row_data["grade_label"].configure(text=grade or "--")
        
        if grade in ["O", "A+", "A", "B+"]:
            row_data["grade_label"].configure(text_color=STATUS_SAFE)
        elif grade in ["B", "C", "P"]:
            row_data["grade_label"].configure(text_color=STATUS_RISKY)
        else:
            row_data["grade_label"].configure(text_color=STATUS_IMPOSSIBLE)
    
    def save_subject_marks(self, row_data: dict):
        subj = row_data["subject"]
        subj["ia"] = row_data["ia_entry"].get().strip()
        if row_data["mid_entry"]:
            subj["mid"] = row_data["mid_entry"].get().strip()
        else:
            subj["mid"] = ""
        subj["end"] = row_data["end_entry"].get().strip()
    
    def calc_sgpa_realtime(self):
        sem_key = self.global_semester.get()
        
        if not self.subj_rows:
            self.sgpa_result_label.configure(text="SGPA: --")
            return
        
        total_weighted = 0
        total_credits = 0
        
        for row_data in self.subj_rows:
            subj = row_data["subject"]
            credit = subj.get("credits", 0)
            
            try:
                total = float(row_data["total_var"].get())
            except ValueError:
                total = 0
            
            grade = row_data["grade_label"].cget("text")
            gp = get_grade_point(grade) if grade != "--" else 0
            
            total_weighted += gp * credit
            total_credits += credit
        
        if total_credits > 0:
            sgpa = total_weighted / total_credits
            self.sgpa_result_label.configure(text=f"SGPA: {sgpa:.2f}")
            self.data.setdefault("semesters", {}).setdefault(sem_key, {})["sgpa"] = sgpa
        else:
            self.sgpa_result_label.configure(text="SGPA: --")
    
    def open_subject_editor(self):
        sem = self.global_semester.get()
        SubjectEditor(self, sem, self.on_subjects_saved)
    
    def on_subjects_saved(self, sem_key: str):
        self.auto_save.immediate_save()
        
        if self.current_page == "sgpa":
            self.refresh_sgpa_tab()
        
        if self.current_page == "planning":
            self.pred_load_subjects()
            self.plan_load_subjects()
    
    # ─── PLANNING PAGE ─────────────
    def build_planning_page(self):
        frame = self.content_frame
        frame.grid_columnconfigure(0, weight=1)
        frame.grid_rowconfigure(1, weight=1)
        
        ctk.CTkLabel(frame, text="🎯 Planning", font=ctk.CTkFont(size=UIScale.scaled(22), weight="bold"),
                    text_color=GREEN).grid(row=0, column=0, pady=(0, UIScale.scaled(8)), sticky="w")
        
        self.planning_tabs = ctk.CTkTabview(frame, fg_color=CARD, segmented_button_fg_color=CARD2,
                                           segmented_button_selected_color=BLUE, segmented_button_selected_hover_color=BLUE_H,
                                           segmented_button_unselected_color=CARD2, segmented_button_unselected_hover_color=HEADER,
                                           text_color=TXT, corner_radius=UIScale.scaled(10))
        self.planning_tabs.grid(row=1, column=0, sticky="nsew", pady=UIScale.scaled(6))
        
        subj_pred_frame = self.planning_tabs.add("Subject Grade")
        sgpa_pred_frame = self.planning_tabs.add("SGPA Planning")
        
        self.build_planning_subj(subj_pred_frame)
        self.build_planning_sgpa(sgpa_pred_frame)
    
    def build_planning_subj(self, parent):
        scroll = ctk.CTkScrollableFrame(parent, label_text="📖 Subject Grade Prediction", fg_color=CARD2,
                                       label_fg_color=BLUE, label_text_color=TXT, corner_radius=UIScale.scaled(10))
        scroll.pack(fill="both", expand=True)
        
        ctk.CTkLabel(scroll, text="Select subject, enter marks, see requirements.",
                    font=ctk.CTkFont(size=UIScale.scaled(11)), text_color=DIM).pack(pady=UIScale.scaled(6), anchor="w", padx=UIScale.scaled(8))
        
        sel_frame = ctk.CTkFrame(scroll, fg_color=ROW, corner_radius=UIScale.scaled(8))
        sel_frame.pack(fill="x", pady=UIScale.scaled(5), padx=UIScale.scaled(8))
        
        ctk.CTkLabel(sel_frame, text="Sem:", font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                    text_color=DIM).pack(side="left", padx=UIScale.scaled(6), pady=UIScale.scaled(8))
        
        pred_sem_dd = ctk.CTkOptionMenu(sel_frame, values=[str(i) for i in range(1, 9)], variable=self.global_semester,
                                        command=lambda _: self.pred_load_subjects(), fg_color=PURPLE, button_color=PURPLE_H,
                                        button_hover_color=PURPLE_H, text_color=TXT, dropdown_fg_color=CARD,
                                        dropdown_text_color=TXT, corner_radius=UIScale.scaled(8), height=UIScale.scaled(28),
                                        width=UIScale.scaled(80))
        pred_sem_dd.pack(side="left", padx=4, pady=UIScale.scaled(8))
        
        ctk.CTkLabel(sel_frame, text="(Synced)", font=ctk.CTkFont(size=UIScale.scaled(9)),
                    text_color=DIM).pack(side="left", padx=UIScale.scaled(4), pady=UIScale.scaled(8))
        
        ctk.CTkLabel(sel_frame, text="Subject:", font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                    text_color=DIM).pack(side="left", padx=(UIScale.scaled(12), 4), pady=UIScale.scaled(8))
        
        self.pred_subj_var = ctk.StringVar()
        self.pred_subj_dd = ctk.CTkOptionMenu(sel_frame, values=[], variable=self.pred_subj_var,
                                             command=self.pred_update_details, fg_color=BLUE, button_color=BLUE_H,
                                             button_hover_color=BLUE_H, text_color=TXT, dropdown_fg_color=CARD,
                                             dropdown_text_color=TXT, corner_radius=UIScale.scaled(8), height=UIScale.scaled(28),
                                             width=UIScale.scaled(150))
        self.pred_subj_dd.pack(side="left", padx=4, pady=UIScale.scaled(8))
        
        marks_frame = ctk.CTkFrame(scroll, fg_color=ROW, corner_radius=UIScale.scaled(8))
        marks_frame.pack(fill="x", pady=UIScale.scaled(5), padx=UIScale.scaled(8))
        
        entry_w = UIScale.scaled(65)
        entry_h = UIScale.scaled(28)
        
        ctk.CTkLabel(marks_frame, text="IA:", font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                    text_color=DIM).pack(side="left", padx=UIScale.scaled(5), pady=UIScale.scaled(8))
        self.pred_ia_entry = ctk.CTkEntry(marks_frame, width=entry_w, height=entry_h, placeholder_text="IA",
                                          fg_color=CARD, border_color=PURPLE, text_color=TXT, placeholder_text_color=DIM,
                                          font=ctk.CTkFont(size=UIScale.scaled(11)))
        self.pred_ia_entry.pack(side="left", padx=4, pady=UIScale.scaled(8))
        
        self.pred_mid_label = ctk.CTkLabel(marks_frame, text="Mid:", font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                                          text_color=DIM)
        self.pred_mid_label.pack(side="left", padx=UIScale.scaled(5), pady=UIScale.scaled(8))
        self.pred_mid_entry = ctk.CTkEntry(marks_frame, width=entry_w, height=entry_h, placeholder_text="Mid",
                                          fg_color=CARD, border_color=PURPLE, text_color=TXT, placeholder_text_color=DIM,
                                          font=ctk.CTkFont(size=UIScale.scaled(11)))
        self.pred_mid_entry.pack(side="left", padx=4, pady=UIScale.scaled(8))
        
        ctk.CTkLabel(marks_frame, text="End:", font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                    text_color=DIM).pack(side="left", padx=UIScale.scaled(5), pady=UIScale.scaled(8))
        self.pred_end_entry = ctk.CTkEntry(marks_frame, width=entry_w, height=entry_h, placeholder_text="End",
                                          fg_color=CARD, border_color=PURPLE, text_color=TXT, placeholder_text_color=DIM,
                                          font=ctk.CTkFont(size=UIScale.scaled(11)))
        self.pred_end_entry.pack(side="left", padx=4, pady=UIScale.scaled(8))
        
        target_frame = ctk.CTkFrame(scroll, fg_color=ROW, corner_radius=UIScale.scaled(8))
        target_frame.pack(fill="x", pady=UIScale.scaled(5), padx=UIScale.scaled(8))
        
        ctk.CTkLabel(target_frame, text="Target:", font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                    text_color=DIM).pack(side="left", padx=UIScale.scaled(6), pady=UIScale.scaled(8))
        
        self.pred_target_grade = ctk.StringVar(value="O")
        self.pred_grade_dd = ctk.CTkOptionMenu(target_frame, values=GRADE_NAMES, variable=self.pred_target_grade,
                                              command=self.pred_calc_required, fg_color=GREEN, button_color=GREEN_H,
                                              button_hover_color=GREEN_H, text_color=[L_BG, D_BG], dropdown_fg_color=CARD,
                                              dropdown_text_color=TXT, corner_radius=UIScale.scaled(8), height=UIScale.scaled(28),
                                              width=UIScale.scaled(80))
        self.pred_grade_dd.pack(side="left", padx=4, pady=UIScale.scaled(8))
        
        self.pred_result_label = ctk.CTkLabel(scroll, text="", font=ctk.CTkFont(size=UIScale.scaled(11)),
                                             wraplength=550, justify="left", text_color=TXT)
        self.pred_result_label.pack(pady=UIScale.scaled(8), padx=UIScale.scaled(8), fill="x")
        
        self.pred_ia_entry.bind("<KeyRelease>", lambda e: self.pred_refresh_grades())
        self.pred_ia_entry.bind("<FocusOut>", lambda e: self.pred_refresh_grades())
        self.pred_mid_entry.bind("<KeyRelease>", lambda e: self.pred_refresh_grades())
        self.pred_mid_entry.bind("<FocusOut>", lambda e: self.pred_refresh_grades())
        self.pred_end_entry.bind("<KeyRelease>", lambda e: self.pred_refresh_grades())
        self.pred_end_entry.bind("<FocusOut>", lambda e: self.pred_refresh_grades())
        
        self.pred_load_subjects()
    
    def pred_load_subjects(self):
        sem = self.global_semester.get()
        subs = self.data.get("semesters", {}).get(sem, {}).get("subjects", [])
        names = [s.get("name", "") for s in subs if s.get("name")]
        
        if names:
            self.pred_subj_dd.configure(values=names)
            self.pred_subj_var.set(names[0])
        else:
            self.pred_subj_dd.configure(values=["--"])
            self.pred_subj_var.set("--")
        
        self.pred_update_details()
        self.pred_refresh_grades()
    
    def pred_update_details(self, _=None):
        subj_name = self.pred_subj_var.get()
        if subj_name == "--":
            self.pred_ia_entry.delete(0, "end")
            self.pred_mid_entry.delete(0, "end")
            self.pred_end_entry.delete(0, "end")
            self.pred_mid_entry.configure(state="normal")
            return
        
        sem = self.global_semester.get()
        subs = self.data.get("semesters", {}).get(sem, {}).get("subjects", [])
        subj = next((s for s in subs if s.get("name") == subj_name), None)
        
        if subj:
            ia = subj.get("ia", "")
            mid = subj.get("mid", "")
            end = subj.get("end", "")
            
            self.pred_ia_entry.delete(0, "end")
            self.pred_ia_entry.insert(0, str(ia) if ia else "")
            self.pred_mid_entry.delete(0, "end")
            self.pred_mid_entry.insert(0, str(mid) if mid else "")
            self.pred_end_entry.delete(0, "end")
            self.pred_end_entry.insert(0, str(end) if end else "")
            
            is_practical = subj.get("is_practical", False)
            if is_practical:
                self.pred_mid_entry.configure(state="disabled")
                self.pred_mid_label.configure(text="--")
            else:
                self.pred_mid_entry.configure(state="normal")
                self.pred_mid_label.configure(text="Mid:")
        
        self.pred_refresh_grades()
    
    def pred_refresh_grades(self):
        subj_name = self.pred_subj_var.get()
        if subj_name == "--":
            return
        
        sem = self.global_semester.get()
        subs = self.data.get("semesters", {}).get(sem, {}).get("subjects", [])
        subj = next((s for s in subs if s.get("name") == subj_name), None)
        
        if not subj:
            return
        
        total_marks = subj.get("total_marks", 100)
        is_practical = subj.get("is_practical", False)
        end_max = subj.get("end_max", 100)
        
        try:
            ia = float(self.pred_ia_entry.get() or 0)
        except ValueError:
            ia = 0
        
        mid = 0
        if not is_practical:
            try:
                mid = float(self.pred_mid_entry.get() or 0)
            except ValueError:
                mid = 0
        
        # New: recalculate possible grades with End≥35 rule
        possible_grades = []
        if not is_practical and end_max < 35:
            # Theory can never pass
            possible_grades = []
        else:
            if is_practical:
                max_total_passing = min(ia + end_max, total_marks)
            else:
                max_total_passing = min(ia + mid + (end_max / 2), total_marks)
            
            for g, lo, hi, _ in GRADE_SCALE[:-1]:
                needed_total = (lo / 100) * total_marks
                if max_total_passing >= needed_total:
                    possible_grades.append(g)
        
        possible_grades = [g for g in possible_grades if g != "F"]  # remove F
        
        if possible_grades:
            self.pred_grade_dd.configure(values=possible_grades)
            current = self.pred_target_grade.get()
            if current not in possible_grades:
                self.pred_target_grade.set(possible_grades[0])
        else:
            self.pred_grade_dd.configure(values=["Not Possible"])
            self.pred_target_grade.set("Not Possible")
        
        self.pred_calc_required()
        self.auto_save.schedule_save()
    
    def pred_calc_required(self, _=None):
        subj_name = self.pred_subj_var.get()
        if subj_name == "--":
            self.pred_result_label.configure(text="No subject selected.")
            return
        
        if self.pred_target_grade.get() == "Not Possible":
            self.pred_result_label.configure(text="❌ No passing grade achievable with current marks / End limit.")
            return
        
        sem = self.global_semester.get()
        subs = self.data.get("semesters", {}).get(sem, {}).get("subjects", [])
        subj = next((s for s in subs if s.get("name") == subj_name), None)
        
        if not subj:
            self.pred_result_label.configure(text="Subject not found.")
            return
        
        total_marks = subj.get("total_marks", 100)
        is_practical = subj.get("is_practical", False)
        
        if is_practical:
            ia_max = subj.get("ia_max", 50)
            end_max = subj.get("end_max", 50)
        else:
            ia_max = subj.get("ia_max", 25)
            mid_max = subj.get("mid_max", 25)
            end_max = subj.get("end_max", 100)
        
        try:
            ia = float(self.pred_ia_entry.get()) if self.pred_ia_entry.get().strip() else None
        except ValueError:
            ia = None
        
        mid = None
        if not is_practical:
            try:
                mid = float(self.pred_mid_entry.get()) if self.pred_mid_entry.get().strip() else None
            except ValueError:
                mid = None
        
        try:
            end = float(self.pred_end_entry.get()) if self.pred_end_entry.get().strip() else None
        except ValueError:
            end = None
        
        target_grade = self.pred_target_grade.get()
        min_pct = None
        for g, lo, hi, _ in GRADE_SCALE:
            if g == target_grade:
                min_pct = lo
                break
        
        if min_pct is None:
            self.pred_result_label.configure(text="Invalid grade.")
            return
        
        min_needed = (min_pct / 100) * total_marks
        results = []
        
        if is_practical:
            ia_val = ia if ia is not None else 0
            end_val = end if end is not None else 0
            current_total = ia_val + end_val
            
            if ia is not None and end is not None:
                if current_total >= min_needed:
                    results.append(f"✅ Already achieve {target_grade}! Total: {current_total:.1f}/{total_marks}")
                else:
                    results.append(f"❌ Cannot achieve {target_grade}. Shortage: {min_needed - current_total:.1f}")
            elif ia is not None:
                needed_end = min_needed - ia_val
                if 0 <= needed_end <= end_max:
                    results.append(f"📌 Need End ≥ {needed_end:.1f} / {end_max}")
                elif needed_end < 0:
                    results.append(f"✅ IA alone exceeds {target_grade}!")
                else:
                    results.append(f"❌ Impossible! Need End ≥ {needed_end:.1f} (max: {end_max})")
            elif end is not None:
                needed_ia = min_needed - end_val
                if 0 <= needed_ia <= ia_max:
                    results.append(f"📌 Need IA ≥ {needed_ia:.1f} / {ia_max}")
                elif needed_ia < 0:
                    results.append(f"✅ End alone exceeds {target_grade}!")
                else:
                    results.append(f"❌ Impossible! Need IA ≥ {needed_ia:.1f} (max: {ia_max})")
            else:
                results.append(f"📌 Need total ≥ {min_needed:.1f} / {total_marks}")
        else:
            ia_val = ia if ia is not None else 0
            mid_val = mid if mid is not None else 0
            end_val = end if end is not None else 0
            current_total = ia_val + mid_val + (end_val / 2)
            
            # Apply End≥35 rule to achievable check
            end_needed_for_grade = 2 * (min_needed - ia_val - mid_val)
            required_end = max(0, end_needed_for_grade)
            if required_end < 35:
                required_end = 35
            
            filled = sum(1 for x in [ia, mid, end] if x is not None)
            
            if filled == 3:
                if current_total >= min_needed and (end_val >= 35):
                    results.append(f"✅ Achieve {target_grade}! Total: {current_total:.1f}")
                else:
                    if current_total < min_needed:
                        results.append(f"❌ Need {min_needed - current_total:.1f} more marks")
                    if end_val < 35:
                        results.append("❌ End < 35 → fail by rule")
            elif filled == 2:
                if ia is None:
                    needed_ia = min_needed - mid_val - (end_val / 2)
                    if 0 <= needed_ia <= ia_max and end_val >= 35:
                        results.append(f"📌 Need IA ≥ {needed_ia:.1f} / {ia_max}")
                    else:
                        if needed_ia < 0:
                            results.append("IA can be 0")
                        elif needed_ia > ia_max:
                            results.append(f"❌ Would need IA = {needed_ia:.1f} (max: {ia_max})")
                        if end_val < 35:
                            results.append("❌ End < 35 → fail")
                elif mid is None:
                    needed_mid = min_needed - ia_val - (end_val / 2)
                    if 0 <= needed_mid <= mid_max and end_val >= 35:
                        results.append(f"📌 Need Mid ≥ {needed_mid:.1f} / {mid_max}")
                    else:
                        if needed_mid > mid_max:
                            results.append(f"❌ Would need Mid = {needed_mid:.1f} (max: {mid_max})")
                        if end_val < 35:
                            results.append("❌ End < 35 → fail")
                else:
                    needed_end = 2 * (min_needed - ia_val - mid_val)
                    if 0 <= needed_end <= end_max:
                        required = max(needed_end, 35)
                        if required <= end_max:
                            results.append(f"📌 Need End ≥ {required:.1f} / {end_max}")
                        else:
                            results.append(f"❌ Would need End = {required:.1f} (max: {end_max})")
                    else:
                        results.append(f"❌ Would need End = {needed_end:.1f} (max: {end_max})")
            else:
                results.append(f"📌 To achieve {target_grade}: need total ≥ {min_needed:.1f}")
                results.append(f"   Formula: IA + Mid + End/2 ≥ {min_needed:.1f}")
                results.append(f"   End must also be ≥ 35")
        
        self.pred_result_label.configure(text="\n".join(results))
    
    def build_planning_sgpa(self, parent):
        outer = ctk.CTkFrame(parent, fg_color="transparent")
        outer.pack(fill="both", expand=True, padx=UIScale.scaled(6), pady=UIScale.scaled(6))
        outer.grid_columnconfigure((0, 1), weight=1)
        outer.grid_rowconfigure(0, weight=1)
        
        left_scroll = ctk.CTkScrollableFrame(outer, label_text="📋 Inputs", fg_color=CARD2,
                                           label_fg_color=PURPLE, label_text_color=TXT, corner_radius=UIScale.scaled(10))
        left_scroll.grid(row=0, column=0, sticky="nsew", padx=(0, UIScale.scaled(6)))
        
        top_frame = ctk.CTkFrame(left_scroll, fg_color="transparent")
        top_frame.pack(pady=UIScale.scaled(6), fill="x", padx=UIScale.scaled(6))
        
        ctk.CTkLabel(top_frame, text="Semester:", font=ctk.CTkFont(size=UIScale.scaled(12), weight="bold"),
                    text_color=DIM).pack(side="left", padx=6)
        
        plan_sem_dd = ctk.CTkOptionMenu(top_frame, values=[str(i) for i in range(1, 9)], variable=self.global_semester,
                                       command=lambda _: self.plan_load_subjects(), fg_color=PURPLE, button_color=PURPLE_H,
                                       button_hover_color=PURPLE_H, text_color=TXT, dropdown_fg_color=CARD,
                                       dropdown_text_color=TXT, font=ctk.CTkFont(size=UIScale.scaled(11)),
                                       corner_radius=UIScale.scaled(8), height=UIScale.scaled(30), width=UIScale.scaled(85))
        plan_sem_dd.pack(side="left", padx=6)
        
        ctk.CTkLabel(top_frame, text="(Synced)", font=ctk.CTkFont(size=UIScale.scaled(9)), text_color=DIM).pack(side="left", padx=4)
        
        target_frame = ctk.CTkFrame(left_scroll, fg_color=ROW, corner_radius=UIScale.scaled(8))
        target_frame.pack(fill="x", pady=UIScale.scaled(6), padx=UIScale.scaled(6))
        
        ctk.CTkLabel(target_frame, text="Target SGPA:", font=ctk.CTkFont(size=UIScale.scaled(12), weight="bold"),
                    text_color=TXT).pack(side="left", padx=UIScale.scaled(8), pady=UIScale.scaled(8))
        
        self.plan_target_sgpa_entry = ctk.CTkEntry(target_frame, width=UIScale.scaled(85), height=UIScale.scaled(30),
                                                  placeholder_text="e.g. 8.5", fg_color=CARD, border_color=YELLOW,
                                                  border_width=UIScale.scaled(1), text_color=TXT, placeholder_text_color=DIM,
                                                  font=ctk.CTkFont(size=UIScale.scaled(11)))
        self.plan_target_sgpa_entry.pack(side="left", padx=6, pady=UIScale.scaled(8))
        
        ctk.CTkButton(target_frame, text="🔍 Analyze", command=self.plan_perform_analysis, fg_color=PURPLE,
                     hover_color=PURPLE_H, text_color=TXT, font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                     corner_radius=UIScale.scaled(8), height=UIScale.scaled(30)).pack(side="left", padx=8, pady=UIScale.scaled(8))
        
        self.plan_info_label = ctk.CTkLabel(left_scroll, text="", font=ctk.CTkFont(size=UIScale.scaled(11)),
                                           justify="left", wraplength=350, anchor="w", text_color=DIM)
        self.plan_info_label.pack(pady=4, padx=8, fill="x")
        
        right_scroll = ctk.CTkScrollableFrame(outer, label_text="🎯 Results", fg_color=CARD2,
                                            label_fg_color=GREEN, label_text_color=[L_BG, D_BG],
                                            corner_radius=UIScale.scaled(10))
        right_scroll.grid(row=0, column=1, sticky="nsew", padx=(UIScale.scaled(6), 0))
        
        self.plan_results_frame = ctk.CTkFrame(right_scroll, fg_color="transparent")
        self.plan_results_frame.pack(fill="both", expand=True, padx=UIScale.scaled(4), pady=UIScale.scaled(4))
        
        self.plan_rows = []
        self.plan_load_subjects()
    
    def plan_load_subjects(self):
        self.plan_rows.clear()
        sem = self.global_semester.get()
        subjects = self.data.get("semesters", {}).get(sem, {}).get("subjects", [])
        
        if not subjects:
            self.plan_info_label.configure(text="No subjects found.\nAdd via Semester SGPA → Edit.")
            self.plan_rows_ref = []
            return
        
        self.plan_rows_ref = subjects  # for planner to use
        lines = ["Subjects:\n"]
        for subj in subjects:
            is_practical = subj.get("is_practical", False)
            type_str = "[P]" if is_practical else "[T]"

            # Check if subject is finalized (all required marks filled)
            if is_subject_finalized(subj):
                final_grade = compute_final_grade(subj) or "F"
                lines.append(f"• {subj['name']} {type_str} Cr:{int(subj.get('credits', 0))} Final:{final_grade}")
            else:
                # Show best possible grade for unfinished subjects
                ia = subj.get("ia", "") or "0"
                mid = subj.get("mid", "") or "0"
                end_max = subj.get("end_max", 100)
                total_marks = subj.get("total_marks", 100)
                
                try:
                    ia_f = float(ia)
                    mid_f = float(mid) if not is_practical else 0
                    end_f = float(end_max)
                    
                    if is_practical:
                        best = min(ia_f + end_f, total_marks)
                    else:
                        best = min(ia_f + mid_f + (end_f / 2), total_marks)
                    
                    best_grade = get_grade_from_marks(best, total_marks) or "F"
                except (ValueError, TypeError):
                    best = 0
                    best_grade = "F"
                
                lines.append(f"• {subj['name']} {type_str} Cr:{int(subj.get('credits', 0))} Best:{best_grade}")
            
            self.plan_rows.append(subj)
        
        self.plan_info_label.configure(text="\n".join(lines))
    
    # ─── Interactive SGPA Planner ─────────────
    def plan_perform_analysis(self):
        target_txt = self.plan_target_sgpa_entry.get().strip()
        if not target_txt:
            self._plan_show_warning("Enter target SGPA.")
            return
        try:
            target_val = float(target_txt)
        except ValueError:
            self._plan_show_warning("Invalid number.")
            return
        if not 0.0 <= target_val <= 10.0:
            self._plan_show_warning("Target must be 0-10.")
            return

        subjects = self.plan_rows_ref
        if not subjects:
            self._plan_show_warning("No subjects loaded.")
            return

        total_credits = sum(s.get("credits", 0) for s in subjects)
        if total_credits == 0:
            self._plan_show_warning("All credits are 0.")
            return

        # Build initial state
        self.plan_state.clear()
        for subj in subjects:
            name = subj["name"]
            is_practical = subj.get("is_practical", False)
            ia = float(subj.get("ia", 0) or 0)
            mid = float(subj.get("mid", 0) or 0) if not is_practical else 0
            end_max = float(subj.get("end_max", 100))
            total_marks = subj.get("total_marks", 100)
            credits = subj.get("credits", 0)

            # Check if subject is finalized (all required marks already filled)
            finalized = is_subject_finalized(subj)

            if finalized:
                # Finalized subjects: use their actual entered End mark,
                # auto-lock them, and mark as manual so redistribution
                # never modifies their target End marks.
                actual_end = float(subj.get("end", 0) or 0)
                self.plan_state[name] = {
                    "is_practical": is_practical,
                    "credits": credits,
                    "ia": ia,
                    "mid": mid,
                    "end_max": end_max,
                    "total_marks": total_marks,
                    "target_end": actual_end,
                    "locked": True,       # auto-locked
                    "manual": True,       # redistribution never modifies
                    "finalized": True     # flag for UI rendering
                }
            else:
                # Unfinished subjects: behave as before
                self.plan_state[name] = {
                    "is_practical": is_practical,
                    "credits": credits,
                    "ia": ia,
                    "mid": mid,
                    "end_max": end_max,
                    "total_marks": total_marks,
                    "target_end": 0.0,
                    "locked": False,
                    "manual": False,
                    "finalized": False
                }

        if not self._plan_redistribute(target_val):
            self._plan_show_warning(f"Target SGPA {target_val:.2f} cannot be reached even with maximum End marks.")
            return

        self._plan_build_result_ui()

    def _plan_show_warning(self, msg):
        for w in self.plan_results_frame.winfo_children():
            w.destroy()
        ctk.CTkLabel(self.plan_results_frame, text=msg, text_color=YELLOW,
                     font=ctk.CTkFont(size=UIScale.scaled(12))).pack(pady=20)

    def _plan_redistribute(self, target_sgpa):
        self._plan_distributing = True
        try:
            total_credits = sum(st["credits"] for st in self.plan_state.values())
            required_points = target_sgpa * total_credits

            locked_points = 0.0
            for name, st in self.plan_state.items():
                if st["locked"] or st["manual"]:
                    gp = self._plan_grade_point_for_end(
                        st["ia"], st["mid"], st["target_end"],
                        st["is_practical"], st["end_max"], st["total_marks"]
                    )
                    locked_points += gp * st["credits"]

            remaining = required_points - locked_points
            if remaining < 0:
                return False

            unlocked = [(n, s) for n, s in self.plan_state.items()
                        if not s["locked"] and not s["manual"]]
            unlocked.sort(key=lambda x: -x[1]["credits"])

            assigned_gp = {n: 0 for n, _ in unlocked}
            total_assigned = 0.0

            max_gp = {}
            for name, st in unlocked:
                max_gp[name] = self._plan_grade_point_for_end(
                    st["ia"], st["mid"], st["end_max"],
                    st["is_practical"], st["end_max"], st["total_marks"]
                )

            changed = True
            while total_assigned < remaining and changed:
                changed = False
                for name, st in unlocked:
                    if total_assigned >= remaining:
                        break
                    current = assigned_gp[name]
                    next_gp = None
                    for gp in range(int(current) + 1, int(max_gp[name]) + 1):
                        min_end = self._plan_min_end_for_grade(
                            st["ia"], st["mid"], gp,
                            st["is_practical"], st["end_max"], st["total_marks"]
                        )
                        if min_end is not None and min_end <= st["end_max"]:
                            next_gp = gp
                            break
                    if next_gp is not None:
                        total_assigned -= current * st["credits"]
                        assigned_gp[name] = next_gp
                        total_assigned += next_gp * st["credits"]
                        changed = True

            if total_assigned < remaining:
                return False

            for name, st in unlocked:
                gp = assigned_gp[name]
                end = self._plan_min_end_for_grade(
                    st["ia"], st["mid"], gp,
                    st["is_practical"], st["end_max"], st["total_marks"]
                )
                self.plan_state[name]["target_end"] = max(0, end)
                self.plan_state[name]["manual"] = False  # reset manual flag

            return True
        finally:
            self._plan_distributing = False

    def _plan_grade_point_for_end(self, ia, mid, end, is_practical, end_max, total_marks):
        if is_practical:
            total = ia + end
        else:
            total = ia + mid + (end / 2)
        grade = compute_grade_with_end_rule(min(total, total_marks), total_marks, end, is_practical)
        return get_grade_point(grade)

    def _plan_min_end_for_grade(self, ia, mid, target_gp, is_practical, end_max, total_marks):
        candidates = [(g, lo, gp) for g, lo, hi, gp in GRADE_SCALE if gp == target_gp]
        if not candidates:
            return None
        best_end = None
        for g, lo, _ in candidates:
            needed_total = (lo / 100) * total_marks
            if is_practical:
                required = needed_total - ia
            else:
                required = 2 * (needed_total - ia - mid)
            required = max(0, required)
            if not is_practical and required < 35:
                required = 35
            if required <= end_max:
                if best_end is None or required < best_end:
                    best_end = required
        return best_end

    def _plan_build_result_ui(self):
        for w in self.plan_results_frame.winfo_children():
            w.destroy()

        target_sgpa_val = float(self.plan_target_sgpa_entry.get())
        total_credits = sum(s["credits"] for s in self.plan_state.values())

        # header
        header = ctk.CTkFrame(self.plan_results_frame, fg_color=HEADER, corner_radius=UIScale.scaled(8))
        header.pack(fill="x", pady=(0, 4))
        cols = [("Subject", 130), ("Cr", 40), ("Target End", 80), ("Lock", 50)]
        for i, (text, width) in enumerate(cols):
            ctk.CTkLabel(header, text=text, font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                         text_color=PINK, width=UIScale.scaled(width), anchor="center" if i > 0 else "w"
                        ).grid(row=0, column=i, padx=2, pady=4)

        for name, st in self.plan_state.items():
            is_finalized = st.get("finalized", False)
            row = ctk.CTkFrame(self.plan_results_frame, fg_color=ROW, corner_radius=UIScale.scaled(8))
            row.pack(fill="x", pady=2)

            # Show name with finalized indicator
            name_display = f"{name} 🔒" if is_finalized else name
            name_color = DIM if is_finalized else TXT
            ctk.CTkLabel(row, text=name_display, font=ctk.CTkFont(size=UIScale.scaled(12), weight="bold"),
                         text_color=name_color, width=UIScale.scaled(130), anchor="w"
                        ).grid(row=0, column=0, padx=UIScale.scaled(6), pady=UIScale.scaled(6), sticky="w")
            ctk.CTkLabel(row, text=str(st["credits"]), font=ctk.CTkFont(size=UIScale.scaled(12)),
                         text_color=YELLOW, width=UIScale.scaled(40), anchor="center"
                        ).grid(row=0, column=1, padx=2, pady=UIScale.scaled(6))

            end_var = ctk.DoubleVar(value=st["target_end"])

            if is_finalized:
                # Finalized subjects: show actual end mark in a read-only (disabled) entry
                end_entry = ctk.CTkEntry(row, width=UIScale.scaled(60), height=UIScale.scaled(28),
                                         textvariable=end_var,
                                         fg_color=CARD, border_color=DIM, text_color=DIM,
                                         font=ctk.CTkFont(size=UIScale.scaled(12)))
                end_entry.grid(row=0, column=2, padx=2, pady=UIScale.scaled(6))
                end_entry.configure(state="disabled")  # read-only
            else:
                # Unfinished subjects: editable entry as before
                end_entry = ctk.CTkEntry(row, width=UIScale.scaled(60), height=UIScale.scaled(28),
                                         textvariable=end_var,
                                         fg_color=CARD, border_color=BORDER, text_color=TXT,
                                         font=ctk.CTkFont(size=UIScale.scaled(12)))
                end_entry.grid(row=0, column=2, padx=2, pady=UIScale.scaled(6))
                end_entry.bind("<FocusOut>", lambda e, n=name: self._plan_on_entry_change(n))
                end_entry.bind("<Return>", lambda e, n=name: self._plan_on_entry_change(n))

            lock_var = ctk.BooleanVar(value=st["locked"])
            lock_cb = ctk.CTkCheckBox(row, text="", variable=lock_var,
                                      onvalue=True, offvalue=False,
                                      command=lambda n=name: self._plan_on_lock_toggle(n),
                                      width=UIScale.scaled(30), height=UIScale.scaled(24),
                                      checkmark_color=[L_BG, D_BG], fg_color=PURPLE)
            lock_cb.grid(row=0, column=3, padx=UIScale.scaled(4), pady=UIScale.scaled(6))

            if is_finalized:
                # Finalized subjects: checkbox is checked and disabled (cannot be unchecked)
                lock_cb.configure(state="disabled")

            st["_end_var"] = end_var
            st["_lock_var"] = lock_var

        pred_sgpa = self._plan_compute_current_sgpa()
        self._plan_summary_label = ctk.CTkLabel(
            self.plan_results_frame,
            text=f"🎯 Predicted SGPA: {pred_sgpa:.2f}  (Target: {target_sgpa_val:.2f})",
            font=ctk.CTkFont(size=UIScale.scaled(13), weight="bold"),
            text_color=GREEN if abs(pred_sgpa - target_sgpa_val) < 0.001 else YELLOW
        )
        self._plan_summary_label.pack(pady=6)

    def _plan_on_entry_change(self, subject_name):
        if self._plan_distributing:
            return
        st = self.plan_state[subject_name]
        # Finalized subjects must never be modified via entry changes
        if st.get("finalized", False):
            return
        try:
            new_end = float(st["_end_var"].get())
        except (ValueError, ctk.TclError):
            new_end = 0.0
        new_end = max(0, min(new_end, st["end_max"]))
        st["target_end"] = new_end
        st["manual"] = True
        target = float(self.plan_target_sgpa_entry.get())
        feasible = self._plan_redistribute(target)
        if not feasible:
            self._plan_summary_label.configure(text="⚠️ Target SGPA not achievable with current distribution.",
                                               text_color=STATUS_IMPOSSIBLE)
        else:
            for n, stt in self.plan_state.items():
                # Skip updating finalized subjects' entry vars
                if stt.get("finalized", False):
                    continue
                var = stt["_end_var"]
                if var.get() != stt["target_end"]:
                    var.set(stt["target_end"])
            self._plan_summary_label.configure(text=f"🎯 Predicted SGPA: {self._plan_compute_current_sgpa():.2f}",
                                               text_color=STATUS_SAFE)

    def _plan_on_lock_toggle(self, subject_name):
        st = self.plan_state[subject_name]
        # Finalized subjects cannot be unlocked
        if st.get("finalized", False):
            # Force lock back on
            st["_lock_var"].set(True)
            return
        st["locked"] = st["_lock_var"].get()
        if not st["locked"]:
            st["manual"] = False
        target = float(self.plan_target_sgpa_entry.get())
        self._plan_redistribute(target)
        for n, stt in self.plan_state.items():
            # Skip updating finalized subjects' entry vars
            if stt.get("finalized", False):
                continue
            var = stt["_end_var"]
            if var.get() != stt["target_end"]:
                var.set(stt["target_end"])
        self._plan_summary_label.configure(text=f"🎯 Predicted SGPA: {self._plan_compute_current_sgpa():.2f}")

    def _plan_compute_current_sgpa(self):
        points = 0
        credits = 0
        for st in self.plan_state.values():
            gp = self._plan_grade_point_for_end(
                st["ia"], st["mid"], st["target_end"],
                st["is_practical"], st["end_max"], st["total_marks"]
            )
            points += gp * st["credits"]
            credits += st["credits"]
        return points / credits if credits else 0.0
    
    # ─── SETTINGS ─────────────
    def build_settings_page(self):
        frame = self.content_frame
        frame.grid_columnconfigure(0, weight=1)
        frame.grid_rowconfigure(1, weight=1)
        
        ctk.CTkLabel(frame, text="⚙️ Settings", font=ctk.CTkFont(size=UIScale.scaled(22), weight="bold"),
                    text_color=PURPLE).grid(row=0, column=0, pady=(0, UIScale.scaled(12)), sticky="w")
        
        settings_scroll = ctk.CTkScrollableFrame(frame, fg_color=CARD2, corner_radius=UIScale.scaled(10))
        settings_scroll.grid(row=1, column=0, sticky="nsew", pady=UIScale.scaled(6))
        
        appearance_frame = ctk.CTkFrame(settings_scroll, fg_color=ROW, corner_radius=UIScale.scaled(10))
        appearance_frame.pack(fill="x", pady=UIScale.scaled(6), padx=UIScale.scaled(8))
        
        ctk.CTkLabel(appearance_frame, text="🎨 Appearance Mode", font=ctk.CTkFont(size=UIScale.scaled(14), weight="bold"),
                    text_color=TXT).pack(anchor="w", padx=UIScale.scaled(12), pady=(UIScale.scaled(10), UIScale.scaled(4)))
        
        self.mode_var = ctk.StringVar(value=self.data.get("settings", {}).get("appearance_mode", "Dark"))
        mode_dropdown = ctk.CTkOptionMenu(appearance_frame, values=["Dark", "Light", "System"], variable=self.mode_var,
                                         command=self.change_appearance_mode, fg_color=PURPLE, button_color=PURPLE_H,
                                         button_hover_color=PURPLE_H, text_color=TXT, dropdown_fg_color=CARD,
                                         dropdown_text_color=TXT, font=ctk.CTkFont(size=UIScale.scaled(12)),
                                         corner_radius=UIScale.scaled(8), height=UIScale.scaled(32), width=UIScale.scaled(160))
        mode_dropdown.pack(padx=UIScale.scaled(12), pady=(0, UIScale.scaled(10)))
        
        scale_frame = ctk.CTkFrame(settings_scroll, fg_color=ROW, corner_radius=UIScale.scaled(10))
        scale_frame.pack(fill="x", pady=UIScale.scaled(6), padx=UIScale.scaled(8))
        
        ctk.CTkLabel(scale_frame, text="📐 UI Scale", font=ctk.CTkFont(size=UIScale.scaled(14), weight="bold"),
                    text_color=TXT).pack(anchor="w", padx=UIScale.scaled(12), pady=(UIScale.scaled(10), UIScale.scaled(4)))
        
        ctk.CTkLabel(scale_frame, text="Adjust interface size (requires restart):",
                    font=ctk.CTkFont(size=UIScale.scaled(11)), text_color=DIM).pack(anchor="w", padx=UIScale.scaled(12))
        
        scale_control = ctk.CTkFrame(scale_frame, fg_color="transparent")
        scale_control.pack(fill="x", padx=UIScale.scaled(12), pady=UIScale.scaled(6))
        
        self.scale_var = ctk.DoubleVar(value=UIScale.get())
        
        scale_slider = ctk.CTkSlider(scale_control, from_=0.7, to=1.5, number_of_steps=16, variable=self.scale_var,
                                    command=self.on_scale_change, width=UIScale.scaled(180), height=UIScale.scaled(20))
        scale_slider.pack(side="left", padx=(0, UIScale.scaled(10)))
        
        self.scale_label = ctk.CTkLabel(scale_control, text=f"{UIScale.get():.1f}x",
                                       font=ctk.CTkFont(size=UIScale.scaled(12), weight="bold"), text_color=BLUE,
                                       width=UIScale.scaled(40))
        self.scale_label.pack(side="left")
        
        ctk.CTkButton(scale_frame, text="✅ Apply Scale", command=self.apply_ui_scale, fg_color=GREEN,
                     hover_color=GREEN_H, text_color=[L_BG, D_BG], font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                     corner_radius=UIScale.scaled(8), height=UIScale.scaled(30)).pack(padx=UIScale.scaled(12), pady=(0, UIScale.scaled(10)))
        
        data_frame = ctk.CTkFrame(settings_scroll, fg_color=ROW, corner_radius=UIScale.scaled(10))
        data_frame.pack(fill="x", pady=UIScale.scaled(6), padx=UIScale.scaled(8))
        
        ctk.CTkLabel(data_frame, text="💾 Data", font=ctk.CTkFont(size=UIScale.scaled(14), weight="bold"),
                    text_color=TXT).pack(anchor="w", padx=UIScale.scaled(12), pady=(UIScale.scaled(10), UIScale.scaled(4)))
        
        ctk.CTkButton(data_frame, text="📁 Open Data Folder", command=self.open_data_location, fg_color=BLUE,
                     hover_color=BLUE_H, text_color=TXT, font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                     corner_radius=UIScale.scaled(8), height=UIScale.scaled(32)).pack(fill="x", padx=UIScale.scaled(12), pady=4)
        
        ctk.CTkButton(data_frame, text="🗑️ Clear All Data", command=self.confirm_clear_data, fg_color=PINK,
                     hover_color=PINK_H, text_color=TXT, font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                     corner_radius=UIScale.scaled(8), height=UIScale.scaled(32)).pack(fill="x", padx=UIScale.scaled(12), pady=(0, UIScale.scaled(10)))
    
    def on_scale_change(self, value):
        self.scale_label.configure(text=f"{value:.1f}x")
    
    def apply_ui_scale(self):
        new_scale = self.scale_var.get()
        UIScale.set_scale(new_scale)
        self.data["settings"]["ui_scale"] = new_scale
        self.auto_save.immediate_save()
        
        messagebox.showinfo("Scale Changed", f"UI scale set to {new_scale:.1f}x\n\nPlease restart for full effect.")
    
    def change_appearance_mode(self, mode: str):
        ctk.set_appearance_mode(mode)
        self.data.setdefault("settings", {})["appearance_mode"] = mode
        self.auto_save.immediate_save()
    
    def open_data_location(self):
        import subprocess, sys
        path = DATA_FILE.parent
        if sys.platform == "win32":
            subprocess.run(["explorer", str(path)])
        elif sys.platform == "darwin":
            subprocess.run(["open", str(path)])
        else:
            subprocess.run(["xdg-open", str(path)])
    
    def confirm_clear_data(self):
        answer = messagebox.askyesno("Confirm Clear", "Delete ALL data? This cannot be undone!", icon="warning")
        if answer:
            self.data = {"semesters": {}, "settings": {"appearance_mode": "Dark", "ui_scale": UIScale.get(), "last_selected_semester": "1"}}
            self.auto_save.immediate_save()
            messagebox.showinfo("Cleared", "All data cleared.")


# ═══════════════════════════════════ Subject Editor ═══════════════════════════════
class SubjectEditor(ctk.CTkToplevel):
    def __init__(self, parent_app, sem_key, callback):
        super().__init__(parent_app)
        self.parent_app = parent_app
        self.sem_key = sem_key
        self.callback = callback
        
        self.title(f"Edit Subjects - Sem {sem_key}")
        self.geometry("800x520")
        self.configure(fg_color=BG)
        
        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(1, weight=1)
        
        header = ctk.CTkFrame(self, fg_color=PURPLE, corner_radius=0)
        header.grid(row=0, column=0, sticky="ew")
        header.grid_propagate(False)
        header.configure(height=UIScale.scaled(45))
        
        ctk.CTkLabel(header, text=f"📚 Semester {sem_key} - Editor",
                    font=ctk.CTkFont(size=UIScale.scaled(15), weight="bold"), text_color=TXT).place(relx=0.5, rely=0.5, anchor="center")
        
        instr = ctk.CTkLabel(self, text="Add/edit subjects. Configure marking scheme.",
                            font=ctk.CTkFont(size=UIScale.scaled(11)), text_color=DIM)
        instr.grid(row=0, column=0, pady=(UIScale.scaled(52), UIScale.scaled(3)), sticky="w", padx=UIScale.scaled(12))
        
        self.scroll = ctk.CTkScrollableFrame(self, label_text="Subjects List", fg_color=CARD2,
                                            label_fg_color=BLUE, label_text_color=TXT, corner_radius=UIScale.scaled(10))
        self.scroll.grid(row=1, column=0, sticky="nsew", padx=UIScale.scaled(12), pady=UIScale.scaled(4))
        
        self.rows = []
        self.load_subjects()
        
        btn_frame = ctk.CTkFrame(self, fg_color=CARD2, corner_radius=UIScale.scaled(10))
        btn_frame.grid(row=2, column=0, pady=UIScale.scaled(8), sticky="ew", padx=UIScale.scaled(12))
        
        ctk.CTkButton(btn_frame, text="➕ Add", command=self.add_row, fg_color=BLUE, hover_color=BLUE_H,
                     text_color=TXT, font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                     corner_radius=UIScale.scaled(8), height=UIScale.scaled(32)).pack(side="left", padx=8, pady=8)
        
        ctk.CTkButton(btn_frame, text="🗑️ Delete Last", command=self.delete_last_row, fg_color=PINK,
                     hover_color=PINK_H, text_color=TXT, font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                     corner_radius=UIScale.scaled(8), height=UIScale.scaled(32)).pack(side="left", padx=8, pady=8)
        
        ctk.CTkButton(btn_frame, text="✅ Save & Close", command=self.save_and_close, fg_color=GREEN,
                     hover_color=GREEN_H, text_color=[L_BG, D_BG], font=ctk.CTkFont(size=UIScale.scaled(11), weight="bold"),
                     corner_radius=UIScale.scaled(8), height=UIScale.scaled(32)).pack(side="right", padx=8, pady=8)
    
    def load_subjects(self):
        for row in self.rows:
            row["frame"].destroy()
        self.rows.clear()
        
        sem_data = self.parent_app.data.setdefault("semesters", {}).setdefault(self.sem_key, {})
        subjects = sem_data.get("subjects", [])
        
        if subjects:
            for subj in subjects:
                self.create_row(subj)
        else:
            self.create_row()
    
    def create_row(self, subj=None):
        f = ctk.CTkFrame(self.scroll, fg_color=ROW, corner_radius=UIScale.scaled(8))
        f.pack(fill="x", pady=UIScale.scaled(3), padx=UIScale.scaled(4))
        
        entry_h = UIScale.scaled(28)
        font_s = UIScale.scaled(11)
        
        ctk.CTkLabel(f, text="Name:", font=ctk.CTkFont(size=font_s, weight="bold"), text_color=DIM,
                    width=UIScale.scaled(40)).grid(row=0, column=0, padx=3, pady=6, sticky="e")
        
        name_entry = ctk.CTkEntry(f, width=UIScale.scaled(140), height=entry_h, placeholder_text="Subject name",
                                 fg_color=CARD, border_color=BORDER, text_color=TXT, placeholder_text_color=DIM,
                                 font=ctk.CTkFont(size=font_s))
        name_entry.grid(row=0, column=1, padx=3, pady=6)
        
        ctk.CTkLabel(f, text="Cr:", font=ctk.CTkFont(size=font_s, weight="bold"), text_color=DIM,
                    width=UIScale.scaled(22)).grid(row=0, column=2, padx=3, pady=6, sticky="e")
        
        cred_entry = ctk.CTkEntry(f, width=UIScale.scaled(42), height=entry_h, placeholder_text="4",
                                 fg_color=CARD, border_color=BORDER, text_color=TXT, placeholder_text_color=DIM,
                                 font=ctk.CTkFont(size=font_s))
        cred_entry.grid(row=0, column=3, padx=3, pady=6)
        
        prac_var = ctk.BooleanVar(value=False)
        prac_check = ctk.CTkCheckBox(f, text="Practical", variable=prac_var, onvalue=True, offvalue=False,
                                     checkmark_color=[L_BG, D_BG], fg_color=PURPLE, hover_color=PURPLE_H,
                                     text_color=TXT, font=ctk.CTkFont(size=font_s, weight="bold"),
                                     command=lambda v=prac_var, row=f: self.toggle_practical(v, row))
        prac_check.grid(row=0, column=4, padx=6, pady=6)
        
        labels_and_entries = [("IA:", "ia_max", "25"), ("Mid:", "mid_max", "25"), ("End:", "end_max", "100"), ("Total:", "total", "100")]
        
        temp_entries = {}
        mid_label_ref = None
        
        for idx, (label_text, attr, default) in enumerate(labels_and_entries):
            col = 5 + idx * 2
            lbl = ctk.CTkLabel(f, text=label_text, font=ctk.CTkFont(size=UIScale.scaled(10)), text_color=DIM,
                              width=UIScale.scaled(28))
            lbl.grid(row=0, column=col, padx=2, pady=6, sticky="e")
            
            entry = ctk.CTkEntry(f, width=UIScale.scaled(48), height=entry_h, placeholder_text=default,
                                fg_color=CARD, border_color=BORDER, text_color=TXT, placeholder_text_color=DIM,
                                font=ctk.CTkFont(size=UIScale.scaled(10)))
            entry.grid(row=0, column=col+1, padx=2, pady=6)
            
            if attr == "mid_max":
                mid_label_ref = lbl
            
            temp_entries[attr] = entry
        
        row_data = {
            "frame": f, "name": name_entry, "credits": cred_entry, "is_practical": prac_var,
            "prac_check": prac_check, "ia_max": temp_entries["ia_max"], "mid_max": temp_entries["mid_max"],
            "mid_label": mid_label_ref, "end_max": temp_entries["end_max"], "total": temp_entries["total"],
        }
        
        if subj:
            name_entry.insert(0, subj.get("name", ""))
            cred_entry.insert(0, str(int(subj.get("credits", 0))))
            temp_entries["total"].insert(0, str(subj.get("total_marks", "100")))
            temp_entries["ia_max"].insert(0, str(subj.get("ia_max", "25")))
            temp_entries["mid_max"].insert(0, str(subj.get("mid_max", "25")))
            temp_entries["end_max"].insert(0, str(subj.get("end_max", "100")))
            
            is_prac = subj.get("is_practical", False)
            prac_var.set(is_prac)
            
            if is_prac:
                self.toggle_practical_for_row(
                    prac_var,
                    f,
                    temp_entries["mid_max"]
                )
        else:
            temp_entries["total"].insert(0, "100")
            temp_entries["ia_max"].insert(0, "25")
            temp_entries["mid_max"].insert(0, "25")
            temp_entries["end_max"].insert(0, "100")
        
        self.rows.append(row_data)
    
    def toggle_practical(self, var, row_frame):
        row_data = next((r for r in self.rows if r["frame"] is row_frame), None)
        if not row_data:
            return
        
        is_practical = var.get()
        if is_practical:
            row_data["mid_max"].configure(state="disabled")
            row_data["mid_max"].delete(0, "end")
            row_data["mid_label"].configure(text="--")
            
            if not row_data["ia_max"].get():
                row_data["ia_max"].insert(0, "50")
            if not row_data["end_max"].get():
                row_data["end_max"].insert(0, "50")
        else:
            row_data["mid_max"].configure(state="normal")
            row_data["mid_label"].configure(text="Mid:")
            
            if not row_data["ia_max"].get():
                row_data["ia_max"].insert(0, "25")
            if not row_data["mid_max"].get():
                row_data["mid_max"].insert(0, "25")
            if not row_data["end_max"].get():
                row_data["end_max"].insert(0, "100")
    
    def toggle_practical_for_row(self, var, row_frame, mid_entry):
        if var.get():
            mid_entry.configure(state="disabled")
            for child in row_frame.winfo_children():
                if isinstance(child, ctk.CTkLabel) and child.cget("text") == "Mid:":
                    child.configure(text="--")
                    break
    
    def add_row(self):
        self.create_row()
    
    def delete_last_row(self):
        if self.rows:
            row = self.rows.pop()
            row["frame"].destroy()
    
    def save_and_close(self):
        new_subs = []
        
        for row_data in self.rows:
            name = row_data["name"].get().strip()
            if not name:
                continue
            
            try:
                credits = int(float(row_data["credits"].get() or 0))
            except (ValueError, TypeError):
                credits = 0
            
            try:
                total_marks = float(row_data["total"].get() or 100)
            except (ValueError, TypeError):
                total_marks = 100
            
            is_practical = row_data["is_practical"].get()
            
            ia_max = row_data["ia_max"].get().strip()
            mid_max = row_data["mid_max"].get().strip() if not is_practical else ""
            end_max = row_data["end_max"].get().strip()
            
            subj = {
                "name": name,
                "credits": credits,
                "total_marks": total_marks,
                "is_practical": is_practical,
                "ia_max": float(ia_max) if ia_max else (50 if is_practical else 25),
                "mid_max": (
                    float(mid_max)
                    if mid_max and not is_practical
                    else 0
                ),
                "end_max": float(end_max) if end_max else (50 if is_practical else 100),
                "ia": "",
                "mid": "",
                "end": "",
                "use_total": False
            }
            
            sem_data = self.parent_app.data.setdefault("semesters", {}).setdefault(self.sem_key, {})
            existing_subs = sem_data.get("subjects", [])
            old_subj = next((s for s in existing_subs if s.get("name") == name), None)
            
            if old_subj:
                subj["ia"] = old_subj.get("ia", "")
                subj["mid"] = old_subj.get("mid", "") if not is_practical else ""
                subj["end"] = old_subj.get("end", "")
            
            new_subs.append(subj)
        
        self.parent_app.data.setdefault("semesters", {}).setdefault(self.sem_key, {})["subjects"] = new_subs
        self.parent_app.auto_save.immediate_save()
        self.callback(self.sem_key)
        self.destroy()


if __name__ == "__main__":
    app = App()
    app.mainloop()