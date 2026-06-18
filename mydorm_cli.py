import os
import sys
from datetime import datetime, timedelta

# Fallback check for 'rich' library to make CLI gorgeous if available
try:
    from rich.console import Console
    from rich.table import Table
    from rich.panel import Panel
    from rich import print as rprint
    HAS_RICH = True
    console = Console()
except ImportError:
    HAS_RICH = False

# 1. Mock Data Structures
# Registered Students (학번 및 이름)
STUDENTS = {
    "20260000": "임현도",
    "20260001": "김철수",
    "20260002": "이영희",
    "20260003": "박민수",
    "20260004": "최지우",
    "20260005": "정다은"
}

# Facility Categories and Durations (minutes)
FACILITY_DURATIONS = {
    "세탁기": 40,
    "건조기": 40,
    "학습실 좌석": 60,
    "공용 주방": 30
}

# Facilities Status Dictionary
# Each item has: status ('사용 가능' or '사용 중'), user (student_id or None), start_time, end_time
facilities = {
    "세탁실": {
        "1번 세탁기": {"status": "사용 가능", "user": None, "start_time": None, "end_time": None},
        "2번 세탁기": {"status": "사용 중", "user": "20260002", "start_time": datetime.now() - timedelta(minutes=15), "end_time": datetime.now() + timedelta(minutes=25)},
        "3번 세탁기": {"status": "사용 가능", "user": None, "start_time": None, "end_time": None},
        "1번 건조기": {"status": "사용 가능", "user": None, "start_time": None, "end_time": None},
        "2번 건조기": {"status": "사용 가능", "user": None, "start_time": None, "end_time": None},
    },
    "학습실": {
        "1번 좌석": {"status": "사용 가능", "user": None, "start_time": None, "end_time": None},
        "2번 좌석": {"status": "사용 중", "user": "20260003", "start_time": datetime.now() - timedelta(minutes=45), "end_time": datetime.now() + timedelta(minutes=15)},
        "3번 좌석": {"status": "사용 가능", "user": None, "start_time": None, "end_time": None},
        "4번 좌석": {"status": "사용 가능", "user": None, "start_time": None, "end_time": None},
    },
    "공용 주방": {
        "1번 인덕션": {"status": "사용 가능", "user": None, "start_time": None, "end_time": None},
        "2번 인덕션": {"status": "사용 가능", "user": None, "start_time": None, "end_time": None},
    }
}

# Active login session
current_user_id = None
current_user_name = None

def get_facility_type(name):
    if "세탁기" in name:
        return "세탁기"
    elif "건조기" in name:
        return "건조기"
    elif "좌석" in name:
        return "학습실 좌석"
    elif "인덕션" in name:
        return "공용 주방"
    return "기타"

def cleanup_expired_bookings():
    now = datetime.now()
    for category, items in facilities.items():
        for name, info in items.items():
            if info["status"] == "사용 중" and info["end_time"]:
                if now > info["end_time"]:
                    info["status"] = "사용 가능"
                    info["user"] = None
                    info["start_time"] = None
                    info["end_time"] = None

def print_header(title):
    if HAS_RICH:
        console.print(Panel(f"[bold green]{title}[/bold green]", expand=False))
    else:
        print("\n" + "=" * 40)
        print(f" {title} ")
        print("=" * 40)

def print_message(msg, style="info"):
    if HAS_RICH:
        color = "green" if style == "success" else "red" if style == "error" else "yellow"
        rprint(f"[{color}]{msg}[/{color}]")
    else:
        prefix = "✔ " if style == "success" else "❌ " if style == "error" else "ℹ "
        print(f"{prefix}{msg}")

def login():
    global current_user_id, current_user_name
    print_header("학생 인증 (Login)")
    
    student_id = input("학번을 입력하세요 (예: 20260000): ").strip()
    name = input("이름을 입력하세요: ").strip()
    
    if student_id not in STUDENTS:
        print_message("등록되지 않은 학번입니다. 회원가입을 먼저 진행해 주세요.", "error")
        return False
        
    if STUDENTS[student_id] != name:
        print_message("학번과 이름이 일치하지 않습니다.", "error")
        return False
        
    current_user_id = student_id
    current_user_name = name
    print_message(f"인증 성공! {name} 학생님 환영합니다.", "success")
    return True

