// Pure Front-end Local Database Mock using localStorage
const DEFAULT_STUDENTS = {
    "20260000": "임현도",
    "20260001": "김철수",
    "20260002": "이영희",
    "20260003": "박민수",
    "20260004": "최지우",
    "20260005": "정다은"
};

const getInitialFacilities = () => {
    const now = new Date();
    const sub15 = new Date(now.getTime() - 15 * 60 * 1000);
    const add25 = new Date(now.getTime() + 25 * 60 * 1000);
    const sub45 = new Date(now.getTime() - 45 * 60 * 1000);
    const add15 = new Date(now.getTime() + 15 * 60 * 1000);
    
    return {
        "laundry": [
            {"id": "wm1", "name": "1번 세탁기", "type": "washing_machine", "status": "사용 가능", "user": None, "start_time": null, "end_time": null},
            {"id": "wm2", "name": "2번 세탁기", "type": "washing_machine", "status": "사용 중", "user": "20260002", "start_time": sub15.toISOString(), "end_time": add25.toISOString()},
            {"id": "wm3", "name": "3번 세탁기", "type": "washing_machine", "status": "사용 가능", "user": null, "start_time": null, "end_time": null},
            {"id": "d1", "name": "1번 건조기", "type": "dryer", "status": "사용 가능", "user": null, "start_time": null, "end_time": null},
            {"id": "d2", "name": "2번 건조기", "type": "dryer", "status": "사용 가능", "user": null, "start_time": null, "end_time": null},
        ],
        "study": [
            {"id": "seat1", "name": "1번 좌석", "type": "study_seat", "status": "사용 가능", "user": null, "start_time": null, "end_time": null},
            {"id": "seat2", "name": "2번 좌석", "type": "study_seat", "status": "사용 중", "user": "20260003", "start_time": sub45.toISOString(), "end_time": add15.toISOString()},
            {"id": "seat3", "name": "3번 좌석", "type": "study_seat", "status": "사용 가능", "user": null, "start_time": null, "end_time": null},
            {"id": "seat4", "name": "4번 좌석", "type": "study_seat", "status": "사용 가능", "user": null, "start_time": null, "end_time": null},
        ],
        "kitchen": [
            {"id": "ind1", "name": "1번 인덕션", "type": "kitchen_induction", "status": "사용 가능", "user": null, "start_time": null, "end_time": null},
            {"id": "ind2", "name": "2번 인덕션", "type": "kitchen_induction", "status": "사용 가능", "user": null, "start_time": null, "end_time": null},
        ]
    };
};

// Fix JS parse error for None vs null in copy-pasted structure
const None = null;

// Local Database Helpers
function dbGetStudents() {
    let students = localStorage.getItem('mydorm_students');
    if (!students) {
        localStorage.setItem('mydorm_students', JSON.stringify(DEFAULT_STUDENTS));
        return DEFAULT_STUDENTS;
    }
    return JSON.parse(students);
}

function dbSaveStudents(students) {
    localStorage.setItem('mydorm_students', JSON.stringify(students));
}

function dbGetFacilities() {
    let facilities = localStorage.getItem('mydorm_facilities');
    if (!facilities) {
        const initial = getInitialFacilities();
        localStorage.setItem('mydorm_facilities', JSON.stringify(initial));
        return initial;
    }
    return JSON.parse(facilities);
}

function dbSaveFacilities(facilities) {
    localStorage.setItem('mydorm_facilities', JSON.stringify(facilities));
}

// Global UI State
let currentUser = null;
let currentTab = 'laundry'; // 'laundry', 'study', 'kitchen'
let facilitiesData = {};
let activeIntervals = [];

// DOM Elements
const authSection = document.getElementById('authSection');
const dashboardGrid = document.getElementById('dashboardGrid');
const headerUserInfo = document.getElementById('headerUserInfo');
const btnAuthAction = document.getElementById('btnAuthAction');
const facilityGridContainer = document.getElementById('facilityGridContainer');
const myBookingSection = document.getElementById('myBookingSection');
const statsListContainer = document.getElementById('statsListContainer');

