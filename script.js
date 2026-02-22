// CẤU HÌNH API COPIED TỪ GOOGLE APPS SCRIPT VÀO ĐÂY
const GOOGLE_APP_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwOzlCJExU_WS2lgdETsFb-fIyfCSl3RZDxqxexGcZavhOHzJVsujXbxsXF0ku-SCQgxw/exec";
// Ví dụ: "https://script.google.com/macros/s/AKfyc.../exec"
// NẾU BẠN CHƯA CÓ API, APP SẼ CHẠY CHẾ ĐỘ DEMO MÔ PHỎNG LƯU TRỮ LOCAL

let lixiData = [];
let selectedEnvId = null;
let userIP = 'unknown_ip';

const lixiGrid = document.getElementById('lixiGrid');
const loadingMessage = document.getElementById('loadingMessage');
const formModal = document.getElementById('formModal');
const resultModal = document.getElementById('resultModal');
const tingSound = document.getElementById('tingSound');

// 1. TẠO HIỆU ỨNG HOA ĐÀO RƠI
function createPetals() {
    const petalsContainer = document.getElementById('petals');
    for (let i = 0; i < 30; i++) {
        let petal = document.createElement('div');
        petal.classList.add('petal');
        // Random style
        let size = Math.random() * 10 + 5; // 5 - 15px
        petal.style.width = size + 'px';
        petal.style.height = size + 'px';
        petal.style.left = Math.random() * 100 + 'vw';
        petal.style.animationDuration = Math.random() * 5 + 5 + 's'; // 5 - 10s
        petal.style.animationDelay = Math.random() * 5 + 's';

        petalsContainer.appendChild(petal);
    }
}

// 2. KHỞI TẠO APP VÀ TẢI DỮ LIỆU
async function initApp() {
    createPetals();

    // KIỂM TRA RESET (Thêm ?reset=1 vào cuôi thẻ URL để tự động xóa lịch sử chơi)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('reset') === '1') {
        localStorage.clear();
        alert("Đã xóa toàn bộ bộ nhớ tạm! Bạn có thể test như một người mới.");
    }

    // Lấy IP của người dùng để chống gian lận
    try {
        let ipRes = await fetch('https://api.ipify.org?format=json');
        let ipData = await ipRes.json();
        userIP = ipData.ip;
    } catch (e) {
        console.log("Không thể lấy IP người dùng");
    }

    if (GOOGLE_APP_SCRIPT_URL) {
        try {
            // Lấy dữ liệu từ Google Sheets
            let response = await fetch(GOOGLE_APP_SCRIPT_URL + "?action=getEnvelopes");
            let data = await response.json();
            lixiData = data;
        } catch (error) {
            console.error(error);
            alert("Lỗi kết nối máy chủ Google Sheets. Sẽ chạy chế độ Demo.");
            initDemoData();
        }
    } else {
        // CHẠY DEMO NẾU CHƯA CÓ LINK
        initDemoData();
    }

    renderGrid();
}

function initDemoData() {
    lixiData = [];
    for (let i = 1; i <= 10; i++) {
        let isOpened = localStorage.getItem(`demo_lixi_${i}`) === 'true';
        lixiData.push({ id: i, isOpened: isOpened });
    }
}

// 3. RENDER LƯỚI LÌ XÌ
function renderGrid() {
    lixiGrid.innerHTML = '';
    loadingMessage.style.display = 'none';
    lixiGrid.style.display = 'grid';

    lixiData.forEach(item => {
        let envelope = document.createElement('div');
        envelope.className = 'lixi-item';
        if (item.isOpened) {
            envelope.classList.add('opened');
            envelope.innerHTML = `<div class="lixi-overlay">Đã mở</div>
                                  <img src="https://lucky-lixi.vercel.app/assets/horse-pvRm4VKs.webp" class="horse-icon" alt="Ngựa Vàng">`;
        } else {
            envelope.innerHTML = `<img src="https://lucky-lixi.vercel.app/assets/horse-pvRm4VKs.webp" class="horse-icon" alt="Ngựa Vàng">`;
            envelope.onclick = () => openFormModal(item.id);
        }
        lixiGrid.appendChild(envelope);
    });

    // Cập nhật thống kê
    let total = lixiData.length;
    let opened = lixiData.filter(item => item.isOpened).length;
    let remaining = total - opened;

    document.getElementById('totalCount').innerText = total;
    document.getElementById('remainingCount').innerText = remaining;
    document.getElementById('lixiStats').style.display = 'block';
}