def signup():
    print_header("회원가입 (Sign Up)")
    
    student_id = input("등록할 학번을 입력하세요 (예: 20261234): ").strip()
    if not student_id:
        print_message("학번은 필수 입력 사항입니다.", "error")
        return False
        
    if student_id in STUDENTS:
        print_message("이미 등록된 학번입니다.", "error")
        return False
        
    name = input("등록할 이름을 입력하세요 (예: 홍길동): ").strip()
    if not name:
        print_message("이름은 필수 입력 사항입니다.", "error")
        return False
        
    STUDENTS[student_id] = name
    print_message(f"회원가입 완료! 학번: {student_id}, 이름: {name}으로 로그인 하실 수 있습니다.", "success")
    return True

def show_status():
    cleanup_expired_bookings()
    print_header("실시간 시설 상태 조회")
    
    if HAS_RICH:
        table = Table(title="MyDorm 공용 시설 현황")
        table.add_column("구분", style="cyan")
        table.add_column("시설/기기명", style="magenta")
        table.add_column("상태", style="bold")
        table.add_column("사용자", style="yellow")
        table.add_column("남은 시간", style="green")
        
        for category, items in facilities.items():
            for name, info in items.items():
                status_str = info["status"]
                status_style = "green" if status_str == "사용 가능" else "red"
                
                remaining = "-"
                user_display = "-"
                if info["status"] == "사용 중" and info["end_time"]:
                    user_id = info["user"]
                    user_display = f"{STUDENTS.get(user_id, '외부인')} ({user_id})"
                    rem_td = info["end_time"] - datetime.now()
                    rem_mins = int(rem_td.total_seconds() / 60)
                    if rem_mins > 0:
                        remaining = f"{rem_mins}분 남음"
                    else:
                        remaining = "종료 임박"
                
                table.add_row(
                    category,
                    name,
                    f"[{status_style}]{status_str}[/{status_style}]",
                    user_display,
                    remaining
                )
        console.print(table)
    else:
        print(f"{'구분':<10} | {'시설/기기명':<12} | {'상태':<8} | {'사용자':<15} | {'남은 시간'}")
        print("-" * 70)
        for category, items in facilities.items():
            for name, info in items.items():
                status_str = info["status"]
                user_display = "-"
                remaining = "-"
                if info["status"] == "사용 중" and info["end_time"]:
                    user_id = info["user"]
                    user_display = f"{STUDENTS.get(user_id, '외부인')}({user_id})"
                    rem_td = info["end_time"] - datetime.now()
                    rem_mins = int(rem_td.total_seconds() / 60)
                    remaining = f"{rem_mins}분 남음" if rem_mins > 0 else "종료 임박"
                print(f"{category:<10} | {name:<12} | {status_str:<8} | {user_display:<15} | {remaining}")

def has_active_booking_in_category(student_id, category):
    """Checks if the user has an active booking in the specified category."""
    if category not in facilities:
        return None
    for name, info in facilities[category].items():
        if info["user"] == student_id and info["status"] == "사용 중":
            return name, info
    return None