// Initialize on Load
document.addEventListener('DOMContentLoaded', () => {
    // Make sure DB exists in localStorage
    dbGetStudents();
    dbGetFacilities();
    
    checkSession();
    renderStats();
    
    // Auto refresh status every 5 seconds to cleanup expired items
    setInterval(() => {
        if (currentUser) {
            fetchStatus();
        }
    }, 5000);
});

// Toast System
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-triangle';
    
    toast.innerHTML = `
        <i data-lucide="${iconName}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Auth Form Switcher (Login <-> Register)
function toggleAuthForm(mode) {
    const loginContainer = document.getElementById('loginFormContainer');
    const signupContainer = document.getElementById('signupFormContainer');
    
    if (mode === 'signup') {
        loginContainer.style.display = 'none';
        signupContainer.style.display = 'block';
    } else {
        loginContainer.style.display = 'block';
        signupContainer.style.display = 'none';
    }
}

// 1. Session Operations
function checkSession() {
    let session = localStorage.getItem('mydorm_session');
    if (session) {
        currentUser = JSON.parse(session);
        updateUIForLoggedIn();
    } else {
        currentUser = null;
        updateUIForLoggedOut();
    }
}

function updateUIForLoggedIn() {
    authSection.style.display = 'none';
    dashboardGrid.style.display = 'grid';
    
    headerUserInfo.innerHTML = `안녕하세요, <span class="user-highlight">${currentUser.name}</span> (${currentUser.student_id}) 학생님`;
    btnAuthAction.innerHTML = `<i data-lucide="log-out" class="btn-icon"></i>로그아웃`;
    btnAuthAction.onclick = handleLogout;
    btnAuthAction.className = "btn btn-primary";
    
    lucide.createIcons();
    fetchStatus();
}

function updateUIForLoggedOut() {
    authSection.style.display = 'flex';
    dashboardGrid.style.display = 'none';
    
    headerUserInfo.textContent = '로그인이 필요합니다';
    btnAuthAction.innerHTML = `<i data-lucide="log-in" class="btn-icon"></i>인증하기`;
    btnAuthAction.onclick = () => {
        toggleAuthForm('login');
        document.getElementById('studentIdInput').focus();
    };
    btnAuthAction.className = "btn btn-primary";
    
    lucide.createIcons();
}

// 2. Authentication handlers
function handleLogin(event) {
    event.preventDefault();
    const student_id = document.getElementById('studentIdInput').value.trim();
    const name = document.getElementById('nameInput').value.trim();
    
    const students = dbGetStudents();
    
    if (!student_id || !name) {
        showToast("학번과 이름을 모두 입력하세요.", "error");
        return;
    }
    
    if (!(student_id in students)) {
        showToast("등록되지 않은 학번입니다. 회원가입을 먼저 해주세요.", "error");
        return;
    }
    
    if (students[student_id] !== name) {
        showToast("학번과 이름이 일치하지 않습니다.", "error");
        return;
    }
    
    currentUser = { student_id, name };
    localStorage.setItem('mydorm_session', JSON.stringify(currentUser));
    
    showToast(`${name}님 인증 완료되었습니다!`, 'success');
    updateUIForLoggedIn();
    
    // Clean inputs
    document.getElementById('studentIdInput').value = '';
    document.getElementById('nameInput').value = '';
}

function handleSignUp(event) {
    event.preventDefault();
    const student_id = document.getElementById('signupIdInput').value.trim();
    const name = document.getElementById('signupNameInput').value.trim();
    
    if (!student_id || !name) {
        showToast("학번과 이름을 모두 입력하세요.", "error");
        return;
    }
    
    let students = dbGetStudents();
    
    if (student_id in students) {
        showToast("이미 등록된 학번입니다.", "error");
        return;
    }
    
    students[student_id] = name;
    dbSaveStudents(students);
    
    showToast("회원가입이 성공적으로 완료되었습니다! 로그인해 주세요.", 'success');
    toggleAuthForm('login');
    
    // Auto fill
    document.getElementById('studentIdInput').value = student_id;
    document.getElementById('nameInput').value = name;
    // Clear inputs
    document.getElementById('signupIdInput').value = '';
    document.getElementById('signupNameInput').value = '';
}

function handleLogout() {
    currentUser = null;
    localStorage.removeItem('mydorm_session');
    showToast('로그아웃 되었습니다.', 'info');
    updateUIForLoggedOut();
}

// 3. Tab Switching
function switchTab(tabName) {
    currentTab = tabName;
    
    document.querySelectorAll('.category-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(`tab-${tabName}`).classList.add('active');
    
    renderFacilities();
}

// 4. Fetch Facility Statuses
function fetchStatus() {
    cleanupExpiredBookings();
    facilitiesData = dbGetFacilities();
    renderFacilities();
    renderActiveBookings();
}

// Clean up expired bookings
function cleanupExpiredBookings() {
    let facilities = dbGetFacilities();
    let now = new Date();
    let updated = false;
    
    for (const cat in facilities) {
        facilities[cat].forEach(item => {
            if (item.status === '사용 중' && item.end_time) {
                const endTime = new Date(item.end_time);
                if (now > endTime) {
                    item.status = "사용 가능";
                    item.user = null;
                    item.start_time = null;
                    item.end_time = null;
                    updated = true;
                }
            }
        });
    }
    
    if (updated) {
        dbSaveFacilities(facilities);
    }
}

// Get device duration in minutes
function getDurationForType(type) {
    const durations = {
        washing_machine: 40,
        dryer: 40,
        study_seat: 60,
        kitchen_induction: 30
    };
    return durations[type] || 30;
}

// Render facility items in grid
function renderFacilities() {
    // Clear active interval timers
    activeIntervals.forEach(clearInterval);
    activeIntervals = [];
    
    const items = facilitiesData[currentTab] || [];
    facilityGridContainer.innerHTML = '';
    
    if (items.length === 0) {
        facilityGridContainer.innerHTML = '<p class="empty-text">해당 카테고리의 시설 정보가 없습니다.</p>';
        return;
    }
    
    const students = dbGetStudents();
    
    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'glass-card device-card';
        
        let typeIcon = 'help-circle';
        if (item.type === 'washing_machine') typeIcon = 'washing-machine';
        if (item.type === 'dryer') typeIcon = 'refresh-cw';
        if (item.type === 'study_seat') typeIcon = 'user-check';
        if (item.type === 'kitchen_induction') typeIcon = 'flame';
        
        const isAvailable = item.status === '사용 가능';
        const badgeClass = isAvailable ? 'status-available' : 'status-inuse';
        const buttonHTML = isAvailable 
            ? `<button class="btn btn-gradient btn-block" onclick="reserveDevice('${item.id}')">예약하기</button>`
            : `<button class="btn btn-primary btn-block" disabled>이용 불가</button>`;
            
        const userName = item.user ? (students[item.user] || "알 수 없음") : null;
            
        card.innerHTML = `
            <div class="device-header">
                <div>
                    <span class="device-title">${item.name}</span>
                    <div>
                        <span class="device-status-badge ${badgeClass}">
                            <span class="badge-dot"></span>
                            ${item.status}
                        </span>
                    </div>
                </div>
                <i data-lucide="${typeIcon}" class="device-type-icon"></i>
            </div>
            <div class="device-body">
                ${!isAvailable && item.user ? `
                    <span class="device-user"><i data-lucide="user" style="width:12px;height:12px;display:inline-block;margin-right:4px;"></i>${userName} (${item.user})</span>
                    <span class="device-timer" id="timer-${item.id}">남은 시간 계산 중...</span>
                ` : `<span class="device-user" style="color:var(--status-available);">즉시 이용 가능합니다.</span>`}
            </div>
            <div class="device-footer">
                ${buttonHTML}
            </div>
        `;
        
        facilityGridContainer.appendChild(card);
        
        // Setup countdown logic for this card if it's in-use
        if (!isAvailable && item.end_time) {
            setupCardCountdown(item.id, item.end_time);
        }
    });
    
    lucide.createIcons();
}

// Handle device reservations
function reserveDevice(itemId) {
    if (!currentUser) {
        showToast('예약하려면 먼저 학생 인증을 하세요.', 'error');
        return;
    }
    
    let facilities = dbGetFacilities();
    let targetItem = null;
    let targetCategory = null;
    
    // Find item
    for (const cat in facilities) {
        const found = facilities[cat].find(item => item.id === itemId);
        if (found) {
            targetItem = found;
            targetCategory = cat;
            break;
        }
    }
    
    if (!targetItem) {
        showToast('해당 시설을 찾을 수 없습니다.', 'error');
        return;
    }
    
    if (targetItem.status !== '사용 가능') {
        showToast('이미 사용 중인 기기/좌석입니다.', 'error');
        return;
    }
    
    // Check duplicate booking in the SAME category only
    const hasBooking = facilities[targetCategory].some(item => item.user === currentUser.student_id && item.status === '사용 중');
    if (hasBooking) {
        const categoryNames = { "laundry": "세탁실", "study": "학습실", "kitchen": "공용 주방" };
        const catName = categoryNames[targetCategory] || targetCategory;
        showToast(`이미 ${catName}에 이용 중인 시설이 있습니다. ${catName} 내 중복 예약은 불가합니다.`, 'error');
        return;
    }
    
    // Make reservation
    const duration = getDurationForType(targetItem.type);
    const now = new Date();
    const end = new Date(now.getTime() + duration * 60 * 1000);
    
    targetItem.status = "사용 중";
    targetItem.user = currentUser.student_id;
    targetItem.start_time = now.toISOString();
    targetItem.end_time = end.toISOString();
    
    dbSaveFacilities(facilities);
    
    showToast(`'${targetItem.name}' 예약이 성공적으로 완료되었습니다.`, 'success');
    fetchStatus(); // Refresh status
}

// 5. Setup live countdowns inside individual device cards
function setupCardCountdown(itemId, endTimeStr) {
    const timerElement = document.getElementById(`timer-${itemId}`);
    if (!timerElement) return;
    
    const endTime = new Date(endTimeStr);
    
    const updateTimer = () => {
        const now = new Date();
        const diffMs = endTime - now;
        
        if (diffMs <= 0) {
            timerElement.textContent = '이용 완료';
            timerElement.style.color = 'var(--status-available)';
            clearInterval(intervalId);
            fetchStatus(); // Trigger reload
            return;
        }
        
        const mins = Math.floor(diffMs / 1000 / 60);
        const secs = Math.floor((diffMs / 1000) % 60);
        timerElement.textContent = `남은 시간: ${mins}분 ${secs}초`;
    };
    
    updateTimer();
    const intervalId = setInterval(updateTimer, 1000);
    activeIntervals.push(intervalId);
}

// 6. Render Current Logged-in User's Active Bookings (Right Panel)
function renderActiveBookings() {
    if (!currentUser) {
        myBookingSection.style.display = 'none';
        return;
    }
    
    myBookingSection.style.display = 'block';
    
    const listContainer = document.getElementById('myBookingListContainer');
    listContainer.innerHTML = '';
    
    // Find all active bookings for current logged-in user
    let userBookings = [];
    for (const cat in facilitiesData) {
        const items = facilitiesData[cat];
        items.forEach(item => {
            if (item.user === currentUser.student_id && item.status === '사용 중') {
                userBookings.push({ ...item, categoryKey: cat });
            }
        });
    }
    
    if (userBookings.length === 0) {
        listContainer.innerHTML = `
            <div class="glass-card booking-card empty" id="myBookingCard">
                <div class="booking-card-content">
                    <i data-lucide="calendar-range" class="empty-icon"></i>
                    <h4>현재 예약 정보</h4>
                    <p class="empty-text">이용 중인 시설이 없습니다. 왼쪽 기기 목록에서 예약할 수 있습니다.</p>
                </div>
            </div>
        `;
        lucide.createIcons();
        return;
    }
    
    // Render an active card for each booking
    userBookings.forEach(booking => {
        const card = document.createElement('div');
        card.className = 'glass-card booking-card';
        card.style.marginBottom = '1rem';
        
        const startTime = new Date(booking.start_time);
        const endTime = new Date(booking.end_time);
        const totalDurationMin = getDurationForType(booking.type);
        
        const formatTime = (date) => {
            return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        };
        
        card.innerHTML = `
            <div class="booking-active-content">
                <h4><i data-lucide="clock" style="color:var(--secondary)"></i>실시간 이용 현황 (${booking.name})</h4>
                <div class="booking-details">
                    <div class="detail-row">
                        <span>이용 시설</span>
                        <span class="detail-val" style="color: var(--primary);">${booking.name}</span>
                    </div>
                    <div class="detail-row">
                        <span>시작 시간</span>
                        <span class="detail-val">${formatTime(startTime)}</span>
                    </div>
                    <div class="detail-row">
                        <span>종료 예정</span>
                        <span class="detail-val">${formatTime(endTime)}</span>
                    </div>
                    <div class="detail-row">
                        <span>남은 시간</span>
                        <span class="detail-val" id="myBookingCountdown-${booking.id}" style="color:var(--status-inuse)">-</span>
                    </div>
                </div>
                
                <div class="progress-bar-container">
                    <div class="progress-bar-fill" id="myBookingProgressBar-${booking.id}"></div>
                </div>
                
                <button class="btn btn-outline-danger btn-block" onclick="cancelBooking('${booking.id}')">
                    <i data-lucide="square-play" class="btn-icon"></i>이용 완료 (반납)
                </button>
            </div>
        `;
        
        listContainer.appendChild(card);
        
        const progressFill = document.getElementById(`myBookingProgressBar-${booking.id}`);
        const countdownVal = document.getElementById(`myBookingCountdown-${booking.id}`);
        
        const updateMyBookingTimer = () => {
            const now = new Date();
            const diffMs = endTime - now;
            
            if (diffMs <= 0) {
                countdownVal.textContent = '이용 완료';
                progressFill.style.width = '100%';
                clearInterval(myBookingInterval);
                fetchStatus();
                return;
            }
            
            // Progress percentage calculation
            const totalDurationMs = totalDurationMin * 60 * 1000;
            const elapsedMs = now - startTime;
            const pct = Math.min(100, Math.max(0, (elapsedMs / totalDurationMs) * 100));
            progressFill.style.width = `${pct}%`;
            
            const mins = Math.floor(diffMs / 1000 / 60);
            const secs = Math.floor((diffMs / 1000) % 60);
            countdownVal.textContent = `${mins}분 ${secs}초 남음`;
        };
        
        updateMyBookingTimer();
        const myBookingInterval = setInterval(updateMyBookingTimer, 1000);
        activeIntervals.push(myBookingInterval);
    });
    
    lucide.createIcons();
}

// Cancel Booking / Return specific facility
function cancelBooking(itemId) {
    let facilities = dbGetFacilities();
    let targetItem = null;
    
    for (const cat in facilities) {
        const found = facilities[cat].find(item => item.id === itemId);
        if (found) {
            targetItem = found;
            break;
        }
    }
    
    if (!targetItem || targetItem.user !== currentUser.student_id || targetItem.status !== '사용 중') {
        showToast('반납 가능한 본인의 예약을 찾을 수 없습니다.', 'error');
        return;
    }
    
    targetItem.status = "사용 가능";
    targetItem.user = null;
    targetItem.start_time = null;
    targetItem.end_time = null;
    
    dbSaveFacilities(facilities);
    
    showToast(`'${targetItem.name}' 이용이 정상 종료(반납)되었습니다.`, 'success');
    fetchStatus();
}

// 7. Load Usage Rate stats (Page 9 PRD)
function renderStats() {
    const rates = [
        {"label": "세탁실 예상 이용률", "value": 85},
        {"label": "학습실 예상 이용률", "value": 60},
        {"label": "공용 주방 예상 이용률", "value": 40},
        {"label": "사용자 만족도", "value": 95}
    ];
    
    statsListContainer.innerHTML = '';
    
    rates.forEach(stat => {
        const item = document.createElement('div');
        item.className = 'stat-item';
        item.innerHTML = `
            <div class="stat-header">
                <span class="stat-label">${stat.label}</span>
                <span class="stat-value">${stat.value}%</span>
            </div>
            <div class="stat-bar-bg">
                <div class="stat-bar-fill" style="width: 0%;"></div>
            </div>
        `;
        statsListContainer.appendChild(item);
        
        // Delay to trigger visual growth animation
        setTimeout(() => {
            item.querySelector('.stat-bar-fill').style.width = `${stat.value}%`;
        }, 150);
    });
}