// 4. HIỂN THỊ FORM
function openFormModal(id) {
    if (localStorage.getItem('has_played') === 'true') {
        showAlert("Bạn đã bốc lì xì rồi! Mỗi người chỉ được bốc 1 lần thôi nhé.");
        return;
    }

    selectedEnvId = id;
    document.getElementById('selectedEnvDisplay').innerText = id;
    document.getElementById('inputName').value = '';
    document.getElementById('inputPhone').value = '';
    document.getElementById('formError').innerText = '';
    formModal.style.display = 'flex';
}

function closeFormModal() {
    formModal.style.display = 'none';
    selectedEnvId = null;
}

// 5. SUBMIT LÌ XÌ
async function submitLixi() {
    let name = document.getElementById('inputName').value.trim();
    let phone = document.getElementById('inputPhone').value.trim();
    let errorMsg = document.getElementById('formError');
    let btnSubmit = document.getElementById('submitBtn');

    if (!name || !phone) {
        errorMsg.innerText = "Vui lòng nhập đầy đủ Họ Tên và Số điện thoại!";
        return;
    }

    if (phone.length < 9) {
        errorMsg.innerText = "Số điện thoại không hợp lệ!";
        return;
    }

    errorMsg.innerText = "Đang mở lì xì...";
    btnSubmit.disabled = true;

    if (GOOGLE_APP_SCRIPT_URL) {
        try {
            // Encode URI parameters
            let url = `${GOOGLE_APP_SCRIPT_URL}?action=open&id=${selectedEnvId}&name=${encodeURIComponent(name)}&phone=${encodeURIComponent(phone)}&ip=${encodeURIComponent(userIP)}`;
            let response = await fetch(url);
            let result = await response.json();

            if (result.success) {
                // Lưu trạng thái đã chơi vào trình duyệt
                localStorage.setItem('has_played', 'true');

                showResult(name, result.amount);
                // Đánh dấu đã mở ở UI ngay lập tức
                lixiData.find(x => x.id === selectedEnvId).isOpened = true;
                renderGrid();
            } else {
                errorMsg.innerText = result.message || "Không thể mở vòng lặp này. Có vẻ ai đó đã nhanh tay hơn hoặc SĐT đã chơi.";
            }
        } catch (error) {
            console.error(error);
            errorMsg.innerText = "Lỗi kết nối! Vui lòng thử lại.";
        }
    } else {
        // DEMO RESULT
        if (localStorage.getItem('demo_phone_' + phone)) {
            errorMsg.innerText = "Số điện thoại này đã nhận lì xì rồi! (Demo)";
        } else {
            // Demo awards: 5x50k, 3x20k, 2x10k randomly
            let amounts = ['50k', '50k', '50k', '50k', '50k', '20k', '20k', '20k', '10k', '10k'];
            let winAmount = amounts[Math.floor(Math.random() * amounts.length)];

            localStorage.setItem('demo_phone_' + phone, 'true');
            localStorage.setItem(`demo_lixi_${selectedEnvId}`, 'true');
            localStorage.setItem('has_played', 'true');
            lixiData.find(x => x.id === selectedEnvId).isOpened = true;

            showResult(name, winAmount);
            renderGrid();
        }
    }

    btnSubmit.disabled = false;
}

// 6. XỬ LÝ KẾT QUẢ VÀ SOUND
function showResult(name, amount) {
    closeFormModal();

    document.getElementById('resultAmount').innerText = amount;
    document.getElementById('resultMessage').innerHTML = `Chúc <b class="winner-name">${name}</b> một năm thành công rực rỡ tại Nhà Ở Ngay Reco !<br><br><span class="photo-instruction">📸 Hãy chụp màn hình ảnh này rồi đăng lên nhóm để đổi quà nhé!</span>`;

    // Play sound ting ting
    tingSound.play().catch(e => console.log("Sound error: ", e));

    resultModal.style.display = 'flex';
}

function closeResultModal() {
    resultModal.style.display = 'none';
}

function showAlert(msg) {
    document.getElementById('alertMessage').innerText = msg;
    document.getElementById('alertModal').style.display = 'flex';
}

function closeAlertModal() {
    document.getElementById('alertModal').style.display = 'none';
}

// Chạy Init khi load page
window.onload = initApp;