def reserve_facility():
    global current_user_id
    if not current_user_id:
        print_message("로그인이 필요합니다.", "error")
        return
        
    cleanup_expired_bookings()
    print_header("시설 예약 및 사용")
    
    # Show available options
    options = []
    option_idx = 1
    
    if HAS_RICH:
        table = Table(title="예약 가능한 시설 목록")
        table.add_column("번호", style="cyan", justify="right")
        table.add_column("구분", style="cyan")
        table.add_column("기기/좌석명", style="magenta")
        table.add_column("이용 예정 시간", style="green")
    else:
        print(f"{'번호':<4} | {'구분':<10} | {'기기/좌석명':<12} | {'이용 예정 시간'}")
        print("-" * 50)
        
    for category, items in facilities.items():
        for name, info in items.items():
            if info["status"] == "사용 가능":
                fac_type = get_facility_type(name)
                duration = FACILITY_DURATIONS.get(fac_type, 30)
                options.append((category, name, duration))
                
                if HAS_RICH:
                    table.add_row(str(option_idx), category, name, f"{duration}분")
                else:
                    print(f"{option_idx:<4} | {category:<10} | {name:<12} | {duration}분")
                option_idx += 1
                
    if not options:
        print_message("현재 이용 가능한 시설이 없습니다.", "error")
        return
        
    if HAS_RICH:
        console.print(table)
        
    try:
        choice_idx = int(input("\n예약할 시설의 번호를 선택하세요 (취소하려면 0 입력): ").strip())
        if choice_idx == 0:
            print_message("예약이 취소되었습니다.", "info")
            return
        if choice_idx < 1 or choice_idx > len(options):
            print_message("잘못된 번호 선택입니다.", "error")
            return
            
        category, name, duration = options[choice_idx - 1]
        
        # Check duplicate reservation ONLY within the same category
        active = has_active_booking_in_category(current_user_id, category)
        if active:
            active_name, active_info = active
            print_message(f"이미 해당 시설({category}) 내에 이용 중인 기기/좌석이 있습니다: {active_name}", "error")
            print_message(f"동일 시설 구분({category}) 내에서의 중복 예약은 불가합니다.", "error")
            return
        
        # Double check availability
        if facilities[category][name]["status"] == "사용 가능":
            now = datetime.now()
            end = now + timedelta(minutes=duration)
            
            facilities[category][name]["status"] = "사용 중"
            facilities[category][name]["user"] = current_user_id
            facilities[category][name]["start_time"] = now
            facilities[category][name]["end_time"] = end
            
            print_message(f"🎉 예약이 완료되었습니다!", "success")
            print(f"- 예약 시설: [{category}] {name}")
            print(f"- 시작 시간: {now.strftime('%H시 %M분 %S초')}")
            print(f"- 종료 예정 시간: {end.strftime('%H시 %M분 %S초')} ({duration}분 소요)")
        else:
            print_message("그새 다른 학생이 예약했습니다. 다시 시도해 주세요.", "error")
            
    except ValueError:
        print_message("숫자만 입력해 주세요.", "error")

def cancel_facility():
    global current_user_id
    if not current_user_id:
        print_message("로그인이 필요합니다.", "error")
        return
        
    cleanup_expired_bookings()
    
    # Find all bookings for this user
    user_bookings = []
    for category, items in facilities.items():
        for name, info in items.items():
            if info["user"] == current_user_id and info["status"] == "사용 중":
                user_bookings.append((category, name))
                
    if not user_bookings:
        print_message("현재 이용 중인 시설이 없습니다.", "error")
        return
        
    print_header("이용 종료 / 예약 취소")
    print("현재 이용 중인 내 예약 목록:")
    for idx, (category, name) in enumerate(user_bookings, 1):
        print(f"{idx}. [{category}] {name}")
        
    try:
        choice_idx = int(input("\n이용 완료 처리(반납)할 시설의 번호를 선택하세요 (취소하려면 0 입력): ").strip())
        if choice_idx == 0:
            return
        if choice_idx < 1 or choice_idx > len(user_bookings):
            print_message("잘못된 번호 선택입니다.", "error")
            return
            
        category, name = user_bookings[choice_idx - 1]
        confirm = input(f"[{category}] {name}의 이용을 종료(반납)하시겠습니까? (y/n): ").strip().lower()
        if confirm == 'y':
            facilities[category][name]["status"] = "사용 가능"
            facilities[category][name]["user"] = None
            facilities[category][name]["start_time"] = None
            facilities[category][name]["end_time"] = None
            print_message(f"'{name}' 이용 완료 및 반납이 정상 처리되었습니다.", "success")
        else:
            print_message("반납을 취소하였습니다.", "info")
    except ValueError:
        print_message("숫자만 입력해 주세요.", "error")

def show_my_status():
    global current_user_id
    if not current_user_id:
        print_message("로그인이 필요합니다.", "error")
        return
        
    cleanup_expired_bookings()
    print_header("내 예약 및 이용 요약")
    
    user_bookings = []
    now = datetime.now()
    
    for category, items in facilities.items():
        for name, info in items.items():
            if info["user"] == current_user_id and info["status"] == "사용 중":
                user_bookings.append((category, name, info))
                
    if not user_bookings:
        if HAS_RICH:
            console.print(Panel("[yellow]현재 이용 중인 시설이 없습니다.[/yellow]"))
        else:
            print("현재 이용 중인 시설이 없습니다.")
        return
        
    for category, name, info in user_bookings:
        end_time = info["end_time"]
        rem_td = end_time - now
        rem_mins = int(rem_td.total_seconds() / 60)
        
        # Visualization
        fac_type = get_facility_type(name)
        total_mins = FACILITY_DURATIONS.get(fac_type, 30)
        elapsed_mins = total_mins - rem_mins
        
        if elapsed_mins < 0: elapsed_mins = 0
        if rem_mins < 0: rem_mins = 0
        
        pct = int((elapsed_mins / total_mins) * 100) if total_mins > 0 else 100
        if pct > 100: pct = 100
        
        # Graphical progress bar
        bar_width = 20
        filled = int(pct / 100 * bar_width)
        bar_str = "█" * filled + "░" * (bar_width - filled)
        
        status_msg = f"""- 시작 시간: {info['start_time'].strftime('%H:%M:%S')}
- 종료 예정: {end_time.strftime('%H:%M:%S')} ({total_mins}분 기준)
- 이용 진행률: [{bar_str}] {pct}% ({elapsed_mins}분 경과 / {rem_mins}분 남음)"""

        if HAS_RICH:
            console.print(Panel(status_msg, title=f"[bold green][{category}] {name} 이용 요약[/bold green]", expand=False))
        else:
            print(f"=== [{category}] {name} 이용 요약 ===")
            print(status_msg)
            print("=========================")

def main():
    global current_user_id, current_user_name
    
    while True:
        if not current_user_id:
            print_header("MyDorm 스마트 기숙사 생활 도우미")
            print("1. 학생 인증 (Login)")
            print("2. 회원가입 (Sign Up)")
            print("3. 실시간 시설 상태 조회")
            print("4. 종료")
            
            choice = input("\n메뉴를 선택하세요: ").strip()
            if choice == "1":
                login()
            elif choice == "2":
                signup()
            elif choice == "3":
                show_status()
            elif choice == "4":
                print_message("프로그램을 종료합니다. 감사합니다.", "success")
                sys.exit(0)
            else:
                print_message("잘못된 선택입니다.", "error")
        else:
            print_header(f"MyDorm 메인 메뉴 (로그인: {current_user_name}님)")
            print("1. 실시간 시설 상태 조회")
            print("2. 시설 예약 및 사용")
            print("3. 내 예약 정보 및 남은 시간 시각화")
            print("4. 이용 종료 / 예약 취소")
            print("5. 로그아웃")
            print("6. 종료")
            
            choice = input("\n메뉴를 sensory 선택하세요: ").strip()
            if choice == "1":
                show_status()
            elif choice == "2":
                reserve_facility()
            elif choice == "3":
                show_my_status()
            elif choice == "4":
                cancel_facility()
            elif choice == "5":
                print_message("로그아웃 되었습니다.", "success")
                current_user_id = None
                current_user_name = None
            elif choice == "6":
                print_message("프로그램을 종료합니다. 감사합니다.", "success")
                sys.exit(0)
            else:
                print_message("잘못된 선택입니다.", "error")

if __name__ == "__main__":
    main()
